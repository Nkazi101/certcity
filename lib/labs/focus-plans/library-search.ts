// Focus plan for the library-search lab: the stalled lookup, then the tool descriptions, then the panel's sources.
// Documents: 0 assistant turn · 1 what the call returned · 2 visitor's chat · 3 attendance records · 4 panel layout ·
// 5 connector tools · 6 what the desk asks.
import type { FocusPlan } from "../focus";

export const plan: FocusPlan = {
  steps: [
    { objective: "1.1", title: "Send the lookup’s result back", problem: "A visitor asked where a photo came from, heard “I’ll check the catalog”, and never got an answer. The desk’s next request was rejected.", slices: [{ artifact: "request", pointer: "/messages/2" }], context: [{ artifact: "request", pointer: "/messages/1" }], facts: [1],
      instruction: "The message your loop sends after Claude’s tool call. The rest of the request is unchanged." },
    { objective: "2.1", title: "Keep look-ups away from the tool that writes", problem: "A simple look-up opened a draft exhibit entry nobody asked for, while a curator’s request to add an item got nowhere.", slices: [{ artifact: "request", pointer: "/tools" }], facts: [5], more: [6],
      instruction: "The tool definitions in the request. Claude picks a tool from these names and descriptions." },
    { objective: "5.6", title: "Print each figure with its own source", problem: "The panel prints a Saturday figure no attendance record holds, cites no real record, and leaves the gate scanner’s count out.", slices: [{ artifact: "label" }], facts: [3], more: [4],
      instruction: "The panel’s source table. The printer prints every row; visitors read Figure, Method and Source together." },
  ],
};
