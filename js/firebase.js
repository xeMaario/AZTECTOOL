import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";

import { getFirestore } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

import { getAuth } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyD6ozSQHg8A1DNHO4nV4Qfh8JxPLZ3oT1s",
  authDomain: "aztec-tool-outlet.firebaseapp.com",
  projectId: "aztec-tool-outlet",
  storageBucket: "aztec-tool-outlet.firebasestorage.app",
  messagingSenderId: "216467687333",
  appId: "1:216467687333:web:5b5bf007e729eeac1f0a4c"
};

const app = initializeApp(firebaseConfig);

const db = getFirestore(app);

const auth = getAuth(app);

export { app, db, auth };