import Header from "../components/Header";
import { useState } from "react";
import ResumeForm from "../components/resume/ResumeForm";
import initialData from "../components/resume/initialData";

import { FiArrowLeft, FiArrowRight, FiEye } from "react-icons/fi";

import PreviewResume from "../components/resume/PreviewResume";
const STEPS = [
  {
    step: 1,
    title: "Personal Information",
    subtitle: "Your basic contact details",
  },
  {
    step: 2,
    title: "Professional Summary",
    subtitle: "A quick intro about yourself",
  },
  { step: 3, title: "Skills", subtitle: "Your technical skills" },
  {
    step: 4,
    title: "Work Experience",
    subtitle: "Your past jobs & internships",
  },
  { step: 5, title: "Projects", subtitle: "Projects you have built" },
  { step: 6, title: "Education", subtitle: "Your academic background" },
];

const TOTAL_STEPS = STEPS.length;

function ResumeBuilder({ user, setUser }) {
  const [currentStep, setCurrentStep] = useState(1);
  const [data, setData] = useState(initialData);
  const [showPreview, setShowPreview] = useState(false);

  const progressPct = (currentStep / TOTAL_STEPS) * 100;
  const activeStep = STEPS.find((s) => s.step === currentStep);
  const goPrev = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const goNext = () => {
    if (currentStep < TOTAL_STEPS) {
      setCurrentStep(currentStep + 1);
    }
  };

  const isLastStep = currentStep === STEPS.length;

  if (showPreview) {
    return (
      <PreviewResume
        data={data}
        user={user}
        setUser={setUser}
        onBack={() => setShowPreview(false)}
      />
    );
  }
  return (
    <div className="workspace min-h-screen text-[#19192d] flex flex-col">
      <Header>
        <button aria-label="Preview" onClick={() => setShowPreview(true)}>
          <FiEye />
          Preview
        </button>
      </Header>

      <div className="flex-1 px-3 py-4 sm:px-6 sm:py-8">
        <div className="mx-auto w-full max-w-2xl">
          <div className="mb-4">
            <div className="flex items-center justify-between mb-1.5">
              <p className="text-[10px] text-black/40 font-medium">
                Resume builder · {currentStep} of {TOTAL_STEPS}
              </p>

              <p className="hidden text-[10px] text-black/40 sm:block">
                {Math.round(progressPct)}% complete
              </p>
            </div>

            <div className="w-full h-1 bg-black/8 rounded-full overflow-hidden">
              <div
                className="h-full bg-violet-600 rounded-full transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="mt-3">
              <h2 className="text-xl font-bold sm:text-2xl">
                {activeStep.title}
              </h2>
              <p className="mt-1 text-xs text-black/45 sm:text-sm">
                {activeStep.subtitle}
              </p>
            </div>
          </div>

          <div className="border-t border-black/8 mb-4" />
          <ResumeForm step={currentStep} data={data} setData={setData} />

          <div className="border-t border-black/8 mt-6 mb-4" />

          <div className="flex items-center justify-between">
            <button
              aria-label="Previous step"
              onClick={goPrev}
              disabled={currentStep === 1}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border transition-all
                ${
                  currentStep === 1
                    ? "border-black/8 text-black/25 cursor-not-allowed"
                    : "border-black/20 text-black/60 hover:border-black/40 hover:text-[#0A0A0A]"
                }`}
            >
              <FiArrowLeft size={15} />
              <span className="hidden sm:block">Previous</span>
            </button>

            <select
              className="max-w-[38%] rounded-lg border border-slate-300 p-2 text-sm"
              aria-label="Resume section"
              value={currentStep}
              onChange={(e) => setCurrentStep(Number(e.target.value))}
            >
              {STEPS.map((step) => (
                <option key={step.step} value={step.step}>
                  {step.title}
                </option>
              ))}
            </select>
            {isLastStep ? (
              <button
                aria-label="Preview"
                onClick={() => setShowPreview(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#000000]/90 backdrop-blur-2xl border border-white/10 text-white shadow-[0_8px_24px_rgba(0,0,0,0.25)] hover:border-white/20 transition-all"
              >
                <FiEye size={13} />
                <span className="hidden sm:block">Preview Resume</span>
              </button>
            ) : (
              <button
                aria-label="Next step"
                onClick={goNext}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#000000]/90 backdrop-blur-2xl border border-white/10 text-white shadow-[0_8px_24px_rgba(0,0,0,0.25)] hover:border-white/20 transition-all"
              >
                <span className="hidden sm:block">Next</span>
                <FiArrowRight size={15} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ResumeBuilder;
