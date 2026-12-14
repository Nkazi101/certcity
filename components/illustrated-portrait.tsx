"use client";

import { useEffect, useMemo, useState } from "react";
import { mix, portraitLook } from "../lib/scene/portrait-looks";
import type { Accessory, Drawn } from "../lib/scene/portrait-looks";

/**
 * A flat, animated head-and-shoulders illustration of the person speaking. It replaces the studio renders of the 3D
 * models in conversations: people with an authored look (lib/scene/portrait-looks.ts) keep their colours and
 * accessories, and everyone else gets a stable look derived from their name. It breathes and blinks while idle and
 * moves its mouth for a moment each time `speaking` changes. Motion stops under prefers-reduced-motion.
 */
/** Circles along the hairline for curly and coily hair. */
function curls(count: number, radius: number, spread: number, lift: number) {
  return Array.from({ length: count }, (_, index) => {
    const angle = Math.PI * (1 + (1 - spread) / 2 + (spread * index) / (count - 1));
    return { x: 100 + Math.cos(angle) * 44, y: 92 + Math.sin(angle) * (50 + lift), r: radius };
  });
}

function HairBack({ look }: { look: Drawn }) {
  const { hair, style } = look;
  switch (style) {
    case "long": return <path d="M56 96 C52 54 76 38 100 38 C124 38 148 54 144 96 L149 170 C133 178 117 173 113 164 L112 132 L88 132 L87 164 C83 173 67 178 51 170 Z" fill={hair} />;
    case "waves": return <path d="M56 96 C52 54 76 38 100 38 C124 38 148 54 144 96 C151 116 149 134 141 147 C132 152 122 147 118 138 L82 138 C78 147 68 152 59 147 C51 134 49 116 56 96 Z" fill={hair} />;
    case "bun": return <><circle cx="100" cy="42" r="17" fill={hair} /><circle cx="94" cy="37" r="5" fill={mix(hair, "#ffffff", .12)} /></>;
    case "coily": return <>{curls(13, 16, 1.25, 8).map(({ x, y, r }, index) => <circle key={index} cx={x} cy={y} r={r} fill={hair} />)}
      <ellipse cx="100" cy="84" rx="54" ry="48" fill={hair} /></>;
    case "locs": return <>{[54, 63, 72, 128, 137, 146].map((x, index) => <rect key={x} x={x - 4.5} y="78" width="9" height={index % 3 === 1 ? 92 : 80} rx="4.5" fill={hair} />)}</>;
    default: return null;
  }
}

function HairFront({ look }: { look: Drawn }) {
  const { hair, style } = look;
  const sheen = mix(hair, "#ffffff", .14);
  switch (style) {
    case "short": return <path d="M58 98 C54 62 74 44 100 44 C127 44 147 62 142 98 C139 80 131 68 117 64 C106 72 84 74 66 70 C61 78 59 87 58 98 Z" fill={hair} />;
    case "cropped": return <path d="M60 90 C60 60 78 46 100 46 C122 46 140 60 140 90 C135 70 121 59 100 59 C79 59 65 70 60 90 Z" fill={hair} />;
    case "bun": return <><path d="M60 92 C59 60 79 46 100 46 C121 46 141 60 140 92 C133 70 119 61 100 61 C81 61 67 70 60 92 Z" fill={hair} />
      <path d="M76 56 C86 50 104 49 116 53" stroke={sheen} strokeWidth="2.4" strokeLinecap="round" fill="none" /></>;
    case "long":
    case "waves": return <path d="M58 100 C54 60 76 42 102 42 C129 42 148 62 142 100 C136 78 120 62 98 62 C90 74 72 86 58 100 Z" fill={hair} />;
    case "curly": return <>{curls(9, 12, .95, 0).map(({ x, y, r }, index) => <circle key={index} cx={x} cy={y + 4} r={r} fill={hair} />)}
      <path d="M60 90 C60 60 78 48 100 48 C122 48 140 60 140 90 C134 72 120 64 100 64 C80 64 66 72 60 90 Z" fill={hair} /></>;
    case "coily": return <path d="M62 84 C64 62 80 54 100 54 C120 54 136 62 138 84 C130 70 116 66 100 66 C84 66 70 70 62 84 Z" fill={hair} />;
    case "locs": return <><path d="M60 90 C60 60 78 46 100 46 C122 46 140 60 140 90 C135 70 121 59 100 59 C79 59 65 70 60 90 Z" fill={hair} />
      {[80, 92, 104, 116].map((x) => <rect key={x} x={x - 4} y="52" width="8" height="18" rx="4" fill={hair} />)}</>;
  }
}

