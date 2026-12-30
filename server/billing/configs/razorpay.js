import Razorpay from "razorpay";

export const keyId =
  process.env.RAZORPAY_KEY_ID?.trim() ||
  process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.trim();
export const secret = process.env.RAZORPAY_KEY_SECRET?.trim();
const razorpay =
  keyId &&
  secret &&
  new Razorpay({
    key_id: keyId,
    key_secret: secret,
  });

export default razorpay;
