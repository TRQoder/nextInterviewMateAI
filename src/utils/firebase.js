// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_APIKEY,
  authDomain: "interviewmateai-e2d0b.firebaseapp.com",
  projectId: "interviewmateai-e2d0b",
  storageBucket: "interviewmateai-e2d0b.firebasestorage.app",
  messagingSenderId: "255410168977",
  appId: "1:255410168977:web:822c44ac93499ef56d0b30",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

const auth = firebaseConfig.apiKey ? getAuth(app) : null;

const provider = new GoogleAuthProvider();

export { auth, provider };
