// Shown once, after a learner picks their first exam. Stored per device; returning learners skip it.
const setupKey = "certcity.first-run.v1";

export function firstRunDone() {
  try {
    return window.localStorage.getItem(setupKey) === "done";
  } catch {
    return false;
  }
}

export function markFirstRunDone() {
  try {
    window.localStorage.setItem(setupKey, "done");
  } catch {
    // Without storage the sheet may show again next visit. Nothing else depends on it.
  }
}
