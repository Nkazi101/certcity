/**
 * How each named person looks in the illustrated conversation portrait (components/illustrated-portrait.tsx). The base,
 * trousers, turn and pose fields describe the matching 3D character for scenes that place these people in the city.
 */
export type HairStyle = "short" | "cropped" | "curly" | "coily" | "long" | "waves" | "bun" | "locs";

export type Base = "sofia" | "micah" | "riley" | "jules";
export type Accessory = "glasses" | "round-glasses" | "headset" | "bun" | "earrings" | "beanie" | "scarf" | "lanyard";
export type Look = {
  base: Base;
  skin: string;
  hair: string;
  /** Main garment (coat, shirt or apron, depending on the base model). */
  top: string;
  /** Second garment layer: sleeves, shirt under an apron, or the coat lining. */
  under?: string;
  trousers?: string;
  cap?: string | null;
  accessories: Accessory[];
  /** Gentle head turn in radians so a row of portraits does not look stamped. */
  turn: number;
  /** Hair shape for the illustrated conversation portrait. */
  style?: HairStyle;
  /** Clip time to pose from, in seconds. */
  pose?: number;
  clip?: string;
};

export const portraitLooks: Record<string, Look> = {
  arturo: { style: "short", base: "riley", skin: "#c9946c", hair: "#5a5550", top: "#4f6b7a", under: "#3d5562", trousers: "#3a3530", accessories: ["glasses"], turn: .16, clip: "Idle", pose: 1.2 },
  arun: { style: "short", base: "riley", skin: "#9a6646", hair: "#1d1715", top: "#3f7a76", under: "#2f5c5b", trousers: "#2f3b47", accessories: ["round-glasses", "lanyard"], turn: -.22, clip: "Talk", pose: .4 },
  jo: { style: "short", base: "jules", skin: "#c48b62", hair: "#3a2418", top: "#c9673e", under: "#9d4b2d", trousers: "#34403c", cap: "#2f5a52", accessories: ["headset"], turn: .18, clip: "Talk", pose: 1.1 },
  jordan: { style: "waves", base: "sofia", skin: "#f0c3a0", hair: "#a4532c", top: "#d9a441", under: "#b88430", trousers: "#3d4a5e", accessories: ["scarf"], turn: .2 },
  lina: { style: "bun", base: "micah", skin: "#6e4430", hair: "#120d0b", top: "#7f9a6a", under: "#efe1c6", trousers: "#3b3330", cap: null, accessories: ["bun", "earrings"], turn: -.16 },
  micah: { style: "curly", base: "micah", skin: "#b07850", hair: "#2a1a12", top: "#c88c3c", under: "#d8b06a", trousers: "#2f3a33", accessories: [], turn: .14 },
  nia: { style: "locs", base: "sofia", skin: "#5a3626", hair: "#0f0b0a", top: "#7a4a78", under: "#5e365c", trousers: "#2b2d3a", accessories: ["headset", "earrings"], turn: -.2 },
  nolan: { style: "cropped", base: "riley", skin: "#e8c2a4", hair: "#a9a39b", top: "#7b5a3c", under: "#5f4430", trousers: "#3f3a33", accessories: ["glasses"], turn: .22, clip: "Idle", pose: .8 },
  priya: { style: "bun", base: "jules", skin: "#a8714d", hair: "#17100d", top: "#2f4064", under: "#24324f", trousers: "#262b38", cap: null, accessories: ["earrings", "bun"], turn: -.12, clip: "Idle", pose: 1.6 },
  // The evaluation room's quality lead and support manager (eval-glassware), drawn apart from Priya at a glance.
  frank: { style: "cropped", base: "riley", skin: "#5e3828", hair: "#8f8a83", top: "#4f7a5f", under: "#3d6150", trousers: "#2f3a33", accessories: ["glasses"], turn: .18 },
  deshawn: { style: "coily", base: "micah", skin: "#7a4b33", hair: "#0f0b0a", top: "#b5873a", under: "#8f6a2c", trousers: "#2b2d3a", accessories: ["headset"], turn: -.14 },
  // The market hall manager in the editions room (market-bulletin).
  inez: { style: "bun", base: "sofia", skin: "#c48b62", hair: "#2c1d16", top: "#8a4f4f", under: "#efe1c6", trousers: "#2f3a33", cap: null, accessories: ["bun", "earrings", "lanyard"], turn: -.14 },
};

