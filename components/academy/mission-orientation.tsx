// The first thing every mission says: where you are, what Claude does here, what you are here for (lib/claude/orientations).
// Shown at the top of the room briefing and of every station, in plain words, with any unavoidable term underlined.
import { Compass } from "lucide-react";
import { orientationFor } from "../../lib/claude/orientations";
import { Glossed } from "../glossary/peek";

export function MissionOrientation({ missionId, fallback, compact = false }: { missionId: string; fallback?: string; compact?: boolean }) {
  const text = orientationFor(missionId)?.text ?? fallback;
  if (!text) return null;
  return <div className="mission-orientation" data-compact={compact || undefined}>
    <span className="mission-orientation-label"><Compass size={14} aria-hidden="true" />Where you are</span>
    <p><Glossed text={text} /></p>
  </div>;
}
