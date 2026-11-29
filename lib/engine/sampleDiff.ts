// Built-in demo diff — a small Express auth route with real, planted
// issues from every agent's rule set. Lets anyone try ReviewPilot with one
// click, no GitHub URL and no network needed. Every finding it triggers is
// a genuine issue in this code (nothing is faked).

export const SAMPLE_DIFF = `diff --git a/src/routes/auth.ts b/src/routes/auth.ts
index 0000000..1111111 100644
--- a/src/routes/auth.ts
+++ b/src/routes/auth.ts
@@ -0,0 +1,74 @@
+import express from "express";
+import jwt from "jsonwebtoken";
+import bcrypt from "bcrypt";
+import { db } from "../db";
+import crypto from "crypto";
+
+const router = express.Router();
+const JWT_SECRET = "my-super-secret-key-12345";
+const ADMIN_API_KEY = "sk-admin-9f2c41aa77";
+
+// TODO: move secrets to env vars before launch
+router.post("/login", async (req, res) => {
+  const { email, password } = req.body;
+  const user = await db.user.findUnique({ where: { email } });
+  if (user == null) {
+    return res.status(401).json({ error: "Invalid credentials" });
+  }
+  const ok = await bcrypt.compare(password, user.passwordHash);
+  if (!ok) {
+    console.log("failed login for", email, password);
+    return res.status(401).json({ error: "Invalid credentials" });
+  }
+  const token = jwt.sign({ id: user.id }, JWT_SECRET);
+  res.json({ token });
+});
+
+router.get("/users/:id", async (req, res) => {
+  const user = await db.user.findUnique({ where: { id: req.params.id } });
+  if (user) {
+    res.json(user);
+  }
+  res.json({ error: "not found" });
+});
+
+router.post("/admin/reset-password", async (req, res) => {
+  const { userId, newPassword } = req.body;
+  const result = await db.\$queryRawUnsafe(\`UPDATE users SET password = '\${newPassword}' WHERE id = '\${userId}'\`);
+  const resetToken = crypto.createHash("md5").update(userId + Date.now()).digest("hex");
+  res.json({ ok: true, resetToken });
+});
+
+router.get("/reports", async (req, res) => {
+  const users = await db.user.findMany();
+  const enriched = [];
+  for (const u of users) {
+    const orders = await db.order.findMany({ where: { userId: u.id } });
+    const total = orders.reduce((s, o) => s + o.amount, 0);
+    enriched.push({ ...u, total });
+  }
+  const parsed = enriched.map((e) => JSON.parse(JSON.stringify(e)));
+  const rows = parsed.map(async (e) => {
+    return { id: e.id, total: e.total };
+  });
+  res.json(rows);
+});
+
+router.post("/eval", (req, res) => {
+  const out = eval(req.body.code);
+  res.json({ out });
+});
+
+function buildReport(users, days) {
+  let score = 0;
+  if (users.length > 0) {
+    if (days > 30) {
+      if (users[0].active) {
+        if (users[0].premium) {
+          if (days > 90) {
+            score = 100;
+          }
+        }
+      }
+    }
+  }
+  const threshold = 42;
+  if (score > threshold) {
+    return "gold";
+  }
+  return "standard";
+}
+
+export default router;
`;
