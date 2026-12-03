
// ==========================================
// SONGS OF ZION PRINTING PRESS
// FIREBASE CONFIGURATION
// ==========================================

// Firebase App
import { initializeApp } from
"https://www.gstatic.com/firebasejs/12.4.0/firebase-app.js";

// Firebase Firestore
import {
    getFirestore,
    collection,
    addDoc,
    getDocs,
    getDoc,
    doc,
    query,
    where,
    orderBy,
    limit,
    updateDoc,
    deleteDoc,
    setDoc,
    serverTimestamp,
    onSnapshot
} from
"https://www.gstatic.com/firebasejs/12.4.0/firebase-firestore.js";

// Firebase Realtime Database
import {
    getDatabase,
    ref,
    increment,
    update,
    get
} from
"https://www.gstatic.com/firebasejs/12.4.0/firebase-database.js";

// Firebase Authentication
import {
    getAuth,
    signInAnonymously
} from
"https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js";


// ==========================================
// FIREBASE PROJECT CONFIGURATION
// ==========================================

const firebaseConfig = {
    apiKey: "AIzaSyCVQTbbpBSdKorhqgxteaeygMh6IofRlvQ",
    authDomain: "songs-of-zion-printing-press.firebaseapp.com",
    databaseURL: "https://songs-of-zion-printing-press-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "songs-of-zion-printing-press",
    storageBucket: "songs-of-zion-printing-press.firebasestorage.app",
    messagingSenderId: "933419610560",
    appId: "1:933419610560:web:228db42c1607ec0c3d1825",
    measurementId: "G-TBCEGKX8EF"
};


// ==========================================
// INITIALIZE FIREBASE
// ==========================================

const app = initializeApp(firebaseConfig);


// ==========================================
// INITIALIZE FIRESTORE DATABASE
// ==========================================

import {
    initializeFirestore,
    persistentLocalCache
} from "https://www.gstatic.com/firebasejs/12.4.0/firebase-firestore.js";

const db = initializeFirestore(app, {
    experimentalForceLongPolling: true
});


// ==========================================
// INITIALIZE REALTIME DATABASE
// ==========================================

const realtimeDb = getDatabase(app);


// ==========================================
// INITIALIZE AUTHENTICATION
// ==========================================

const auth = getAuth(app);


// ==========================================
// EXPORT FIREBASE SERVICES
// ==========================================

export {
    app,

    // FIRESTORE
    db,
    collection,
    addDoc,
    getDocs,
    getDoc,
    doc,
    query,
    where,
    orderBy,
    limit,
    updateDoc,
    deleteDoc,
    setDoc,
    serverTimestamp,
    onSnapshot,

    // REALTIME DATABASE
    realtimeDb,
    ref,
    increment,
    update,
    get,

    // AUTHENTICATION
    auth,
    signInAnonymously
};
