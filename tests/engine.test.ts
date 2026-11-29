import { describe, it, expect } from "vitest";
import { parseDiff } from "../lib/engine/diffParser";
import { analyzeFile } from "../lib/engine/rules";
import { scoreFindings } from "../lib/engine/scoring";
import { SAMPLE_DIFF } from "../lib/engine/sampleDiff";
import { reviewDiff, reviewSample } from "../lib/engine";

describe("engine — sample diff (planted issues)", () => {
  it("finds issues from every agent", async () => {
    const result = await reviewSample();
    const agents = new Set(result.findings.map((f) => f.agent));
    expect(agents.has("security")).toBe(true);
    expect(agents.has("correctness")).toBe(true);
    expect(agents.has("performance")).toBe(true);
    expect(agents.has("quality")).toBe(true);
    expect(result.findings.length).toBeGreaterThanOrEqual(10);
    expect(result.score).toBeLessThan(60);
    expect(result.verdict).toBe("request_changes");
  });

  it("catches the specific planted bugs", async () => {
    const result = await reviewSample();
    const ids = new Set(result.findings.map((f) => f.ruleId));
    expect(ids.has("SEC001")).toBe(true); // hardcoded JWT secret / API key
    expect(ids.has("SEC002")).toBe(true); // eval()
    expect(ids.has("SEC004")).toBe(true); // SQL string interpolation
    expect(ids.has("SEC006")).toBe(true); // md5
    expect(ids.has("SEC008")).toBe(true); // password logged
    expect(ids.has("COR001")).toBe(true); // == null
    expect(ids.has("COR002")).toBe(true); // console.log
    expect(ids.has("PER001")).toBe(true); // await in loop
    expect(ids.has("PER002")).toBe(true); // N+1 query in loop
    expect(ids.has("PER004")).toBe(true); // async .map without Promise.all
    expect(ids.has("QUA002")).toBe(true); // nesting depth > 4
    expect(ids.has("QUA005")).toBe(true); // TODO marker
  });

  it("reports findings only on added lines with file + line", async () => {
    const result = await reviewSample();
    for (const f of result.findings) {
      expect(f.file).toBe("src/routes/auth.ts");
      expect(f.line).toBeGreaterThan(0);
      expect(f.message.length).toBeGreaterThan(0);
      expect(f.suggestion.length).toBeGreaterThan(0);
    }
  });
});

describe("engine — clean code", () => {
  it("scores a clean diff 100/100 and approves", async () => {
    const diff = `diff --git a/src/greet.ts b/src/greet.ts
index 0000000..1111111 100644
--- a/src/greet.ts
+++ b/src/greet.ts
@@ -0,0 +1,8 @@
+export function greet(name: string): string {
+  if (!name) {
+    throw new Error("Name is required");
+  }
+  return \`Hello, \${name}!\`;
+}
+
+export const MAX_RETRIES = 3;
+`;
    const result = await reviewDiff(diff);
    expect(result.score).toBe(100);
    expect(result.verdict).toBe("approve");
    expect(result.findings).toHaveLength(0);
  });
});

describe("engine — python rules", () => {
  it("flags bare except and mutable default arguments", () => {
    const files = parseDiff(`diff --git a/app.py b/app.py
index 0000000..1111111 100644
--- a/app.py
+++ b/app.py
@@ -0,0 +1,6 @@
+def fetch_items(cache=[]):
+    try:
+        return load()
+    except:
+        return []
`);
    const findings = analyzeFile(files[0]);
    const ids = new Set(findings.map((f) => f.ruleId));
    expect(ids.has("COR007")).toBe(true);
    expect(ids.has("COR008")).toBe(true);
  });
});

describe("scoring", () => {
  it("deducts by severity and blocks on critical findings", () => {
    const base = {
      ruleId: "X",
      agent: "security" as const,
      file: "a.ts",
      line: 1,
      message: "m",
      suggestion: "s",
      code: "x",
    };
    const one = scoreFindings([{ ...base, severity: "critical" as const }]);
    expect(one.score).toBe(85);
    expect(one.verdict).toBe("request_changes"); // any critical blocks

    const mixed = scoreFindings([
      { ...base, severity: "high" as const },
      { ...base, severity: "medium" as const },
      { ...base, severity: "low" as const },
    ]);
    expect(mixed.score).toBe(100 - 8 - 4 - 1);
    expect(mixed.verdict).toBe("approve");

    const bad = scoreFindings([
      { ...base, severity: "high" as const },
      { ...base, severity: "high" as const },
      { ...base, severity: "high" as const },
      { ...base, severity: "high" as const },
      { ...base, severity: "high" as const },
      { ...base, severity: "high" as const },
    ]);
    expect(bad.score).toBe(100 - 48);
    expect(bad.verdict).toBe("request_changes");
  });
});
