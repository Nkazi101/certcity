"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, Users } from "lucide-react";
import { tracks } from "../lib/claude/blueprints";
import type { Track, TrackId } from "../lib/claude/blueprints";
import { missionsFor } from "../lib/claude/pathway";
import { places } from "../lib/world";
import type { PlaceId } from "../lib/world";
import { IllustratedPortrait } from "./illustrated-portrait";

const asks: Record<TrackId, string> = {
  "associate-foundations": "Check three enrollment replies against the current bulletin.",
  "developer-foundations": "Catch incorrect totals before invoices reach the ledger.",
  "architect-foundations": "Find out why a customer’s order disappeared.",
  "architect-professional": "Plan a support pilot that can handle disputes on a budget.",
  "developer-professional": "Keep the ticket gates running when a service fails.",
};

const cases = tracks.flatMap(track => {
  const mission = missionsFor(track.id).find(({ kind }) => kind === "original" || kind === "dispatch");
  const place = mission && places.find(({ id }) => id === mission.place);
  return mission && place ? [{ track, place, mission }] : [];
});
const starter = cases.find(({ track }) => track.id === "associate-foundations")!;

export function CityWelcome({ ready, onStart, onVisit, onExplore, onChooseExam }: {
  ready: boolean;
  onStart: (track: Track) => void;
  onVisit: (place: PlaceId, track: Track) => void;
  onExplore: () => void;
  onChooseExam: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  return (
    <section className="city-welcome" aria-labelledby="city-welcome-title" data-restore="progress">
      <h1 id="city-welcome-title" className="city-welcome-lead">{expanded ? "Who will you help?" : "Welcome to CertCity"}</h1>
      {!expanded && <>
        <p className="city-welcome-note">Practice for Claude certification by solving problems around the city.</p>
        <div className="starter-story">
          <IllustratedPortrait name={starter.place.person} />
          <div><strong>{starter.place.person} · {starter.place.shortName}</strong>
            <p>“Three families need answers. Can you check Claude’s replies before I send them?”</p>
          </div>
        </div>
        <button type="button" className="button button-primary welcome-toggle" disabled={!ready} onClick={() => onStart(starter.track)}>
          Start your first mission <ArrowRight size={18} aria-hidden="true" />
        </button>
      </>}
      <button type="button" className="button button-text welcome-browse" aria-expanded={expanded}
        aria-controls="welcome-people" onClick={() => setExpanded(!expanded)}>
        {expanded ? <><ChevronLeft size={16} /> Back to first mission</> : <><Users size={16} /> Meet the people</>}
      </button>
      <ul className="city-welcome-cases" id="welcome-people" hidden={!expanded}>
        {expanded && cases.map(({ track, place }) => (
          <li key={track.id}>
            <button type="button" className="city-welcome-case" disabled={!ready} onClick={() => onVisit(place.id, track)}>
              <IllustratedPortrait name={place.person} />
              <span className="city-welcome-case-copy">
                <span className="city-welcome-who"><strong>{place.person}</strong> · {place.shortName}</span>
                <span className="city-welcome-ask">{asks[track.id]}</span>
              </span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      <div className="city-welcome-footer">
        <button type="button" className="button button-text" onClick={onExplore}>Explore the city</button>
        <Link href="/certifications" className="button button-text" prefetch={false} onClick={event => {
          if (!ready || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          onChooseExam();
        }}>Choose by exam</Link>
      </div>
    </section>
  );
}