export function IllustratedPortrait({ id, name, speaking, className = "", expression }: { expression?: "pleased" | "concerned"; id?: string; name: string; speaking?: string; className?: string }) {
  const look = useMemo(() => portraitLook(id, name), [id, name]);
  const [talking, setTalking] = useState(false);

  // Each new line gets a moment of talking, roughly in proportion to its length.
  useEffect(() => {
    if (!speaking) return;
    const start = window.setTimeout(() => setTalking(true), 0);
    const stop = window.setTimeout(() => setTalking(false), Math.min(4200, 900 + speaking.length * 26));
    return () => { window.clearTimeout(start); window.clearTimeout(stop); };
  }, [speaking]);

  const { skin, top, under, hair, accessories, cap } = look;
  const shade = mix(skin, "#3a1d12", .22);
  const lip = mix(skin, "#6a2023", .55);
  const has = (item: Accessory) => accessories.includes(item);
  const metal = "#2f3235";

  return (
    <svg className={`illustrated-portrait ${className}`} viewBox="0 0 200 232" aria-hidden="true" data-talking={talking || undefined}>
      <circle cx="100" cy="120" r="96" fill={mix(top, "#fbf6ea", .8)} />
      <g className="p-body">
        <path d="M24 232 C26 190 54 166 100 163 C146 166 174 190 176 232 Z" fill={top} />
        <path d="M44 232 C46 204 56 188 70 180" stroke={mix(top, "#000000", .16)} strokeWidth="3" strokeLinecap="round" fill="none" />
        <path d="M156 232 C154 204 144 188 130 180" stroke={mix(top, "#000000", .16)} strokeWidth="3" strokeLinecap="round" fill="none" />
        <path d="M81 165 L100 192 L119 165 Z" fill={under} />
        {has("scarf") && <><path d="M68 158 C80 174 120 174 132 158 L136 172 C122 190 78 190 64 172 Z" fill="#b9553e" />
          <path d="M108 180 L118 212 L104 214 Z" fill="#a4472f" /></>}
        {has("lanyard") && <><path d="M86 166 L100 204 L114 166" stroke="#3b6a8c" strokeWidth="3" fill="none" />
          <rect x="90" y="201" width="20" height="24" rx="3" fill="#f4efe4" stroke="#3b6a8c" strokeWidth="2" />
          <rect x="94" y="208" width="12" height="3" rx="1.5" fill="#3b6a8c" /></>}
      </g>
      <g className="p-head">
        <path d="M86 126 L86 160 Q100 172 114 160 L114 126 Z" fill={shade} />
        <HairBack look={look} />
        <ellipse cx="61" cy="102" rx="7" ry="10" fill={skin} />
        <ellipse cx="139" cy="102" rx="7" ry="10" fill={skin} />
        <ellipse cx="100" cy="94" rx="40" ry="46" fill={skin} />
        <HairFront look={look} />
        {has("beanie") && <><path d="M58 84 C58 50 78 36 100 36 C122 36 142 50 142 84 Z" fill={cap ?? "#3d5a4a"} />
          <rect x="56" y="76" width="88" height="13" rx="6.5" fill={mix(cap ?? "#3d5a4a", "#000000", .18)} /></>}
        {cap && !has("beanie") && <><path d="M60 80 C60 50 80 40 100 40 C120 40 140 50 140 80 Z" fill={cap} />
          <path d="M98 76 C114 73 138 75 154 84 C137 87 113 85 98 82 Z" fill={mix(cap, "#000000", .2)} /></>}
        <path d={expression === "concerned" ? "M77 89 Q85 87 93 82" : "M77 88 Q85 83.5 93 87"} stroke={mix(hair, "#000000", .1)} strokeWidth="3.4" strokeLinecap="round" fill="none" />
        <path d={expression === "concerned" ? "M107 82 Q115 87 123 89" : "M107 87 Q115 83.5 123 88"} stroke={mix(hair, "#000000", .1)} strokeWidth="3.4" strokeLinecap="round" fill="none" />
        <g className="p-eyes">
          <ellipse cx="85" cy="100" rx="4.1" ry="5" fill="#241815" />
          <ellipse cx="115" cy="100" rx="4.1" ry="5" fill="#241815" />
          <circle cx="86.4" cy="98.2" r="1.3" fill="#ffffff" />
          <circle cx="116.4" cy="98.2" r="1.3" fill="#ffffff" />
        </g>
        <path d="M100 104 Q96.5 113 101 115.5" stroke={shade} strokeWidth="2.4" strokeLinecap="round" fill="none" />
        <ellipse cx="78" cy="114" rx="7" ry="4.5" fill="#e2725b" opacity=".2" />
        <ellipse cx="122" cy="114" rx="7" ry="4.5" fill="#e2725b" opacity=".2" />
        <path className="p-mouth-smile" d={expression === "pleased" ? "M88 121 Q100 135 112 121" : expression === "concerned" ? "M91 126 Q100 121 109 126" : "M91 123 Q100 129.5 109 123"} stroke={lip} strokeWidth="2.8" strokeLinecap="round" fill="none" />
        <ellipse className="p-mouth-open" cx="100" cy="125" rx="6.5" ry="4.6" fill={lip} />
        {has("glasses") && <g stroke="#2b2420" strokeWidth="2.6" fill="#ffffff" fillOpacity=".14">
          <rect x="72" y="91" width="26" height="19" rx="7" /><rect x="102" y="91" width="26" height="19" rx="7" />
          <path d="M98 99 Q100 96.5 102 99 M72 97 L62 95 M128 97 L138 95" fill="none" /></g>}
        {has("round-glasses") && <g stroke="#2b2420" strokeWidth="2.4" fill="#ffffff" fillOpacity=".14">
          <circle cx="85" cy="100" r="12" /><circle cx="115" cy="100" r="12" />
          <path d="M97 99 Q100 96.5 103 99 M73 98 L62 95 M127 98 L138 95" fill="none" /></g>}
        {has("earrings") && <><circle cx="61" cy="116" r="3.4" fill="#d9a63c" /><circle cx="139" cy="116" r="3.4" fill="#d9a63c" /></>}
        {has("headset") && <g fill={metal}>
          <path d="M60 98 C56 42 144 42 140 98" stroke={metal} strokeWidth="5" fill="none" />
          <rect x="52" y="90" width="13" height="22" rx="5" /><rect x="135" y="90" width="13" height="22" rx="5" />
          <path d="M58 110 Q64 128 86 127" stroke={metal} strokeWidth="3" fill="none" /><circle cx="88" cy="127" r="3.4" /></g>}
      </g>
    </svg>
  );
}
