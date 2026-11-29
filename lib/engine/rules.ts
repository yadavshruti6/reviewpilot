// ReviewPilot analysis engine.
// Two layers, exactly like production reviewers (e.g. Alibaba's Open Code Review):
//   1. Deterministic line rules — run on every added line, every language.
//   2. AST rules — @babel/parser over JS/TS, full-file when available (PR path),
//      best-effort over the added-lines snippet (pasted-diff path).
// Findings are only ever reported on lines the PR actually added.

import { parse } from "@babel/parser";
import type { AgentId, FileDiff, Finding, Severity } from "./types";

interface RuleMeta {
  agent: AgentId;
  severity: Severity;
  message: string;
  suggestion: string;
}

const R: Record<string, RuleMeta> = {
  SEC001: {
    agent: "security",
    severity: "high",
    message: "Hardcoded secret — a credential is written directly in source code.",
    suggestion:
      "Move it to an environment variable (e.g. process.env.API_KEY) and rotate the exposed value immediately.",
  },
  SEC002: {
    agent: "security",
    severity: "critical",
    message: "eval() / new Function() executes a string as code.",
    suggestion:
      "Never execute untrusted strings. Parse data with JSON.parse or a safe expression evaluator instead.",
  },
  SEC003: {
    agent: "security",
    severity: "high",
    message: "Raw HTML is injected into the DOM (dangerouslySetInnerHTML / innerHTML).",
    suggestion:
      "Render the content as text or sanitise it first (e.g. DOMPurify); never inject unsanitised user input.",
  },
  SEC004: {
    agent: "security",
    severity: "critical",
    message: "SQL is built by concatenating / interpolating values into the query string.",
    suggestion:
      "Use parameterised queries ($1 / ? placeholders) or your ORM's parameter binding so values are never part of the SQL text.",
  },
  SEC005: {
    agent: "security",
    severity: "high",
    message: "Shell command executed with shell:true.",
    suggestion:
      "Avoid shell:true; call the binary directly with an argument array, and never pass user input into a shell command.",
  },
  SEC006: {
    agent: "security",
    severity: "medium",
    message: "Weak hash (MD5 / SHA-1) or Math.random() used where security matters.",
    suggestion:
      "Use SHA-256+ for hashing and crypto.randomBytes() / crypto.getRandomValues() for tokens and secrets.",
  },
  SEC007: {
    agent: "security",
    severity: "medium",
    message: "Request made over plain http:// — traffic is not encrypted.",
    suggestion: "Use https://. Only http://localhost is acceptable, and only in local development.",
  },
  SEC008: {
    agent: "security",
    severity: "high",
    message: "Sensitive data (password / token / secret) is written to logs.",
    suggestion:
      "Never log credentials. Log an identifier or a redacted value instead, and rotate anything already logged.",
  },
  COR001: {
    agent: "correctness",
    severity: "medium",
    message: "Loose equality (== / !=) — values are coerced before comparison.",
    suggestion: "Use strict equality (=== / !==) unless coercion is genuinely intended.",
  },
  COR002: {
    agent: "correctness",
    severity: "low",
    message: "console.log / debugger left in the code.",
    suggestion: "Remove debug output before merging; use a proper logger with levels if the output is needed.",
  },
  COR003: {
    agent: "correctness",
    severity: "high",
    message: "Empty catch block silently swallows errors.",
    suggestion:
      "Log the error and handle or rethrow it. A silent catch hides failures and makes incidents undebuggable.",
  },
  COR004: {
    agent: "correctness",
    severity: "medium",
    message: "Promise is not awaited or returned — errors become unhandled rejections.",
    suggestion: "await the call inside the async function, or return the promise to the caller.",
  },
  COR006: {
    agent: "correctness",
    severity: "medium",
    message: "Unreachable code after return / throw.",
    suggestion: "Remove the dead code — it can never run and misleads future readers.",
  },
  COR007: {
    agent: "correctness",
    severity: "high",
    message: "Bare except: swallows every exception, including KeyboardInterrupt and SystemExit.",
    suggestion: "Catch the specific exception you expect (e.g. except ValueError:).",
  },
  COR008: {
    agent: "correctness",
    severity: "high",
    message: "Mutable default argument ([] / {}) is shared across all calls.",
    suggestion: "Use None as the default and create the list/dict inside the function body.",
  },
  COR009: {
    agent: "correctness",
    severity: "medium",
    message: "useEffect without a dependency array runs after every render.",
    suggestion:
      "Pass a dependency array (or [] for run-once) so the effect only runs when its inputs change.",
  },
  COR010: {
    agent: "correctness",
    severity: "high",
    message: "Assignment (=) inside a condition — almost always a typo for ===",
    suggestion: "Compare with ===, or move the assignment out of the condition.",
  },
  PER001: {
    agent: "performance",
    severity: "high",
    message: "await inside a loop runs requests sequentially.",
    suggestion:
      "Collect the promises and await Promise.all(...) once, or batch the work server-side.",
  },
  PER002: {
    agent: "performance",
    severity: "high",
    message: "Database query inside a loop (N+1 query pattern).",
    suggestion:
      "Fetch all rows in one query (e.g. findMany with where: { id: { in: ids } }) and map them in memory.",
  },
  PER003: {
    agent: "performance",
    severity: "medium",
    message: "JSON.parse / JSON.stringify inside a loop.",
    suggestion: "Parse once outside the loop and reuse the result.",
  },
  PER004: {
    agent: "performance",
    severity: "medium",
    message: ".map() with an async callback returns an array of promises that is never awaited.",
    suggestion: "Wrap it: await Promise.all(items.map(async ...)).",
  },
  PER005: {
    agent: "performance",
    severity: "medium",
    message: "Regex with nested quantifiers can backtrack catastrophically (ReDoS).",
    suggestion:
      "Simplify the pattern, bound the repetitions, or validate input length before matching.",
  },
  PER006: {
    agent: "performance",
    severity: "medium",
    message: "Synchronous filesystem call (readFileSync / writeFileSync) blocks the event loop.",
    suggestion: "Use the async fs/promises API so one request cannot stall the whole server.",
  },
  QUA001: {
    agent: "quality",
    severity: "medium",
    message: "Function is very long (> 50 lines) — hard to read, test and review.",
    suggestion: "Extract helper functions so each function does one thing.",
  },
  QUA002: {
    agent: "quality",
    severity: "medium",
    message: "Nesting depth over 4 — the logic is hard to follow.",
    suggestion: "Return early, extract a helper, or flatten the conditions.",
  },
  QUA003: {
    agent: "quality",
    severity: "medium",
    message: "Cyclomatic complexity over 10 — too many independent paths through one function.",
    suggestion: "Split the function by case and add unit tests for each branch.",
  },
  QUA004: {
    agent: "quality",
    severity: "low",
    message: "Same line repeated 3+ times in this PR — likely copy-paste.",
    suggestion: "Extract the repeated logic into a shared helper or constant.",
  },
  QUA005: {
    agent: "quality",
    severity: "low",
    message: "TODO / FIXME / HACK marker left in the code.",
    suggestion: "Either fix it now or turn it into a tracked issue with an owner.",
  },
  QUA006: {
    agent: "quality",
    severity: "low",
    message: "Magic number — a bare numeric literal with no explanation.",
    suggestion: "Give it a named constant (e.g. const MAX_RETRIES = 3).",
  },
  QUA007: {
    agent: "quality",
    severity: "low",
    message: "Function takes more than 5 parameters.",
    suggestion: "Group related parameters into an options object.",
  },
  QUA008: {
    agent: "quality",
    severity: "medium",
    message: "Hardcoded localhost URL will break in production.",
    suggestion: "Read the base URL from an environment variable.",
  },
};

