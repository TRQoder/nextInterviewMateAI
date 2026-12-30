"use client";
import { useSession } from "./../shell";
import Screen from "../../src/screens/ResumeBuilder";
export default function Page() {
  return <Screen {...useSession()} />;
}
