"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Provider } from "react-redux";
import { store } from "../src/redux/store";
import { getCurrentUser } from "../src/apis/user.api";
import { getResume } from "../src/apis/resume.api";
import { setResume } from "../src/redux/resumeSlice";
const Session = createContext(null);
export const useSession = () => useContext(Session);
export default function Shell({ children }) {
  const [user, setUser] = useState(undefined);
  const path = usePathname(),
    router = useRouter();
  const [issue, setIssue] = useState("");
  useEffect(() => {
    let active = true;
    const expired = () =>
      setIssue("Session expired. Sign in again to continue.");
    window.addEventListener("interview-session-expired", expired);
    getCurrentUser()
      .then((data) => {
        if (active) setUser(data?.user || null);
      })
      .catch(() => {
        if (active)
          setIssue(
            "Unable to reach your account. Check your network and database connection.",
          );
      });
    return () => {
      active = false;
      window.removeEventListener("interview-session-expired", expired);
    };
  }, []);
  useEffect(() => {
    let active = true;
    if (user)
      getResume()
        .then((r) => {
          if (active) store.dispatch(setResume(r?.data));
        })
        .catch(() => {});
    else store.dispatch(setResume(null));
    return () => {
      active = false;
    };
  }, [user?.userId, user?._id]);
  const redirect =
    user === undefined
      ? null
      : user && path === "/"
        ? "/dashboard"
        : !user && path !== "/"
          ? "/"
          : null;
  useEffect(() => {
    if (redirect) router.replace(redirect);
  }, [redirect, router]);
  if (issue)
    return (
      <main className="min-h-screen grid place-content-center text-zinc-900 text-center p-6">
        <p role="alert">{issue}</p>
        <button className="mt-4 underline" onClick={() => location.reload()}>
          Reload
        </button>
      </main>
    );
  if (user === undefined || redirect)
    return <div className="h-1 bg-black animate-pulse" />;
  return (
    <Provider store={store}>
      <Session.Provider value={{ user, setUser }}>{children}</Session.Provider>
    </Provider>
  );
}
