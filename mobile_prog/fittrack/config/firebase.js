import { initializeApp, getApp, getApps } from "firebase/app";

import {
  initializeAuth,
  getAuth,
  getReactNativePersistence,
} from "firebase/auth";

import { getFirestore } from "firebase/firestore";

import AsyncStorage from "@react-native-async-storage/async-storage";

const firebaseConfig = {
  apiKey: "KENDI_API_KEY_DEGERINIZ",
  authDomain: "KENDI_KEY_DEGERINIZ",
  projectId: "KENDI_KEY_DEGERINIZ",
  storageBucket: "KENDI_KEY_DEGERINIZ",
  messagingSenderId: "KENDIKEY_DEGERINIZ",
  appId: "KENDI_KEY_DEGERINIZ",
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

let auth;

try {
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
  });
} catch (error) {
  if (error.code === "auth/already-initialized") {
    auth = getAuth(app);
  } else {
    throw error;
  }
}

const db = getFirestore(app);

export { auth, db };
