import { useState, useEffect } from "react";
import Link from "next/link";
import Header from "../components/Header";
import {
  FiArrowRight,
  FiArrowUpRight,
  FiFileText,
  FiCheckCircle,
  FiMic,
  FiMap,
  FiEdit3,
  FiBarChart2,
} from "react-icons/fi";
import { getAllInterviews } from "../apis/interview.api";
export default function Dashboard({ user }) {
  const [data, setData] = useState(),
    [limit, setLimit] = useState(5),
    [type, setType] = useState("technical");
  useEffect(() => {
    let active = true;
    getAllInterviews().then((result) => {
      if (active) setData(result);
    });
    return () => {
      active = false;
    };
  }, []);
  const { stats = {}, interviews = [] } = data || {};
  const latest = interviews.find((item) => item.status === "in-progress");
  return (
    <div className="workspace">
      <Header />
      <main className="wrap">
        <div className="between welcome">
          <h1>Welcome, {user?.name?.split(" ")[0] || "there"}</h1>
          <Link className="primary" href="/interview">
            <FiMic />
            New interview
          </Link>
        </div>
        {data === null ? (
          <p role="alert">
            Stats unavailable.{" "}
            <button className="underline" onClick={() => location.reload()}>
              Retry
            </button>
          </p>
        ) : !data ? (
          <p role="status">Loading your practice history…</p>
        ) : (
          <>
            <section className="metrics">
              {[
                [FiMic, "Interviews", stats.totalInterviews],
                [FiFileText, "Questions", stats.totalQuestions],
                [FiCheckCircle, "Completed", stats.completed],
                [
                  FiBarChart2,
                  "Average score",
                  stats.completed ? Math.round(stats.averageScore) + "%" : "—",
                ],
              ].map(([Icon, label, value]) => (
                <div key={label}>
                  <Icon />
                  <span>{label}</span>
                  <strong>{value ?? 0}</strong>
                </div>
              ))}
            </section>
            <div className="desk">
              <div>
                <section className="banner">
                  <div>
                    <h2>
                      {latest
                        ? "Continue your " + latest.role + " interview"
                        : "Ready for a practice round?"}
                    </h2>
                    <p>
                      {latest
                        ? "Pick up where you left off."
                        : "Choose a role and take a technical or HR interview."}
                    </p>
                    <Link
                      href={latest ? "/interview/" + latest._id : "/interview"}
                    >
                      {latest ? "Resume interview" : "Start practicing"}{" "}
                      <FiArrowRight />
                    </Link>
                  </div>
                  <video
                    src="/female-ai.mp4"
                    preload="metadata"
                    muted
                    playsInline
                    aria-hidden="true"
                  />
                </section>
                <section className="pane">
                  <h2>Interview history</h2>
                  {!interviews.length && (
                    <p>
                      Your sessions and reports will appear here after your
                      first interview.
                    </p>
                  )}
                  {interviews.slice(0, limit).map((item) => {
                    const done = item.status === "completed";
                    return (
                      <Link
                        key={item._id}
                        className="history"
                        href={
                          "/interview/" + item._id + (done ? "/report" : "")
                        }
                      >
                        <div>
                          <strong>{item.role}</strong>
                          <small>
                            {item.type === "hr" ? "HR" : "Technical"}
                            {item.createdAt
                              ? " · " +
                                new Date(item.createdAt).toLocaleDateString(
                                  "en-IN",
                                  {
                                    day: "numeric",
                                    month: "short",
                                    year: "numeric",
                                  },
                                )
                              : ""}
                          </small>
                        </div>
                        <span>
                          {done
                            ? item.overallScore + "% · View report"
                            : "Resume"}{" "}
                          <FiArrowUpRight />
                        </span>
                      </Link>
                    );
                  })}
                  {limit < interviews.length && (
                    <button
                      className="quiet"
                      onClick={() => setLimit((n) => n + 5)}
                    >
                      Show more
                    </button>
                  )}
                </section>
              </div>
              <aside>
                <section className="pane">
                  <h2>Preparation tools</h2>
                  {[
                    [FiFileText, "Score resume", "/scorer"],
                    [FiEdit3, "Build resume", "/resume"],
                    [FiMap, "Create roadmap", "/roadmap"],
                  ].map(([Icon, title, href]) => (
                    <Link className="tool" key={href} href={href}>
                      <Icon />
                      {title}
                      <FiArrowUpRight />
                    </Link>
                  ))}
                </section>
                <section className="pane">
                  <h2>Skill breakdown</h2>
                  <div className="choice">
                    {["technical", "hr"].map((key) => (
                      <button
                        key={key}
                        aria-pressed={key === type}
                        onClick={() => setType(key)}
                      >
                        {key === "hr" ? "HR" : "Technical"} (
                        {data[key + "Count"] || 0})
                      </button>
                    ))}
                  </div>
                  {data[type + "Count"] ? (
                    data[type + "Data"]?.map(({ skill, score }) => (
                      <div className="skill" key={skill}>
                        <div className="between">
                          {skill}
                          <strong>{score}%</strong>
                        </div>
                        <progress max="100" value={score} />
                      </div>
                    ))
                  ) : (
                    <p>
                      Complete a{" "}
                      {type === "hr" ? "human resources" : "technical"}{" "}
                      interview to see your scores.
                    </p>
                  )}
                </section>
              </aside>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
