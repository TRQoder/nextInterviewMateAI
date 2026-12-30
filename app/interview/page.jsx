"use client";
import { useSession } from "./../shell";
import Screen from "../../src/components/interview/Step1setup";
export default function Page() {
  return <Screen {...useSession()} />;
}
