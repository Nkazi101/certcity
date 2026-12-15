// The renderer may mount after a restored draft. Keep only the current room's
// numeric layout, with no source text, applicant details or assessment key.
export type DeskWork = {
  desk: string;
  status: "editing" | "routed" | "accepted" | "review";
  at?: readonly [number, number, number];
  marks: number[];
  lane?: number;
  queue?: number;
};

const writers = new Map<symbol, DeskWork>();
const observers = new Set<(work?: DeskWork) => void>();
function latest() { return [...writers.values()].at(-1); }
export function observeDesk(observer: (work?: DeskWork) => void) {
  observers.add(observer);
  observer(latest());
  return () => { observers.delete(observer); };
}

export function showDesk(work: DeskWork) {
  const key = Symbol();
  writers.set(key, work);
  observers.forEach(update => update(work));
  return () => {
    writers.delete(key);
    observers.forEach(update => update(latest()));
  };
}
