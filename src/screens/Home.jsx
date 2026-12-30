import { useState, useRef } from "react";
import { Brand } from "../components/Header";
import {
  FiArrowRight,
  FiMic,
  FiPause,
  FiPlay,
  FiFileText,
  FiMap,
} from "react-icons/fi";
import { FcGoogle } from "react-icons/fc";
import { signInWithPopup } from "firebase/auth";
import { auth, provider } from "../utils/firebase";
import api from "../utils/axios";
const demo = [
  "Tell me about a project you’re proud of.",
  "What was the hardest decision you made?",
  "How did you measure its impact?",
];
export default function Home({ setUser }) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [index, setIndex] = useState(0),
    [playing, setPlaying] = useState(false);
  const video = useRef(null);
  async function login() {
    if (busy) return;
    setError("");
    setBusy(true);
    try {
      if (!auth)
        throw new Error(
          "Google sign-in is not configured. Check the Firebase web key.",
        );
      const result = await signInWithPopup(auth, provider);
      const { data } = await api.post("/api/auth/login", {
        token: await result.user.getIdToken(),
      });
      setUser(data.user);
    } catch (e) {
      if (e.code !== "auth/popup-closed-by-user")
        setError(e.response?.data?.message || e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="landing">
      <header className="wrap between">
        <Brand href="/" />
        <button disabled={busy} onClick={login} className="quiet">
          Sign in <FiArrowRight />
        </button>
      </header>
      <main className="wrap">
        <section className="hero">
          <div>
            <h1>
              Practice today.
              <br />
              <em>
                Speak with <br className="wide-break" /> confidence.
              </em>
            </h1>
            <p>
              Rehearse real interview questions for your role. Answer by voice
              or text and get feedback on what to improve.
            </p>
            <button className="primary google" disabled={busy} onClick={login}>
              <span>
                <FcGoogle />
              </span>
              {busy ? "Signing in…" : "Continue with Google"}
            </button>
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
          </div>
          <div className="sample">
            <div className="film">
              <video
                ref={video}
                src="/female-ai.mp4"
                preload="metadata"
                muted
                playsInline
                loop
              />
              <span>Sample interview</span>
              <button
                aria-label={playing ? "Pause preview" : "Play muted preview"}
                onClick={async () => {
                  if (playing) video.current.pause();
                  else
                    try {
                      await video.current.play();
                    } catch {
                      return;
                    }
                  setPlaying(!playing);
                }}
              >
                {playing ? <FiPause /> : <FiPlay />}
              </button>
            </div>
            <div className="sampleFoot">
              <div>
                <small>
                  Question {index + 1} of {demo.length}
                </small>
                <p>{demo[index]}</p>
              </div>
              <button
                aria-label="Next sample question"
                onClick={() => setIndex((index + 1) % demo.length)}
              >
                <FiArrowRight />
              </button>
            </div>
          </div>
        </section>
        <section className="highlights">
          {[
            [FiMic, "Mock interviews", "Choose a technical or HR round."],
            [FiFileText, "Resume review", "See your score and missing skills."],
            [
              FiMap,
              "Learning roadmap",
              "Plan what to study for your next role.",
            ],
          ].map(([Icon, title, copy]) => (
            <div key={title}>
              <Icon />
              <div>
                <h2>{title}</h2>
                <p>{copy}</p>
              </div>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
