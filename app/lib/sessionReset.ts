"use client";

// Everything a group leaves in the browser starts with one of these prefixes:
// the codes typed on the start page, the session data, the labels and
// features, the trained program and the saved answers.
const APP_STORAGE_PREFIXES = ["mobots:", "feature-selection:", "modelling:"];

function appStorageKeys(storage: Storage) {
  return Array.from({ length: storage.length }, (_, index) => storage.key(index)).filter(
    (key): key is string => key !== null && APP_STORAGE_PREFIXES.some((prefix) => key.startsWith(prefix)),
  );
}

// Called when a group starts and by the "Nouvelle session" button. Without
// it, the next group on the same computer would find the previous codes
// filled in and, in the same tab, a program that is already trained.
export function clearSessionData() {
  if (typeof window === "undefined") {
    return;
  }

  [window.localStorage, window.sessionStorage].forEach((storage) => {
    appStorageKeys(storage).forEach((key) => storage.removeItem(key));
  });
  // The stores listen to "storage" events, so open pages re-read what is left.
  window.dispatchEvent(new Event("storage"));
}

// For the check page: what this browser still holds from an earlier session.
export function storedSessionKeys() {
  if (typeof window === "undefined") {
    return [];
  }

  return [...appStorageKeys(window.localStorage), ...appStorageKeys(window.sessionStorage)];
}
