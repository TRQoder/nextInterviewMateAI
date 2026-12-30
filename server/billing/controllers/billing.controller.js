import mongoose from "mongoose";
import User from "../../auth/model/user.model.js";
import razorpay, { keyId, secret } from "../configs/razorpay.js";
import Billing from "../models/billing.model.js";
import crypto from "crypto";

const PLANS = {
  starter: {
    amount: 199,
    interviewCoins: 300,
  },
};

export const createOrder = async (req, res) => {
  try {
    const { planId } = req.body;
    const userId = req.headers["x-user-id"];
    const plan = PLANS[planId];

    if (planId !== "starter" || !plan) {
      return res.status(400).json({
        success: false,
        message: "Invalid plan",
      });
    }

    if (!razorpay)
      return res
        .status(503)
        .json({
          message:
            "Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET on the server, then restart.",
        });
    const order = await razorpay.orders.create({
      amount: plan.amount * 100,
      currency: "INR",
      receipt: `receipt_${Date.now()}`,
    });

    await Billing.create({
      userId,
      amount: plan.amount,
      interviewCoins: plan.interviewCoins,
      razorpayOrderId: order.id,
      status: "created",
    });

    return res.status(201).json({
      success: true,
      keyId,
      order,
    });
  } catch (error) {
    const code = Number(error.statusCode || error.response?.status);
    const message =
      code === 401 || code === 403
        ? "Razorpay rejected the credentials. Check the matching Key ID and secret for the same mode."
        : error.name === "ValidationError" || error.name === "MongoServerError"
          ? "Could not save the order. Check MongoDB."
          : code === 400
            ? "Razorpay rejected the order. Check account settings."
            : "Order creation failed. Check Razorpay connectivity and database access.";
    return res.status(502).json({ success: false, message });
  }
};

export const verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      req.body;

    const userId = req.headers["x-user-id"];
    const expected = crypto
      .createHmac("sha256", secret)
      .update(razorpay_order_id + "|" + razorpay_payment_id)
      .digest("hex");
    if (expected !== razorpay_signature)
      return res.status(400).json({ message: "Invalid signature" });
    const details = await razorpay.payments.fetch(razorpay_payment_id);
    const payment = await Billing.findOne({
      userId,
      razorpayOrderId: razorpay_order_id,
    });
    if (
      !payment ||
      details.order_id !== razorpay_order_id ||
      details.status !== "captured" ||
      details.currency !== "INR" ||
      Number(details.amount) !== payment.amount * 100
    )
      return res
        .status(409)
        .json({ message: "Payment not captured or mismatched" });
    await mongoose.connection.transaction(async (session) => {
      const changed = await Billing.updateOne(
        { _id: payment._id, status: "created" },
        { $set: { status: "paid", razorpayPaymentId: razorpay_payment_id } },
        { session },
      );
      if (changed.modifiedCount)
        await User.findByIdAndUpdate(
          userId,
          { $inc: { interviewCoin: payment.interviewCoins } },
          { session },
        ).orFail();
    });
    return res.json({
      success: true,
      interviewCoin: (await User.findById(userId)).interviewCoin,
    });
  } catch (error) {
    return res.status(500).json({ message: "Payment verification failed" });
  }
};
