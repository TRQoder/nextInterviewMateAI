let pending;
export function loadCheckout() {
  if (typeof window.Razorpay === "function")
    return Promise.resolve(window.Razorpay);
  if (pending) return pending;
  pending = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    const timer = setTimeout(fail, 15000);
    function fail() {
      clearTimeout(timer);
      script.remove();
      reject(
        new Error(
          "Razorpay could not load. Check your connection or site-specific content blocking, then retry.",
        ),
      );
    }
    script.onerror = fail;
    script.onload = () => {
      clearTimeout(timer);
      if (typeof window.Razorpay !== "function") return fail();
      resolve(window.Razorpay);
    };
    document.head.appendChild(script);
  }).finally(() => {
    pending = null;
  });
  return pending;
}
