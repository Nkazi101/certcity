"use client";

import { CloudAlert, UserRound, X } from "lucide-react";
import { createContext, Fragment, useContext, useEffect, useId, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import type { AuthError, User } from "@supabase/supabase-js";
import Link from "next/link";
import { diagnosticsEnabled, recordClientHealth, setDiagnosticsEnabled } from "../lib/client-health";
import { guestSaves, setProgressUser, subscribeToProgress } from "../lib/progress-storage";
import { downloadProgressBackup } from "../lib/progress-recovery";
import { getSupabase, supabaseConfigured } from "../lib/supabase/client";
import { markHydrated, useRestoreGate } from "./restore-gate";
import { queueGuestProgress, resolveProgressConflict, syncProgress } from "../lib/supabase/progress";
import type { ProgressConflict } from "../lib/supabase/progress";

type SyncState = "loading" | "syncing" | "synced" | "offline";
const AccountContext = createContext({
  user: null as User | null,
  ready: !supabaseConfigured,
  syncState: "loading" as SyncState,
  conflicts: [] as ProgressConflict[],
  sync: () => {},
});

export function useAccount() {
  return useContext(AccountContext);
}

export function AccountProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(!supabaseConfigured);
  const [syncState, setSyncState] = useState<SyncState>("loading");
  const [conflicts, setConflicts] = useState<ProgressConflict[]>([]);
  // Pages remount when the signed-in learner changes, so one learner's state never leaks into another's. The first
  // resolution isn't a change: the page has only rendered the not-yet-known state, and remounting it would rebuild
  // every component (and the 3D scene) on each signed-in reload.
  const [firstScope, setFirstScope] = useState<string | null>(null);
  const schedule = useRef<() => void>(() => {});
  const userId = user?.id ?? null;
  const scope = userId ?? "guest";

  useEffect(markHydrated, []);

  useEffect(() => {
    const client = getSupabase();
    if (!client) return;
    let currentId: string | null = null;
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, session) => {
      const next = session?.user ?? null;
      const nextId = next?.id ?? null;
      if (nextId !== currentId) {
        currentId = nextId;
        setProgressUser(nextId);
        setSyncState("loading");
        setConflicts([]);
      }
      setUser(next);
      setFirstScope((first) => first ?? (nextId ?? "guest"));
      setAuthReady(true);
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    let timer: number | undefined;
    let working = false;
    let pending = false;
    let delay = 3000;
    let offlineSince: number | null = null;

    function queue(wait = 350) {
      if (controller.signal.aborted) return;
      if (working) {
        pending = true;
        return;
      }
      window.clearTimeout(timer);
      timer = window.setTimeout(run, wait);
    }

    async function run() {
      if (!userId || controller.signal.aborted) return;
      working = true;
      let nextDelay: number | null = null;
      try {
        const result = await syncProgress(userId, controller.signal);
        if (controller.signal.aborted) return;
        setConflicts(result.conflicts);
        setSyncState(pending || result.retry ? "syncing" : "synced");
        if (offlineSince !== null) {
          const outageDuration = Date.now() - offlineSince;
          void recordClientHealth(userId, "sync-unavailable", "account", outageDuration);
          void recordClientHealth(userId, "sync-recovered", "account", outageDuration);
          offlineSince = null;
        }
        delay = 3000;
        if (result.retry) nextDelay = 350;
      } catch {
        if (controller.signal.aborted) return;
        setSyncState("offline");
        offlineSince ??= Date.now();
        nextDelay = delay;
        delay = Math.min(delay * 2, 60000);
      } finally {
        working = false;
        const wait = pending ? 350 : nextDelay;
        pending = false;
        if (wait !== null) queue(wait);
      }
    }

    const refresh = () => queue();
    const onVisibility = () => {
      if (document.visibilityState === "visible") refresh();
      else if (!working) { window.clearTimeout(timer); void run(); }
    };
    const unsubscribe = subscribeToProgress((_key, local) => {
      if (!local) return;
      setSyncState(state => state === "synced" ? "syncing" : state);
      refresh();
    });
    schedule.current = refresh;
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("online", refresh);
    window.addEventListener("focus", refresh);
    queue(0);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
      schedule.current = () => {};
      unsubscribe();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("online", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [userId]);

  const ready = authReady && (!user || syncState !== "loading");
  useRestoreGate("progress", ready);
  return <AccountContext.Provider value={{ user, ready, syncState, conflicts, sync: () => schedule.current() }}>
    <Fragment key={!authReady || scope === firstScope ? "initial" : scope}>{children}</Fragment>
  </AccountContext.Provider>;
}

function conflictLabel(key: string) {
  if (key === "simza.city-dispatch.v1") return "City Dispatch order lookup";
  if (key === "simza.ccar-f.task-2.2.v1") return "City Dispatch certification progress";
  if (key === "certcity.city.active-assignment.v1") return "Active certification pathway";
  const parts = key.split(".");
  if (key.startsWith("certcity.practice.")) return `${parts[2]} exam practice`;
  return parts.at(-1)?.replace(/-/g, " ") ?? key;
}

// Supabase Auth refuses a second email to the same address within 60 seconds by default.
const RESEND_COOLDOWN_SECONDS = 60;
// Codes last an hour (auth.email.otp_expiry); past that a failed check is an expired code, not a typo.
const CODE_LIFETIME_MS = 60 * 60 * 1000;
// The project may be set to 6–10 digit codes, so accept any length in that range.
const CODE_MIN = 6;
const CODE_MAX = 10;

type AuthMode = "signin" | "signup";

function codeDigits(text: string) {
  return text.replace(/\D/g, "").slice(0, CODE_MAX);
}

function rateLimited(error: AuthError) {
  return error.status === 429 || error.code === "over_email_send_rate_limit" || error.code === "over_request_rate_limit";
}

export function AccountButton({ city = false }: { city?: boolean }) {
  const { user, ready, syncState, conflicts, sync } = useAccount();
  const dialog = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  const inputId = useId();
  const codeInputId = useId();
  const [email, setEmail] = useState("");
  const [mode, setMode] = useState<AuthMode>("signin");
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState("");
  const [sentAt, setSentAt] = useState(0);
  const [cooldown, setCooldown] = useState(0);
  const [noAccount, setNoAccount] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [canImport, setCanImport] = useState(false);
  const [diagnostics, setDiagnostics] = useState(false);
  const hasIssue = !!user && (syncState === "offline" || conflicts.length > 0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((left) => Math.max(0, left - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  useEffect(() => {
    if (!user) return;
    setCodeSent(false);
    setCode("");
    setNoAccount(false);
  }, [user]);

  if (!supabaseConfigured) return null;

  function openAccount() {
    setError("");
    setNotice("");
    setCanImport(guestSaves().length > 0);
    setDiagnostics(user ? diagnosticsEnabled(user.id) : false);
    if (user) sync();
    dialog.current?.showModal();
  }

  function chooseMode(next: AuthMode) {
    setMode(next);
    setError("");
    setNoAccount(false);
  }

  async function sendCode() {
    const client = getSupabase();
    if (!client || busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    setNoAccount(false);
    try {
      const { error } = await client.auth.signInWithOtp({
        email: email.trim(),
        // Sign-in only reaches existing accounts; sign-up may create one. Neither sends a link: the email carries a code.
        options: { shouldCreateUser: mode === "signup" },
      });
      if (!error) {
        const resend = codeSent;
        setCodeSent(true);
        setCode("");
        setSentAt(Date.now());
        setCooldown(RESEND_COOLDOWN_SECONDS);
        if (resend) setNotice("New code sent. Use the newest email: it replaces the old code.");
      } else if (rateLimited(error)) {
        setError("Too many codes asked for at once. Wait a minute or two, then send another.");
        setCooldown(RESEND_COOLDOWN_SECONDS);
      } else if (mode === "signin" && (error.code === "otp_disabled" || error.code === "user_not_found" || /signups? not allowed/i.test(error.message))) {
        setError("No CertCity account uses that email yet.");
        setNoAccount(true);
      } else if (error.code === "signup_disabled") {
        setError("New accounts are paused right now. Try again later.");
      } else if (error.code === "email_address_invalid" || error.code === "validation_failed") {
        setError("That email address doesn’t look right. Check it and try again.");
      } else {
        setError(error.message);
      }
    } catch {
      setError("Could not reach the sign-in service. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode() {
    const client = getSupabase();
    if (!client || busy) return;
    if (code.length < CODE_MIN) {
      setError(`Enter all the digits from your email (at least ${CODE_MIN}).`);
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const { error } = await client.auth.verifyOtp({ email: email.trim(), token: code, type: "email" });
      if (!error) return;
      if (rateLimited(error)) setError("Too many tries. Wait a few minutes before entering the code again.");
      else if (error.code === "otp_expired" && Date.now() - sentAt > CODE_LIFETIME_MS) setError("That code has expired. Send a new one and use it within the hour.");
      else if (error.code === "otp_expired") setError("That code doesn’t match. Check the digits in your newest CertCity email.");
      else setError(error.message);
    } catch {
      setError("Could not reach the sign-in service. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  function submitAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void (codeSent ? verifyCode() : sendCode());
  }

  async function signOut() {
    const client = getSupabase();
    if (!client || busy) return;
    setBusy(true);
    setError("");
    try {
      const { error } = await client.auth.signOut({ scope: "local" });
      if (error) setError(error.message);
    } catch {
      setError("Could not sign out. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const label = user ? "Account" : "Sign in";
  const Icon = hasIssue ? CloudAlert : UserRound;
  function chooseCopy(conflict: ProgressConflict, keepDevice: boolean) {
    if (!user || !resolveProgressConflict(user.id, conflict, keepDevice)) {
      setError("This browser could not preserve both versions. Download a backup before trying again.");
      return;
    }
    setNotice("Both versions are saved under Study help and recovery.");
    setError("");
    sync();
  }

  return <>
    <button className={city ? "nav-button account-nav" : "button button-outline account-nav"} type="button"
      aria-label={hasIssue ? "Account, sync needs attention" : label} aria-haspopup="dialog" data-restore="progress"
      disabled={!ready && !user} onClick={openAccount}>
      <Icon size={17} aria-hidden="true" /><span>{label}</span>
    </button>
    <dialog ref={dialog} className="game-dialog account-dialog" aria-labelledby={headingId}>
      <header className="dialog-header">
        <h2 id={headingId}>{user ? "Your account" : mode === "signup" ? "Join CertCity" : "Sign in to CertCity"}</h2>
        <button className="icon-button" type="button" aria-label="Close account" onClick={() => dialog.current?.close()}><X size={18} aria-hidden="true" /></button>
      </header>
      {user ? <div className="dialog-body account-body">
        <p className="account-email">{user.email}</p>
        <p role="status">{syncState === "offline" ? "Sync is unavailable. Changes on this device will retry automatically."
          : syncState === "loading" ? "Loading your saved progress…"
          : syncState === "syncing" ? "Syncing answers and progress…"
          : conflicts.length ? "Some saves need your attention. CertCity keeps recovery copies when you choose a version." : "Your progress and unfinished answers are available across devices."}</p>
        {conflicts.map((conflict) => <div className="account-conflict" key={conflict.key}>
          <strong>{conflictLabel(conflict.key)}</strong>
          <div className="account-actions">
            {conflict.localOnly ? <p>This save exceeds the cloud size limit. Your work is available on this device.</p> : <>
              <button className="button button-outline" type="button" onClick={() => chooseCopy(conflict, true)}>Use this device’s version</button>
              <button className="button button-outline" type="button" onClick={() => chooseCopy(conflict, false)}>Use the cloud version</button>
            </>}
            <button className="button button-outline" type="button" onClick={() => downloadProgressBackup(conflict.cloudValue ? [{ key: conflict.key, value: conflict.cloudValue }] : [])}>Download backup</button>
          </div>
        </div>)}
        <div className="account-actions">
          {syncState === "offline" && <button className="button button-outline" type="button" onClick={sync}>Retry sync</button>}
          {canImport && syncState === "synced" && <button className="button button-outline" type="button" onClick={() => {
            const count = queueGuestProgress(user.id);
            setNotice(count ? "Syncing guest progress from this browser." : "This account already has saves for the available guest progress.");
            setCanImport(false);
            sync();
          }}>Copy guest progress</button>}
          <button className="button button-outline" type="button" disabled={busy} onClick={() => void signOut()}>Sign out</button>
        </div>
        <label className="account-diagnostics">
          <input type="checkbox" checked={diagnostics} onChange={(event) => {
            const enabled = event.currentTarget.checked;
            if (setDiagnosticsEnabled(user.id, enabled)) setDiagnostics(enabled);
            else setError("This browser could not save your diagnostic preference.");
          }} /> Share basic reliability diagnostics from this browser
        </label>
        <p>Diagnostics include scene load times and sync interruptions. Your answers and mission records stay out of these reports.</p>
        <Link href="/help#study-email" onClick={() => dialog.current?.close()}>Study email reminders</Link>
        <Link href="/help" onClick={() => dialog.current?.close()}>Study help and recovery</Link>
        {notice && <p role="status">{notice}</p>}
        {error && <p className="account-error" role="alert">{error}</p>}
      </div> : <form className="dialog-body account-body" onSubmit={submitAuth} noValidate={codeSent}>
        {codeSent ? <>
          <p role="status">We sent a code to <strong>{email.trim()}</strong>. Type it here to {mode === "signup" ? "finish joining" : "sign in"}.</p>
          <label htmlFor={codeInputId}>Code from your email</label>
          <input id={codeInputId} className="account-code" value={code} autoFocus type="text" inputMode="numeric"
            autoComplete="one-time-code" pattern={`[0-9]{${CODE_MIN},${CODE_MAX}}`} spellCheck={false}
            aria-invalid={!!error} aria-describedby={error ? `${codeInputId}-error` : undefined}
            onChange={(event) => { setCode(codeDigits(event.target.value)); setError(""); }}
            onPaste={(event) => {
              event.preventDefault();
              setCode(codeDigits(event.clipboardData.getData("text")));
              setError("");
            }} />
          <div className="account-actions">
            <button className="button button-primary" type="submit" disabled={busy || code.length < CODE_MIN}>
              {busy ? "Checking…" : "Verify code"}
            </button>
            <button className="button button-outline" type="button" disabled={busy || cooldown > 0} onClick={() => void sendCode()}>
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Send a new code"}
            </button>
          </div>
          <p className="account-switch">Wrong address? <button className="link-button" type="button" onClick={() => {
            setCodeSent(false);
            setCode("");
            setCooldown(0);
            setError("");
            setNotice("");
          }}>Change email</button></p>
        </> : <>
          <div className="account-modes" role="group" aria-label="Account">
            <button type="button" aria-pressed={mode === "signin"} onClick={() => chooseMode("signin")}>Sign in</button>
            <button type="button" aria-pressed={mode === "signup"} onClick={() => chooseMode("signup")}>Create account</button>
          </div>
          <p>{mode === "signup" ? "Save your missions and practice across devices." : "Welcome back. Pick up your missions where you left them."} We’ll email you a short code. No password, no link to click.</p>
          <label htmlFor={inputId}>Email address</label>
          <input id={inputId} value={email} onChange={(event) => { setEmail(event.target.value); setNoAccount(false); }} type="email" required autoComplete="email" />
          <div className="account-actions">
            <button className="button button-primary" type="submit" disabled={busy || cooldown > 0}>
              {busy ? "Sending…" : cooldown > 0 ? `Try again in ${cooldown}s` : "Email me a code"}
            </button>
            {noAccount && <button className="button button-outline" type="button" onClick={() => chooseMode("signup")}>Create an account instead</button>}
          </div>
        </>}
        {notice && <p role="status">{notice}</p>}
        {error && <p className="account-error" id={codeSent ? `${codeInputId}-error` : undefined} role="alert">{error}</p>}
      </form>}
    </dialog>
  </>;
}
