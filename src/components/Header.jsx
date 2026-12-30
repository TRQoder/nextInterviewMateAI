import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { FiMenu, FiX, FiLogOut } from "react-icons/fi";
import { GiTwoCoins } from "react-icons/gi";
import { useSession } from "../../app/shell";
import api from "../utils/axios";
export function Brand({ href = "/dashboard" }) {
  return (
    <Link className="brand" href={href}>
      <span className="mark">
        {[12, 22, 15, 8].map((h) => (
          <i key={h} style={{ height: h }} />
        ))}
      </span>
      <span>
        InterviewMate <span className="accent">AI</span>
      </span>
    </Link>
  );
}
const links = [
  ["/dashboard", "Overview"],
  ["/interview", "Interview"],
  ["/scorer", "Resume scorer"],
  ["/resume", "Resume builder"],
  ["/roadmap", "Roadmap"],
];
export default function Header({ children }) {
  const path = usePathname();
  const { user, setUser } = useSession();
  const dialog = useRef(null);
  const [error, setError] = useState("");
  async function logout() {
    try {
      await api.get("/api/auth/logout");
      dialog.current.close();
      setUser(null);
    } catch {
      setError("Sign out failed. Please retry.");
    }
  }
  const nav = links.map(([href, title]) => (
    <Link
      key={href}
      href={href}
      aria-current={path === href ? "page" : undefined}
      onClick={() => dialog.current.close()}
    >
      {title}
    </Link>
  ));
  return (
    <>
      <header className="topbar">
        <div className="wrap">
          <Brand />
          <nav>{nav}</nav>
          <div className="actions">
            <Link
              href="/billing"
              className="balance"
              title="Get interview coins"
            >
              <GiTwoCoins />
              {user?.interviewCoin ?? 0}
              <span className="sr-only"> coins</span>
            </Link>
            <button
              className="menu"
              aria-label="Navigation and account"
              onClick={() => dialog.current.showModal()}
            >
              <FiMenu />
            </button>
          </div>
        </div>
      </header>
      {children && <div className="wrap tools">{children}</div>}
      <dialog
        className="drawer"
        ref={dialog}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <div>
          <div className="between">
            <strong>{user?.name || "Account"}</strong>
            <button
              aria-label="Close menu"
              onClick={() => dialog.current.close()}
            >
              <FiX />
            </button>
          </div>
          <nav>
            {nav}
            <Link href="/billing" onClick={() => dialog.current.close()}>
              Billing & coins
            </Link>
          </nav>
          <button onClick={logout}>
            <FiLogOut /> Sign out
          </button>
          {error && <p role="alert">{error}</p>}
        </div>
      </dialog>
    </>
  );
}
