import { NextResponse } from "next/server";
import mongoose from "mongoose";
import cache from "../../../server/cache";
import User from "../../../server/auth/model/user.model";
import {
  login,
  logout,
} from "../../../server/auth/controllers/auth.controller";
export const runtime = "nodejs";
export const maxDuration = 120;
const routes = {
  "POST auth/login": () => login,
  "GET auth/logout": () => logout,
  "POST resume/upload": async () =>
    (await import("../../../server/resume/controllers/resume.controller"))
      .uploadResume,
  "GET resume/get-resume": async () =>
    (await import("../../../server/resume/controllers/resume.controller"))
      .getResume,
  "POST interview/start": async () =>
    (await import("../../../server/interview/controllers/interview.controller"))
      .startInterview,
  "POST interview/answer": async () =>
    (await import("../../../server/interview/controllers/interview.controller"))
      .submitAnswer,
  "GET interview/all": async () =>
    (await import("../../../server/interview/controllers/interview.controller"))
      .getAllInterviews,
  "GET interview/:id": async () =>
    (await import("../../../server/interview/controllers/interview.controller"))
      .getInterview,
  "POST roadmap/generate": async () =>
    (await import("../../../server/roadmap/controllers/roadmap.controller"))
      .generateRoadmap,
  "GET roadmap/all": async () =>
    (await import("../../../server/roadmap/controllers/roadmap.controller"))
      .getAllRoadmap,
  "GET roadmap/:id": async () =>
    (await import("../../../server/roadmap/controllers/roadmap.controller"))
      .getRoadmapbyId,
  "POST billing/create": async () =>
    (await import("../../../server/billing/controllers/billing.controller"))
      .createOrder,
  "POST billing/verify": async () =>
    (await import("../../../server/billing/controllers/billing.controller"))
      .verifyPayment,
};
const fail = (status, message) =>
  NextResponse.json({ success: false, message }, { status });
async function handle(request, context) {
  const { path } = await context.params;
  const key =
    request.method + " " + path.join("/").replace(/\/[a-f0-9]{24}$/i, "/:id");
  const session = request.cookies.get("session")?.value;
  if (request.headers.get("sec-fetch-site") === "cross-site")
    return fail(403, "Use the app directly");
  if (key === "GET health") return NextResponse.json({ ok: true });
  if (
    !routes[key] &&
    !["GET me", "POST auth/use-coins", "POST interview/transcribe"].includes(
      key,
    )
  )
    return fail(404, "Unknown route");
  if (key === "GET auth/logout" && !session)
    return NextResponse.json({ success: true });
  if (!session && key !== "POST auth/login") return fail(401, "Unauthorized");
  if (!process.env.MONGODB_URL) return fail(503, "Configure MONGODB_URL");
  try {
    if (mongoose.connection.readyState !== 1) {
      globalThis.dbPending ??= mongoose
        .connect(process.env.MONGODB_URL, { serverSelectionTimeoutMS: 8000 })
        .finally(() => {
          globalThis.dbPending = null;
        });
      await globalThis.dbPending;
    }
    let user;
    if (key !== "POST auth/login" && key !== "GET auth/logout") {
      const data = JSON.parse(
        (await cache.get("session:" + session)) || "null",
      );
      if (!data) return fail(401, "Session expired");
      user = await User.findById(data.userId).lean();
      if (!user) return fail(401, "Unknown account");
      if (key === "GET me")
        return NextResponse.json({
          success: true,
          user: {
            userId: user._id,
            name: user.name,
            email: user.email,
            interviewCoin: user.interviewCoin,
          },
        });
    }
    if (key === "POST interview/transcribe")
      return await (
        await import("../../../server/interview/transcribe")
      ).transcribe(request, user);
    const req = {
      headers: { "x-user-id": user?._id.toString() },
      cookies: { session },
      params: { id: path[1] },
      secure: (
        request.headers.get("x-forwarded-proto") || request.nextUrl.protocol
      ).startsWith("https"),
      body: {},
    };
    if (key === "POST resume/upload") {
      const max = 20 * 1024 * 1024;
      if (Number(request.headers.get("content-length")) > max + 65536)
        return fail(413, "20 MB maximum");
      const file = (await request.formData()).get("resume");
      if (!file || !file.size || file.size > max)
        return fail(400, "PDF up to 20 MB required");
      req.file = { buffer: Buffer.from(await file.arrayBuffer()) };
      if (req.file.buffer.toString("ascii", 0, 5) !== "%PDF-")
        return fail(400, "Invalid PDF");
    } else if (request.method === "POST") {
      if (!request.headers.get("content-type")?.includes("application/json"))
        return fail(415, "Expected JSON");
      if (Number(request.headers.get("content-length")) > 1048576)
        return fail(413, "Request too large");
      try {
        req.body = await request.json();
        if (
          !req.body ||
          typeof req.body !== "object" ||
          Array.isArray(req.body)
        )
          throw new Error();
      } catch {
        return fail(400, "Invalid JSON");
      }
    }
    if (key === "POST auth/use-coins") {
      const cost = { "download-pdf": 10 }[req.body.action];
      if (!Number.isInteger(cost) || cost !== req.body.coins)
        return fail(400, "Invalid cost");
      const updated = await User.findOneAndUpdate(
        { _id: user._id, interviewCoin: { $gte: cost } },
        { $inc: { interviewCoin: -cost } },
        { new: true },
      );
      return updated
        ? NextResponse.json({
            success: true,
            interviewCoin: updated.interviewCoin,
          })
        : fail(403, "Insufficient coins");
    }
    const cost = {
      "POST resume/upload": 10,
      "POST roadmap/generate": 20,
      "POST interview/start": 50,
    }[key];
    let status = 200,
      cookie;
    const res = {
      status(n) {
        status = n;
        return this;
      },
      cookie(name, value, opts) {
        cookie = {
          name,
          value,
          ...opts,
          path: "/",
          maxAge: opts.maxAge / 1000,
        };
      },
      clearCookie(name, opts) {
        this.cookie(name, "", { ...opts, maxAge: 0 });
      },
      json(data) {
        if (cost && status < 400) data.interviewCoin = balance;
        const response = NextResponse.json(
          status >= 500 && key !== "POST billing/create"
            ? { message: "Operation failed" }
            : data,
          { status },
        );
        if (cookie) response.cookies.set(cookie);
        return response;
      },
    };
    if (cost && !process.env.GROQ_API_KEY)
      return fail(503, "Configure GROQ_API_KEY");
    const controller = await routes[key]();
    if (!cost) return await controller(req, res);
    const account = await User.findOneAndUpdate(
      { _id: user._id, interviewCoin: { $gte: cost } },
      { $inc: { interviewCoin: -cost } },
      { new: true },
    );
    if (!account) return fail(403, "Insufficient coins");
    const balance = account.interviewCoin;
    let success = false;
    try {
      const result = await controller(req, res);
      success = result.ok;
      return result;
    } finally {
      if (!success)
        await User.updateOne(
          { _id: user._id },
          { $inc: { interviewCoin: cost } },
        );
    }
  } catch (error) {
    console.error(key, error.name);
    return fail(500, "Check database and provider configuration");
  }
}
export { handle as GET, handle as POST };
