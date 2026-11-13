import { useCallback, useState } from "react";
import { DEFAULT_POLICY, type ModPolicy } from "./types";

export const POLICY_STORAGE_KEY = "modsquad.policy";

type Readable = { getItem(key: string): string | null };
type Writable = { setItem(key: string, value: string): void };

export function readStoredJson<T>(storage: Readable, key: string, initial: T): T {
  try {
    const raw = storage.getItem(key);
    if (!raw) return initial;
    return JSON.parse(raw) as T;
  } catch {
    return initial;
  }
}

export function writeStoredJson<T>(storage: Writable, key: string, value: T): void {
  storage.setItem(key, JSON.stringify(value));
}

export function loadPolicy(
  storage: Readable,
  initial: ModPolicy = DEFAULT_POLICY,
): ModPolicy {
  const stored = readStoredJson<Partial<ModPolicy>>(storage, POLICY_STORAGE_KEY, {});
  return { ...initial, ...stored };
}

export function savePolicy(storage: Writable, policy: ModPolicy): void {
  writeStoredJson(storage, POLICY_STORAGE_KEY, policy);
}

export function useLocalState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      return readStoredJson(localStorage, key, initial);
    } catch {
      return initial;
    }
  });
  const update = useCallback(
    (next: T) => {
      setValue(next);
      try {
        writeStoredJson(localStorage, key, next);
      } catch {
        // storage unavailable — session-only
      }
    },
    [key],
  );
  return [value, update] as const;
}
