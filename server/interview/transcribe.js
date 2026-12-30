import Interview from "./models/interview.model.js";
const limits = new Map();
const max = 4 * 1024 * 1024;
export async function transcribe(request, user) {
  const fail = (status, message) => Response.json({ message }, { status });
  const id = request.headers.get("x-interview-id");
  if (
    !/^[a-f0-9]{24}$/i.test(id || "") ||
    !(await Interview.exists({
      _id: id,
      userId: user._id,
      status: "in-progress",
    }))
  )
    return fail(403, "Open an active interview first.");
  const type = request.headers.get("content-type")?.split(";")[0];
  const ext = { "audio/webm": "webm", "audio/mp4": "mp4" }[type];
  if (!ext) return fail(415, "Unsupported recording format.");
  const length = Number(request.headers.get("content-length"));
  if (length > max) return fail(413, "Recording too large. Use shorter clips.");
  if (!process.env.GROQ_API_KEY)
    return fail(503, "Configure GROQ_API_KEY on the server.");
  const now = Date.now(),
    uid = String(user._id);
  for (const [key, entry] of limits) if (entry.until <= now) limits.delete(key);
  const entry = limits.get(uid) || { count: 0, until: now + 60000 };
  limits.set(uid, entry);
  if (++entry.count > 12)
    return fail(429, "Please wait a minute before retrying.");
  if (!request.body) return fail(400, "Empty recording.");
  const chunks = [];
  let total = 0;
  for await (const chunk of request.body) {
    total += chunk.length;
    if (total > max) return fail(413, "Recording too large.");
    chunks.push(chunk);
  }
  if (total < 128) return fail(400, "Recording too short. Record again.");
  const form = new FormData();
  form.set("file", new Blob(chunks, { type }), "answer." + ext);
  form.set("model", "whisper-large-v3-turbo");
  form.set("response_format", "json");
  form.set("temperature", "0");
  try {
    const result = await fetch(
      "https://api.groq.com/openai/v1/audio/transcriptions",
      {
        method: "POST",
        headers: { Authorization: "Bearer " + process.env.GROQ_API_KEY },
        body: form,
        signal: AbortSignal.timeout(30000),
      },
    );
    if (!result.ok)
      return fail(
        502,
        result.status === 429
          ? "Speech quota reached. Retry later."
          : "Speech service failed. Check Groq access or retry.",
      );
    const text = (await result.json()).text?.trim();
    if (!text) return fail(422, "No speech detected. Record again.");
    return Response.json(
      { text },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return fail(503, "Speech service unavailable. Retry or type instead.");
  }
}
