import { initializeApp, getApps } from "firebase-admin/app";
export const app =
  getApps()[0] || initializeApp({ projectId: "interviewmateai-e2d0b" });
