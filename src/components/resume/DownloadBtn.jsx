import React from "react";
import { FiDownload } from "react-icons/fi";
import { useReactToPrint } from "react-to-print";
import { useCoins } from "../../apis/user.api";
function DownloadBtn({ docRef, user, setUser }) {
  const [busy, setBusy] = React.useState(false);
  const handlePdf = useReactToPrint({
    contentRef: docRef,
    documentTitle: "InterviewMate AI",
  });

  const handleDownload = async () => {
    if (busy || !docRef.current) return;
    if (
      !window.confirm(
        "Open print preview for 10 coins? Canceling print will still cost 10 coins.",
      )
    )
      return;
    setBusy(true);
    try {
      const coinResponse = await useCoins({
        coins: 10,
        action: "download-pdf",
      });

      await handlePdf();
      setUser((prev) => ({
        ...prev,
        interviewCoin: coinResponse?.interviewCoin,
      }));
    } catch (error) {
      if (error.response?.status === 403) {
        return alert("Not enough Interview Coins.");
      }
      alert(error.response?.data?.message || "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <button
      disabled={busy}
      onClick={handleDownload}
      className="flex items-center gap-2 rounded-lg bg-black px-3 py-2 text-xs text-white"
    >
      <FiDownload />
      Download PDF
    </button>
  );
}

export default DownloadBtn;
