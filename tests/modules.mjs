import assert from "node:assert/strict";
import crypto from "node:crypto";
import mongoose from "mongoose";
process.env.GROQ_API_KEY = "test";
process.env.RAZORPAY_KEY_ID = "test";
process.env.RAZORPAY_KEY_SECRET = "test";
const { default: graph } = await import("../server/interview/graph/graph.js");
const { default: llm } = await import("../server/interview/config/llm.js");
let prompts = [];
llm.invoke = async (prompt) => {
  prompts.push(prompt);
  return {
    content: JSON.stringify(
      prompts.length === 1
        ? { feedback: "last question evaluation", score: 85 }
        : { overallScore: 85, summary: "Sample report" },
    ),
  };
};
const result = await graph.invoke({
  action: "feedback",
  completed: true,
  role: "Backend",
  type: "technical",
  question: "Explain HTTP",
  answer: "Candidate answer",
  questions: [{ question: "Explain HTTP" }],
});
assert.equal(result.report.overallScore, 85);
assert.match(prompts[1], /last question evaluation/);
assert.match(prompts[1], /Candidate answer/);
console.log("Report includes last answer and feedback");
const { default: billing } =
  await import("../server/billing/models/billing.model.js");
const { default: provider } =
  await import("../server/billing/configs/razorpay.js");
const { default: user } = await import("../server/auth/model/user.model.js");
const { verifyPayment } =
  await import("../server/billing/controllers/billing.controller.js");
const req = {
  headers: { "x-user-id": "sample" },
  body: {
    razorpay_order_id: "order",
    razorpay_payment_id: "id",
    razorpay_signature: "invalid",
  },
};
const res = {
  status(code) {
    this.code = code;
    return this;
  },
  json(data) {
    return data;
  },
};
let credits = 0,
  paid = false;
provider.payments.fetch = async () => ({
  order_id: "order",
  status: "captured",
  currency: "INR",
  amount: 19900,
});
billing.findOne = async () => ({ amount: 199, interviewCoins: 300 });
mongoose.connection.transaction = async (fn) => fn({});
billing.updateOne = async (query) => {
  assert.equal(query.status, "created");
  const modifiedCount = paid ? 0 : 1;
  paid = true;
  return { modifiedCount };
};
user.findByIdAndUpdate = (_, update) => ({
  orFail() {
    credits += update.$inc.interviewCoin;
  },
});
user.findById = async () => ({ interviewCoin: credits });
await verifyPayment(req, res);
assert.equal(res.code, 400);
req.body.razorpay_signature = crypto
  .createHmac("sha256", "test")
  .update("order|id")
  .digest("hex");
for (let n = 0; n < 2; n++)
  assert.equal((await verifyPayment(req, res)).interviewCoin, 300);
assert.equal(credits, 300);
console.log(
  "Invalid payment rejected, repeated verification credited once in mock",
);
const { uploadResume } =
  await import("../server/resume/controllers/resume.controller.js");
await uploadResume(
  { file: { buffer: Buffer.from("%PDF-1.7\ninvalid") }, headers: req.headers },
  res,
);
assert.equal(res.code, 422);
console.log("Malformed PDF rejected");
