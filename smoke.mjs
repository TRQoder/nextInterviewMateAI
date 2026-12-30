import assert from "node:assert/strict";
const base = process.env.TEST_URL || "http://localhost:3000";
const id = "a".repeat(24);
for (const path of [
  "",
  "dashboard",
  "resume",
  "scorer",
  "interview",
  "interview/" + id,
  "interview/" + id + "/report",
  "roadmap",
  "billing",
  "api/health",
  "male-ai.mp4",
  "female-ai.mp4",
]) {
  const r = await fetch(base + "/" + path);
  assert.equal(r.status, 200, path);
  await r.body.cancel();
}
for (const route of [
  "GET me",
  "GET interview/all",
  "GET roadmap/all",
  "GET resume/get-resume",
  "POST billing/create",
  "POST interview/start",
  "POST interview/transcribe",
  "POST auth/use-coins",
  "POST resume/upload",
]) {
  const [method, path] = route.split(" ");
  const r = await fetch(base + "/api/" + path, {
    method,
    headers: { "x-user-id": id },
  });
  assert.equal(r.status, 401, path);
}
assert.equal(
  (await fetch(base + "/api/auth/add-coins", { method: "POST" })).status,
  404,
);
console.log("22 HTTP checks passed");
