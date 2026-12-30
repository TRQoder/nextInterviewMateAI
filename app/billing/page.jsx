"use client";
import { useSession } from "./../shell";
import Screen from "../../src/screens/Billing";
export default function Page() {
  return <Screen {...useSession()} />;
}
