"use client";

import { CheckCircle2, Trophy } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { progressStored, subscribeToProgress } from "../lib/progress-storage";
import { soundscape } from "./soundscape";

/** Acknowledge actual local writes only. Account sync has its own status in the account menu. */
export function CityFeedback({ view, title, completed }: { view: string; title?: string; completed: boolean }) {
  const [message, setMessage] = useState("");
  const [reward, setReward] = useState("");
  const prior = useRef({ view, title, completed });
  const lastWrite = useRef(0);
  useEffect(() => {
    const last = prior.current;
    prior.current = { view, title, completed };
    if (!title || view === "city" || last.title !== title || last.view !== view || last.completed || !completed ||
        Date.now() - lastWrite.current > 5000) return;
    setReward(title);
    soundscape.tick(1.3);
    const note = window.setTimeout(() => soundscape.tick(1.65), 160);
    return () => clearTimeout(note);
  }, [view, title, completed]);
  useEffect(() => {
    if (!reward) return;
    const timer = window.setTimeout(() => setReward(""), 4700);
    return () => clearTimeout(timer);
  }, [reward]);
  useEffect(() => {
    lastWrite.current = 0;
    if (view === "city") return;
    let timer = 0;
    const unsubscribe = subscribeToProgress((key, local) => {
      if (!local || !key || key.endsWith("-briefing") || key.startsWith("certcity.shift.v1.draft-") || !/^(certcity\.(shift|mission)\.v1\.|simza\.city-dispatch)/.test(key)) return;
      lastWrite.current = Date.now();
      setMessage(progressStored(key) ? "Saved on this device" : "Changes in memory only");
      clearTimeout(timer);
      timer = window.setTimeout(() => setMessage(""), 2200);
    });
    return () => { unsubscribe(); clearTimeout(timer); setMessage(""); };
  }, [view, title]);
  return <div className="city-feedback" role="status" aria-live="polite" data-reward={!!reward || undefined}>
    {reward ? <><Trophy size={18} /> Mission complete · {reward}</> : message && <><CheckCircle2 size={15} /> {message}</>}
  </div>;
}
