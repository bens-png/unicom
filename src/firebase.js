import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCv5wgen2NiQ5MOBp6IhTNoCyGlZ6GtmHw",
  authDomain: "info2222-com-system.firebaseapp.com",
  projectId: "info2222-com-system",
  storageBucket: "info2222-com-system.firebasestorage.app",
  messagingSenderId: "512663894107",
  appId: "1:512663894107:web:45fd73ff3237348122a77e",
  measurementId: "G-83141CSGBL"
};

const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
export const auth = getAuth(app);
export const db = getFirestore(app);