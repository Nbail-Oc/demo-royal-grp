"use client";
import { useSyncExternalStore } from "react";
import { getItem } from "../../data/residences";

const local: Record<string, string> = {};
const eventName = "royal-estate-library";
function subscribe(notify: () => void) {
  window.addEventListener("storage", notify);
  window.addEventListener(eventName, notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener(eventName, notify);
  };
}
function read(key: string) {
  try {
    return localStorage.getItem(key) ?? local[key] ?? "[]";
  } catch {
    return local[key] ?? "[]";
  }
}
export function validIds(values: unknown, limit = Infinity): string[] {
  return Array.isArray(values)
    ? Array.from(
        new Set(
          values.filter(
            (v): v is string => typeof v === "string" && !!getItem(v),
          ),
        ),
      ).slice(0, limit)
    : [];
}
export function useCollection(name: "saved" | "compare") {
  const key = "royal-estate." + name + ".v1";
  const serialized = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => "[]",
  );
  let ids: string[] = [];
  const limit = name === "compare" ? 5 : Infinity;
  try {
    ids = validIds(JSON.parse(serialized), limit);
  } catch {
    /* Ignore damaged browser data. */
  }
  function write(next: string[]) {
    const value = JSON.stringify(validIds(next, limit));
    local[key] = value;
    try {
      localStorage.setItem(key, value);
    } catch {
      /* The current tab retains the collection. */
    }
    window.dispatchEvent(new Event(eventName));
  }
  return { ids, write };
}
