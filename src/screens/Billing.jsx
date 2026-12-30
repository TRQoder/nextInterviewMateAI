import Header from "../components/Header";
import { loadCheckout } from "../utils/checkout";
import React from "react";

import { useState } from "react";

import api from "../utils/axios";
import { useNavigate } from "../navigation";

function Billing({ user, setUser }) {
  const navigate = useNavigate();
  const [paying, setPaying] = useState(false);
  const [message, setMessage] = useState("");
  const lock = React.useRef(false);
  const mounted = React.useRef(true);
  React.useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  function reset(message = "") {
    lock.current = false;
    setPaying(false);
    setMessage(message);
  }
  const handlePayment = async () => {
    if (lock.current) return;
    lock.current = true;
    setPaying(true);
    try {
      setMessage("Loading secure checkout…");
      const Checkout = await loadCheckout();
      if (!mounted.current) return;
      setMessage("Creating order…");
      const { data } = await api.post(
        "/api/billing/create",
        { planId: "starter" },
        { timeout: 25000 },
      );
      if (!mounted.current) return;
      const { order, keyId } = data;
      if (!order?.id || !keyId)
        throw new Error(
          "Order information is incomplete. Update both the app and server.",
        );
      let verifying = false;
      const checkout = new Checkout({
        key: keyId,
        amount: order.amount,
        currency: order.currency,
        order_id: order.id,
        name: "InterviewMate AI",
        description: "300 Interview Coins",
        prefill: { name: user?.name, email: user?.email },
        theme: { color: "#6d28d9" },
        modal: {
          ondismiss: () => {
            if (!verifying)
              reset(
                "Checkout closed. If you were charged, check your balance before retrying.",
              );
          },
        },
        handler: async (response) => {
          if (verifying) return;
          verifying = true;
          setMessage("Verifying payment…");
          try {
            const result = await api.post("/api/billing/verify", response);
            setUser((prev) => ({
              ...prev,
              interviewCoin: result.data.interviewCoin,
            }));
            if (mounted.current) {
              reset("Payment verified.");
              navigate("/dashboard");
            }
          } catch {
            setMessage(
              "Payment not confirmed. Do not pay again. Check the payment status for order " +
                order.id,
            );
          }
        },
      });
      setMessage(
        "Checkout opened. If it is hidden, check site permissions for Razorpay.",
      );
      checkout.open();
    } catch (error) {
      reset(
        error.response?.data?.message ||
          error.message ||
          "Unable to open checkout.",
      );
    }
  };
  return (
    <div className="workspace min-h-screen text-[#19192d]">
      <Header />

      <div className="mx-auto max-w-3xl px-4 py-10">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-[#0A0A0A]">Interview Coins</h1>
          <p className="mt-2 text-sm text-black/45">
            Your balance: {user?.interviewCoin} coins
          </p>
        </div>

        {message && (
          <p
            role="status"
            className="mt-4 text-center text-sm text-violet-900 bg-violet-50 rounded-lg p-3"
          >
            {message}
          </p>
        )}
        <div className="mt-8 grid gap-5 sm:grid-cols-2">
          <section className="pane">
            <h2>Coin costs</h2>
            {[
              ["Mock interview", 50],
              ["Learning roadmap", 20],
              ["Resume analysis", 10],
              ["PDF download", 10],
            ].map(([name, cost]) => (
              <div
                className="between py-3 text-sm border-t border-slate-200"
                key={name}
              >
                <span>{name}</span>
                <strong>{cost}</strong>
              </div>
            ))}
          </section>
          <section className="flex flex-col justify-center rounded-3xl p-7 bg-[#211c49] text-white">
            <h2 className="text-xl font-semibold">300 interview coins</h2>
            <p className="mt-5 text-4xl font-bold">₹199</p>
            <p className="mt-2 text-sm text-violet-100">One-time purchase</p>
            <button
              className="primary mt-7"
              disabled={paying}
              onClick={handlePayment}
            >
              {paying ? "Checkout in progress…" : "Buy Now"}
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
export default Billing;
