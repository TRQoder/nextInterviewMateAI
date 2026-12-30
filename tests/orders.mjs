import assert from "node:assert/strict";
process.env.RAZORPAY_KEY_ID = "rzp_test_mock";
process.env.RAZORPAY_KEY_SECRET = "test_secret_only";
const { default: provider } =
  await import("../server/billing/configs/razorpay.js");
const { default: Billing } =
  await import("../server/billing/models/billing.model.js");
const { createOrder } =
  await import("../server/billing/controllers/billing.controller.js");
const req = {
  body: { planId: "starter" },
  headers: { "x-user-id": "example" },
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
let saved;
Billing.create = async (input) => {
  saved = input;
};
provider.orders.create = async (input) => ({ ...input, id: "order_mock" });
const result = await createOrder(req, res);
assert.equal(res.code, 201);
assert.equal(result.keyId, "rzp_test_mock");
assert.equal(result.order.amount, 19900);
assert.equal(saved.interviewCoins, 300);
assert(!JSON.stringify(result).includes("test_secret_only"));
provider.orders.create = async () => {
  throw { statusCode: 401 };
};
assert.match((await createOrder(req, res)).message, /credentials/);
console.log(
  "PASS order amount, credit count, key handling, provider rejection",
);
