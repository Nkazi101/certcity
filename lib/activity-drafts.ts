import { progressScope, readProgressItem, writeProgressItem } from "./progress-storage";

// Own rows in the existing learner_progress shift namespace. A cleared row is
// retained so another device cannot quietly upload an old unfinished attempt.
export const draftPrefix = "certcity.shift.v1.draft-";
export function fingerprint(value: unknown) {
  const text = JSON.stringify(value);
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return (hash >>> 0).toString(36);
}
export function draftKey(activity: string) {
  const key = /^[a-z0-9-]{1,58}$/.test(activity) ? activity :
    activity.toLowerCase().replace(/[^a-z0-9-]/g, "-").slice(0, 49) + "-" + fingerprint(activity);
  return draftPrefix + key;
}

export function readDraft<T>(activity: string, valid: (value: T) => boolean, context: string | null = ""): T | undefined {
  try {
    const saved = JSON.parse(readProgressItem(draftKey(activity)) ?? "null");
    if (saved?.version === 1 && (context === null || saved.context === context) && saved.value != null && valid(saved.value)) return saved.value;
  } catch { /* Malformed, unavailable or obsolete. */ }
}

export function saveDraft(activity: string, value: unknown, context = "") {
  try {
    const key = draftKey(activity);
    if (value == null && !readProgressItem(key)) return true;
    return writeProgressItem(key, JSON.stringify(value == null ? { version: 1, value: null } : { version: 1, context, value }));
  } catch { return false; }
}

export function clearDraft(activity: string) { return saveDraft(activity, null); }

// Move the previous browser-only checkpoint into the same owner's sync queue.
// Never fall back to an older local checkpoint after a cloud clear.
export function migrateLocalDraft(oldPrefix: string, activity: string, suffix: string, parse: (raw: string) => unknown) {
  try {
    const old = oldPrefix + progressScope() + suffix;
    const raw = window.localStorage.getItem(old);
    if (!raw || readProgressItem(draftKey(activity))) return;
    const value = parse(raw);
    if (value != null && saveDraft(activity, value)) window.localStorage.removeItem(old);
  } catch { /* Keep the original if the write failed. */ }
}
