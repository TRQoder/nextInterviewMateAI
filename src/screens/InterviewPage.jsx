import dynamic from "next/dynamic";
const Report = dynamic(() => import("../components/interview/Step3report"));
import { useEffect } from "react";
import { useState } from "react";
import { useNavigate, useParams } from "../navigation";
import { getInterview } from "../apis/interview.api";
const Step2interview = dynamic(
  () => import("../components/interview/Step2interview"),
);

function InterviewPage({ user, setUser, showReport = false }) {
  const { id } = useParams();
  const [loading, setLoading] = useState(true);
  const [interview, setInterview] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    setLoading(true);
    const fetchInterview = async () => {
      const response = await getInterview(id);
      if (!active) return;
      const data = response?.interview;
      if (!data) {
        setLoading(false);
        return;
      }
      if (showReport && data.status !== "completed") {
        navigate("/interview/" + id, { replace: true });
        return;
      }
      if (!showReport && data.status === "completed") {
        navigate(`/interview/${id}/report`, { replace: true });
        return;
      }
      setInterview(data);
      setLoading(false);
    };

    fetchInterview();

    return () => {
      active = false;
    };
  }, [id, navigate, showReport]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#07000F] flex items-center justify-center">
        <div className="w-12 h-12 rounded-full border-4 border-white/20 border-t-white animate-spin" />
      </div>
    );
  }
  if (showReport && interview?.status === "completed")
    return <Report user={user} setUser={setUser} report={interview} />;
  if (!interview?.questions?.[interview.currentQuestion])
    return (
      <main className="p-10 text-black">
        Interview unavailable.{" "}
        <button onClick={() => location.reload()}>Retry</button> ·{" "}
        <button onClick={() => navigate("/dashboard")}>Dashboard</button>
      </main>
    );

  return (
    <Step2interview
      key={id}
      interviewData={{
        interviewId: interview._id,
        currentQuestion: interview.currentQuestion,
        totalQuestions: interview.questions.length,
        question: interview.questions[interview.currentQuestion],
      }}
      user={user}
    />
  );
}

export default InterviewPage;
