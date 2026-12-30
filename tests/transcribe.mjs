import assert from "node:assert/strict";
import Interview from "../server/interview/models/interview.model.js";
import { transcribe } from "../server/interview/transcribe.js";
process.env.GROQ_API_KEY = "dummy";
const id = "a".repeat(24),
  user = { _id: "local" };
const request = () =>
  new Request("http://localhost/", {
    method: "POST",
    headers: { "x-interview-id": id, "content-type": "audio/webm" },
    body: new Uint8Array(1000),
  });
Interview.exists = async () => false;
assert.equal((await transcribe(request(), user)).status, 403);
Interview.exists = async (q) =>
  q.userId === user._id && q.status === "in-progress";
global.fetch = async (url, { body }) => {
  assert.equal(body.get("model"), "whisper-large-v3-turbo");
  assert.equal(body.get("file").size, 1000);
  return Response.json({ text: "Test answer" });
};
assert.equal(
  (await (await transcribe(request(), user)).json()).text,
  "Test answer",
);
global.fetch = async () => new Response(null, { status: 429 });
assert.equal((await transcribe(request(), user)).status, 502);
console.log("Server mock tests passed");
