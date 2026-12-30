import "../src/index.css";
import Shell from "./shell";
export const metadata = {
  title: "InterviewMate AI",
  description:
    "Practice mock interviews, review your resume and track your progress with InterviewMate AI.",
};
export default function Layout({ children }) {
  return (
    <html lang="en">
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