// A place preview may know only the resident's name. Use the same identity in
// the journal, conversations and room so the face never depends on the route.
const residentIds: Record<string, string> = {
  "Arturo Silva": "arturo", "DeShawn Price": "deshawn", "Frank Okafor": "frank",
  "Jordan Chen": "jordan", "Lina Ortiz": "lina", "Nia Brooks": "nia", "Priya Shah": "priya",
  "Arun Mehta": "arun", "Jo Rivera": "jo", "Inez Vega": "inez", "Nolan Price": "nolan", "Micah Evans": "micah",
};

/** A portrait look: authored for named regulars, otherwise derived from the name so it never changes. */
export type Drawn = { skin: string; hair: string; top: string; under: string; style: HairStyle; cap?: string | null; accessories: readonly Accessory[] };

const skins = ["#f2cfb3", "#e6b694", "#d29a72", "#b97b55", "#9a6646", "#7a4b33", "#5e3828", "#46291d"];
const hairs = ["#17110f", "#2c1d16", "#3f281c", "#5a3622", "#7d4a2b", "#a4532c", "#b98f5a", "#8f8a83"];
const tops = ["#4f7a5f", "#7f9a6a", "#c9673e", "#2f4064", "#7a4a78", "#3f7a76", "#b5873a", "#8a4f4f", "#5b6b8c", "#6b5a45"];
const styles: HairStyle[] = ["short", "cropped", "curly", "coily", "long", "waves", "bun", "locs"];

function hash(text: string) {
  let value = 2166136261;
  for (const char of text) value = Math.imul(value ^ char.charCodeAt(0), 16777619);
  return value >>> 0;
}

export function mix(color: string, other: string, amount: number) {
  const channels = (hex: string) => [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16));
  const [a, b] = [channels(color), channels(other)];
  return `#${a.map((value, index) => Math.round(value + (b[index] - value) * amount).toString(16).padStart(2, "0")).join("")}`;
}

export function portraitLook(id: string | undefined, name: string): Drawn {
  const authored = portraitLooks[residentIds[name] ?? id ?? ""];
  if (authored) {
    return { skin: authored.skin, hair: authored.hair, top: authored.top, under: authored.under ?? mix(authored.top, "#ffffff", .55),
      style: authored.style ?? "short", cap: authored.cap, accessories: authored.accessories };
  }
  const seed = hash(name);
  const pick = <T,>(items: readonly T[], shift: number) => items[(seed >>> shift) % items.length];
  const skin = pick(skins, 0);
  // Lighter hair colours read as grey on darker skin tones, so the deepest tones draw from the darker half.
  const hair = skins.indexOf(skin) > 4 ? pick(hairs.slice(0, 4), 5) : pick(hairs, 5);
  const top = pick(tops, 9);
  const accessories: Accessory[] = [];
  if ((seed >>> 14) % 5 === 0) accessories.push("glasses");
  if ((seed >>> 17) % 3 === 0) accessories.push("earrings");
  return { skin, hair, top, under: mix(top, "#fbf6ea", .62), style: pick(styles, 20), accessories };
}

const dressedHair: Record<HairStyle, { body: "man" | "woman"; hairStyle: Partial3D["hairStyle"] }> = {
  short: { body: "man", hairStyle: "Hair_SimpleParted" }, cropped: { body: "man", hairStyle: "Hair_Buzzed" },
  curly: { body: "man", hairStyle: "Hair_Buzzed" }, coily: { body: "woman", hairStyle: "Hair_BuzzedFemale" },
  long: { body: "woman", hairStyle: "Hair_Long" }, waves: { body: "woman", hairStyle: "Hair_Long" },
  bun: { body: "woman", hairStyle: "Hair_Buns" }, locs: { body: "woman", hairStyle: "Hair_Long" },
};
type Partial3D = Partial<import("./people").Look>;

/** The 3D city look for someone with a portrait, so the person you walk up to matches the face you talk to. */
export function dressedFromPortrait(id: string | undefined, name: string): Partial3D {
  const drawn = portraitLook(id, name);
  const authored = portraitLooks[residentIds[name] ?? id ?? ""];
  const glasses = drawn.accessories.includes("glasses") || drawn.accessories.includes("round-glasses");
  return {
    ...dressedHair[drawn.style], skin: drawn.skin, hair: drawn.hair, top: drawn.top, under: drawn.under,
    ...(authored?.trousers ? { trousers: authored.trousers } : {}),
    // The portrait is the person's outfit: no hash-picked extras on top of it.
    cap: drawn.cap ?? undefined, sleeves: undefined, shorts: false, apron: undefined, carry: undefined,
    glasses: glasses ? "#2a2522" : undefined,
  };
}
