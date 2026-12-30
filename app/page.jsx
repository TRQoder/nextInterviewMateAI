"use client";
import { useSession } from "./shell";
import Screen from "../src/screens/Home";
export default function Page() {
  return <Screen {...useSession()} />;
}