function makeFinding(
  ruleId: string,
  file: string,
  line: number,
  code: string,
): Finding {
  const meta = R[ruleId];
  return {
    ruleId,
    agent: meta.agent,
    severity: meta.severity,
    file,
    line,
    message: meta.message,
    suggestion: meta.suggestion,
    code: code.trim().slice(0, 200),
  };
}

// ---------------------------------------------------------------------------
// Line rules (every language, added lines only)
// ---------------------------------------------------------------------------

const SECRET_PLACEHOLDERS = /xxx|your-|example|test|dummy|changeme|placeholder|<\s*[^>]+>|\*\*\*/i;

function lineRules(file: FileDiff): Finding[] {
  const out: Finding[] = [];
  for (const { lineNo, content } of file.addedLines) {
    const line = content;
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("//") || trimmed.startsWith("#") || trimmed.startsWith("*")) {
      // Still check TODO markers even in comments.
      if (/TODO|FIXME|HACK\b/.test(line)) {
        out.push(makeFinding("QUA005", file.path, lineNo, line));
      }
      continue;
    }

    // Hardcoded secret — but not inside a SQL string (e.g. "SET password = '...'"),
    // which is a query, not a credential assignment.
    const looksLikeSql =
      /\b(SELECT|UPDATE|INSERT|DELETE)\b/i.test(line) &&
      /(query|raw|execute|exec)/i.test(line);
    if (
      !looksLikeSql &&
      /(password|passwd|pwd|api[_-]?key|secret|access[_-]?token|private[_-]?key)\s*[:=]\s*['"][^'"]{4,}['"]/i.test(
        line,
      ) &&
      !SECRET_PLACEHOLDERS.test(line) &&
      !/process\.env|os\.environ|getenv/.test(line)
    ) {
      out.push(makeFinding("SEC001", file.path, lineNo, line));
    }

    if (
      /(query|execute|raw|exec)[A-Za-z]*\s*\(\s*[`'"].*?(\$\{|\+)/i.test(line) ||
      /f["'].*(SELECT|INSERT|UPDATE|DELETE).*\{/.test(line)
    ) {
      out.push(makeFinding("SEC004", file.path, lineNo, line));
    }

    if (
      /(console\.(log|info|debug)|print\s*\()\s*\(?.*(password|token|secret|api[_-]?key)/i.test(line)
    ) {
      out.push(makeFinding("SEC008", file.path, lineNo, line));
    }

    if (file.language === "python") {
      if (/^\s*except\s*:/.test(line)) {
        out.push(makeFinding("COR007", file.path, lineNo, line));
      }
      if (/def\s+\w+\s*\([^)]*=\s*(\[\]|\{\})/.test(line)) {
        out.push(makeFinding("COR008", file.path, lineNo, line));
      }
      if (/\bis\s+(-?\d+|['"][^'"]*['"])/.test(line)) {
        out.push(
          makeFinding("COR001", file.path, lineNo, line),
        );
      }
      if (/\beval\s*\(|\bexec\s*\(/.test(line)) {
        out.push(makeFinding("SEC002", file.path, lineNo, line));
      }
    }

    if (/TODO|FIXME|HACK\b/.test(line)) {
      out.push(makeFinding("QUA005", file.path, lineNo, line));
    }

    // Nested-quantifier regex (ReDoS): (a+)+, (a*)*, (\w+)+ ...
    if (/\(\s*[^)]*[+*]\)\s*[+*]/.test(line) && /\/.*\/[gimsuy]*|re\.compile|RegExp/.test(line)) {
      out.push(makeFinding("PER005", file.path, lineNo, line));
    }

    if (/Math\.random\s*\(\)/i.test(line) && /token|password|secret|otp/i.test(line)) {
      out.push(makeFinding("SEC006", file.path, lineNo, line));
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Duplicate-line rule (needs the whole file's added lines at once)
// ---------------------------------------------------------------------------

function duplicateLineRule(file: FileDiff): Finding[] {
  const counts = new Map<string, { count: number; firstLine: number; code: string }>();
  for (const { lineNo, content } of file.addedLines) {
    const t = content.trim();
    if (t.length < 12 || t.startsWith("}") || t.startsWith("import ") || t.startsWith("export ")) continue;
    const hit = counts.get(t);
    if (hit) hit.count++;
    else counts.set(t, { count: 1, firstLine: lineNo, code: content });
  }
  const out: Finding[] = [];
  for (const hit of counts.values()) {
    if (hit.count >= 3) {
      out.push(makeFinding("QUA004", file.path, hit.firstLine, hit.code));
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// AST rules (JS / TS)
// ---------------------------------------------------------------------------

const DB_METHODS = new Set([
  "findMany",
  "findFirst",
  "findUnique",
  "find",
  "findOne",
  "query",
  "execute",
  "raw",
  "count",
]);
const MAGIC_OK = new Set([0, 1, -1, 2, 10, 100, 1000, 1024, 60, 24, 3600, 255]);

interface FnCtx {
  name: string;
  async: boolean;
  startLine: number;
  complexity: number;
  maxDepth: number;
}

function astRules(file: FileDiff): Finding[] {
  const findings: Finding[] = [];
  const added = new Set(file.addedLines.map((l) => l.lineNo));
  const isAdded = (line?: number | null) => line != null && added.has(line);

  // Build the source to parse + a line-number mapper.
  let source: string;
  let mapLine: (astLine: number) => number;
  if (file.fullContent) {
    source = file.fullContent;
    mapLine = (n) => n; // full file: line numbers already match the diff
  } else {
    source = file.addedLines.map((l) => l.content).join("\n");
    const order = file.addedLines.map((l) => l.lineNo);
    mapLine = (n) => order[n - 1] ?? -1;
  }

  let ast: ReturnType<typeof parse>;
  try {
    ast = parse(source, {
      sourceType: "module",
      plugins: ["typescript", "jsx"],
      allowImportExportEverywhere: true,
      errorRecovery: true,
    });
  } catch {
    return findings; // unparseable snippet — line rules already ran
  }

  const ancestors: any[] = [];
  const fnStack: FnCtx[] = [];
  let loopDepth = 0;
  let blockDepth = 0;
  let maxBlockDepth = 0;

  const push = (ruleId: string, node: any) => {
    const rawLine = node?.loc?.start?.line;
    if (rawLine == null) return;
    const mapped = mapLine(rawLine);
    if (!file.fullContent || isAdded(mapped)) {
      const code = source.split("\n")[rawLine - 1] ?? "";
      findings.push(makeFinding(ruleId, file.path, mapped, code));
    }
  };

  const inLoop = () => loopDepth > 0;
  const insidePromiseAll = () =>
    ancestors.slice(-4).some(
      (a) =>
        a?.type === "CallExpression" &&
        a?.callee?.type === "MemberExpression" &&
        a?.callee?.object?.name === "Promise" &&
        a?.callee?.property?.name === "all",
    );

  function walk(node: any): void {
    if (!node || typeof node.type !== "string") return;
    ancestors.push(node);

    switch (node.type) {
      case "FunctionDeclaration":
      case "FunctionExpression":
      case "ArrowFunctionExpression": {
        const fn: FnCtx = {
          name: node.id?.name ?? "(anonymous)",
          async: !!node.async,
          startLine: node.loc?.start?.line ?? 0,
          complexity: 1,
          maxDepth: 0,
        };
        fnStack.push(fn);
        if (node.params?.length > 5) push("QUA007", node);
        for (const child of Object.values(node)) {
          if (Array.isArray(child)) child.forEach(walk);
          else if (child && typeof (child as any).type === "string") walk(child);
        }
        fnStack.pop();
        // Function-level findings (report on the function start line).
        if (node.loc) {
          const lines = (node.loc.end.line - node.loc.start.line) + 1;
          const mapped = mapLine(node.loc.start.line);
          if ((!file.fullContent || isAdded(mapped)) && lines > 50) {
            findings.push(
              makeFinding("QUA001", file.path, mapped, source.split("\n")[node.loc.start.line - 1] ?? ""),
            );
          }
          if (fn.complexity > 10) {
            findings.push(
              makeFinding("QUA003", file.path, mapped, source.split("\n")[node.loc.start.line - 1] ?? ""),
            );
          }
          if (fn.maxDepth > 4) {
            findings.push(
              makeFinding("QUA002", file.path, mapped, source.split("\n")[node.loc.start.line - 1] ?? ""),
            );
          }
        }
        ancestors.pop();
        return;
      }
      case "ForStatement":
      case "ForInStatement":
      case "ForOfStatement":
      case "WhileStatement":
      case "DoWhileStatement":
        loopDepth++;
        blockDepth++;
        maxBlockDepth = Math.max(maxBlockDepth, blockDepth);
        if (fnStack.length) {
          fnStack[fnStack.length - 1].complexity++;
          fnStack[fnStack.length - 1].maxDepth = Math.max(
            fnStack[fnStack.length - 1].maxDepth,
            blockDepth,
          );
        }
        break;
      case "IfStatement":
      case "ConditionalExpression":
      case "SwitchCase":
      case "CatchClause":
        // NOTE: this case shares its body with IfStatement /
        // ConditionalExpression / SwitchCase above, so the COR003 check
        // must be gated on node.type — otherwise every `if` would be
        // flagged as an empty catch. (A second, separate CatchClause
        // case further down was unreachable dead code and is removed.)
        if (node.type === "CatchClause" && !node.body?.body?.length) push("COR003", node);
        blockDepth++;
        maxBlockDepth = Math.max(maxBlockDepth, blockDepth);
        if (fnStack.length) {
          fnStack[fnStack.length - 1].complexity++;
          fnStack[fnStack.length - 1].maxDepth = Math.max(
            fnStack[fnStack.length - 1].maxDepth,
            blockDepth,
          );
        }
        break;
      case "LogicalExpression":
        if (node.operator === "&&" || node.operator === "||") {
          if (fnStack.length) fnStack[fnStack.length - 1].complexity++;
        }
        break;
      case "BinaryExpression":
        if (node.operator === "==" || node.operator === "!=") push("COR001", node);
        break;
      case "CallExpression": {
        const callee = node.callee;
        const name =
          callee?.type === "Identifier"
            ? callee.name
            : callee?.type === "MemberExpression"
              ? `${callee.object?.name ?? ""}.${callee.property?.name ?? ""}`
              : "";
        if (name === "eval") push("SEC002", node);
        if (name === "console.log" || name === "console.debug") push("COR002", node);
        if (name === "useEffect" && node.arguments?.length === 1) push("COR009", node);
        if (name === "fetch" || name === "axios.get" || name === "axios.post") {
          const arg = node.arguments?.[0];
          const url = arg?.type === "StringLiteral" ? arg.value : "";
          if (url.startsWith("http://") && !url.includes("localhost") && !url.includes("127.0.0.1")) {
            push("SEC007", node);
          }
          // Floating promise: fetch(...) as a bare statement inside an async fn.
          const parent = ancestors[ancestors.length - 2];
          if (parent?.type === "ExpressionStatement" && fnStack.some((f) => f.async)) {
            push("COR004", node);
          }
        }
        if (callee?.type === "MemberExpression") {
          const prop = callee.property?.name;
          const obj = callee.object?.name ?? callee.object?.property?.name ?? "";
          if (prop === "createHash") {
            const arg = node.arguments?.[0];
            if (arg?.type === "StringLiteral" && ["md5", "sha1"].includes(arg.value)) {
              push("SEC006", node);
            }
          }
          if (DB_METHODS.has(prop) && inLoop()) push("PER002", node);
          if ((prop === "parse" || prop === "stringify") && obj === "JSON" && inLoop()) {
            push("PER003", node);
          }
          if (prop === "map") {
            const cb = node.arguments?.[0];
            if (cb?.type === "ArrowFunctionExpression" && cb.async && !insidePromiseAll()) {
              push("PER004", node);
            }
          }
          if (["exec", "execSync", "spawn", "spawnSync"].includes(prop)) {
            const opts = node.arguments?.find((a: any) => a?.type === "ObjectExpression");
            const shellTrue = opts?.properties?.some(
              (p: any) =>
                p?.key?.name === "shell" && p?.value?.type === "BooleanLiteral" && p.value.value === true,
            );
            if (shellTrue) push("SEC005", node);
          }
          if (prop === "innerHTML") push("SEC003", node);
        }
        if (["readFileSync", "writeFileSync", "appendFileSync"].includes(name)) {
          push("PER006", node);
        }
        break;
      }
      case "NewExpression":
        if (node.callee?.name === "Function") push("SEC002", node);
        break;
      case "DebuggerStatement":
        push("COR002", node);
        break;
      case "JSXAttribute":
        if (node.name?.name === "dangerouslySetInnerHTML") push("SEC003", node);
        break;
      case "AwaitExpression":
        if (inLoop()) push("PER001", node);
        break;
      case "AssignmentExpression":
        if (node.left?.type === "MemberExpression" && node.left?.property?.name === "innerHTML") {
          push("SEC003", node);
        }
        {
          const parent = ancestors[ancestors.length - 2];
          if (
            parent?.type === "IfStatement" ||
            parent?.type === "WhileStatement" ||
            parent?.type === "ConditionalExpression"
          ) {
            push("COR010", node);
          }
        }
        break;
      case "NumericLiteral": {
        const parent = ancestors[ancestors.length - 2];
        if (typeof node.value === "number" && !MAGIC_OK.has(node.value)) {
          // A named ALL_CAPS constant IS the fix for a magic number — never flag it.
          const isNamedConstant =
            parent?.type === "VariableDeclarator" && /^[A-Z][A-Z0-9_]*$/.test(parent.id?.name ?? "");
          if (
            !isNamedConstant &&
            (parent?.type === "IfStatement" ||
              parent?.type === "BinaryExpression" ||
              parent?.type === "ReturnStatement" ||
              parent?.type === "VariableDeclarator")
          ) {
            push("QUA006", node);
          }
        }
        break;
      }
      case "StringLiteral": {
        const v = node.value as string;
        // Hardcoded localhost base URL — will break in production.
        if (/^https?:\/\/localhost:\d+/.test(v) || /^https?:\/\/127\.0\.0\.1:\d+/.test(v)) {
          push("QUA008", node);
        }
        break;
      }
      case "BlockStatement": {
        // Unreachable code: statements after return/throw in the same block.
        let terminated = false;
        for (const stmt of node.body ?? []) {
          if (terminated) {
            const mapped = mapLine(stmt.loc?.start?.line ?? -1);
            if ((!file.fullContent || isAdded(mapped)) && stmt.loc) {
              findings.push(
                makeFinding(
                  "COR006",
                  file.path,
                  mapped,
                  source.split("\n")[stmt.loc.start.line - 1] ?? "",
                ),
              );
            }
            break;
          }
          if (stmt?.type === "ReturnStatement" || stmt?.type === "ThrowStatement") terminated = true;
        }
        break;
      }
    }

    for (const child of Object.values(node)) {
      if (Array.isArray(child)) child.forEach(walk);
      else if (child && typeof (child as any).type === "string") walk(child);
    }

    if (
      node.type === "ForStatement" ||
      node.type === "ForInStatement" ||
      node.type === "ForOfStatement" ||
      node.type === "WhileStatement" ||
      node.type === "DoWhileStatement" ||
      node.type === "IfStatement" ||
      node.type === "ConditionalExpression" ||
      node.type === "SwitchCase" ||
      node.type === "CatchClause"
    ) {
      blockDepth--;
    }
    if (
      node.type === "ForStatement" ||
      node.type === "ForInStatement" ||
      node.type === "ForOfStatement" ||
      node.type === "WhileStatement" ||
      node.type === "DoWhileStatement"
    ) {
      loopDepth--;
    }
    ancestors.pop();
  }

  walk(ast.program);
  return findings;
}

// ---------------------------------------------------------------------------
// Public entry: analyse one file, de-duplicated and sorted.
// ---------------------------------------------------------------------------

export function analyzeFile(file: FileDiff): Finding[] {
  const all = [...lineRules(file), ...duplicateLineRule(file)];
  if (file.language === "javascript" || file.language === "typescript") {
    all.push(...astRules(file));
  }
  const seen = new Set<string>();
  return all
    .filter((f) => {
      const key = `${f.ruleId}|${f.file}|${f.line}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => a.line - b.line);
}
