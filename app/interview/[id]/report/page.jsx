"use client";
import { useSession } from "./../../../shell";
import Screen from "../../../../src/screens/InterviewPage";
export default function Page() {
  return <Screen showReport {...useSession()} />;
}
