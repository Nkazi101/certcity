"use client";
import { useEffect } from "react";
import { showDesk, type DeskWork } from "../lib/scene/desk-work";

export function useDeskWork(work?: DeskWork) {
  // The model contains a few numeric fields. Ignore changes of object
  // identity when a fold opens or a pointer passes over the interface.
  const snapshot = work && JSON.stringify(work);
  useEffect(() => snapshot ? showDesk(JSON.parse(snapshot)) : undefined, [snapshot]);
}
