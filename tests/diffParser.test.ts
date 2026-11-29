import { describe, it, expect } from "vitest";
import { parseDiff, parsePrUrl } from "../lib/engine/diffParser";

const DIFF = `diff --git a/src/app.ts b/src/app.ts
index 1111111..2222222 100644
--- a/src/app.ts
+++ b/src/app.ts
@@ -1,4 +1,6 @@
 import { x } from "./x";
+const API_KEY = "sk-live-123456";
+console.log("debug", x);
 const y = 1;
-const removed = true;
+const added = 2;
diff --git a/src/util.py b/src/util.py
index 3333333..4444444 100644
--- a/src/util.py
+++ b/src/util.py
@@ -10,2 +10,3 @@
 def old():
     pass
+def new():
+    return 42
`;

describe("parseDiff", () => {
  it("extracts per-file added lines with correct new-file line numbers", () => {
    const files = parseDiff(DIFF);
    expect(files).toHaveLength(2);
    expect(files[0].path).toBe("src/app.ts");
    expect(files[0].language).toBe("typescript");
    expect(files[0].addedLines).toEqual([
      { lineNo: 2, content: 'const API_KEY = "sk-live-123456";' },
      { lineNo: 3, content: 'console.log("debug", x);' },
      { lineNo: 5, content: "const added = 2;" },
    ]);
    expect(files[1].path).toBe("src/util.py");
    expect(files[1].language).toBe("python");
    expect(files[1].addedLines).toEqual([
      { lineNo: 12, content: "def new():" },
      { lineNo: 13, content: "    return 42" },
    ]);
  });

  it("ignores removed lines and files with no additions", () => {
    const files = parseDiff("diff --git a/a.ts b/a.ts\n--- a/a.ts\n+++ b/a.ts\n@@ -1,1 +1,0 @@\n-const gone = 1;\n");
    expect(files).toHaveLength(0);
  });

  it("returns empty for an empty diff", () => {
    expect(parseDiff("")).toEqual([]);
  });
});

describe("parsePrUrl", () => {
  it("parses a standard GitHub PR URL", () => {
    expect(parsePrUrl("https://github.com/facebook/react/pull/12345")).toEqual({
      owner: "facebook",
      repo: "react",
      pr: 12345,
    });
  });

  it("accepts trailing paths and /files suffixes", () => {
    expect(parsePrUrl("https://github.com/vercel/next.js/pull/999/files")).toEqual({
      owner: "vercel",
      repo: "next.js",
      pr: 999,
    });
  });

  it("rejects non-PR URLs", () => {
    expect(parsePrUrl("https://github.com/facebook/react")).toBeNull();
    expect(parsePrUrl("https://github.com/facebook/react/issues/1")).toBeNull();
    expect(parsePrUrl("not a url")).toBeNull();
  });
});
