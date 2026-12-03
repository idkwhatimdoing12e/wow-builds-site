"use client";

import { useSyncExternalStore } from "react";

// The reader's class, picked on Honor & Ranks or the Tier 0.5 questline,
// remembered between visits (one choice for both pages).
const CLASS_STORE = "dj.pvpClass";
const CLASS_EVENT = "dj-pvp-class";
let classMemory = "";

function readClass(): string {
  try {
    return window.localStorage.getItem(CLASS_STORE) ?? classMemory;
  } catch {
    return classMemory;
  }
}

export function useStoredClass(): [string, (token: string) => void] {
  const value = useSyncExternalStore(
    (cb) => {
      window.addEventListener(CLASS_EVENT, cb);
      return () => window.removeEventListener(CLASS_EVENT, cb);
    },
    readClass,
    () => "",
  );
  const set = (token: string) => {
    classMemory = token;
    try {
      window.localStorage.setItem(CLASS_STORE, token);
    } catch {
      // the choice lasts this visit
    }
    window.dispatchEvent(new Event(CLASS_EVENT));
  };
  return [value, set];
}
