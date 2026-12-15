"use client";

import { ArrowUpRight, BookOpen, X } from "lucide-react";
import { useId, useRef } from "react";
import type { TrackId } from "../../lib/claude/blueprints";
import { lessonHref, lessonObjectiveFor } from "../../lib/claude/lessons/paths";
import { lessonPreviews } from "../../lib/glossary/claude-lessons";
import type { ExamSkill } from "./exam-skills";
import styles from "./study-link.module.css";

// Counters and case files store objectives from the original guide. Resolve their
// lesson and title together. Pack desks already have a guide-specific ExamSkill.
export function lessonSkill(track: TrackId, objective: string, fallback: string) {
  const code = lessonObjectiveFor({ id: track }, undefined, objective);
  const preview = code && lessonPreviews[track]?.[code];
  return {
    code: code || objective, name: preview ? preview[0] : fallback,
    rule: preview ? preview[1].replaceAll("`", "") : undefined,
    lesson: preview && code ? lessonHref({ id: track }, code) : undefined,
  };
}

type Topic = Pick<ExamSkill, "code" | "name" | "rule" | "lesson" | "guide" | "noLesson" | "track" | "relatedLesson">;

export function StudyLink({ skill, related }: { skill: Topic; related?: readonly ExamSkill[] }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const other = related?.filter(s => s.code !== skill.code);
  return <>
    <button type="button" className={styles.trigger} data-study aria-haspopup="dialog"
      aria-label={`Skill ${skill.code} · ${skill.name}. Read the theory`} onClick={() => ref.current?.showModal()}>
      <BookOpen size={16} aria-hidden="true" /><span>{skill.code} · {skill.name}</span>
    </button>
    <dialog className={styles.page} ref={ref} aria-labelledby={id} onClose={event => event.stopPropagation()}>
      <header>Skill {skill.code}<button type="button" onClick={() => ref.current?.close()} aria-label="Back to the problem"><X size={18} /></button></header>
      <h2 id={id}>{skill.name}</h2>
      {skill.rule && <p>{skill.rule}</p>}
      {skill.lesson && <a href={skill.lesson} target="_blank" rel="noreferrer">Read the full lesson in a new tab <ArrowUpRight size={15} /></a>}
      {skill.relatedLesson && skill.track && <a href={lessonHref({ id: skill.track }, skill.relatedLesson)} target="_blank" rel="noreferrer">
        Related lesson · December guide {skill.relatedLesson} <ArrowUpRight size={15} />
      </a>}
      {!skill.relatedLesson && skill.noLesson && <p>{skill.noLesson}</p>}
      {!!other?.length && <details><summary>Other skills in this assignment</summary>
        {other.map(s => <div key={s.code}>{s.lesson ? <a href={s.lesson} target="_blank" rel="noreferrer">{s.code} · {s.name} <ArrowUpRight size={14} /></a> : <p>{s.code} · {s.name}</p>}
          {s.rule && <p>{s.rule}</p>}</div>)}
      </details>}
      {skill.guide && <small>{skill.guide}</small>}
      <button type="button" className="button button-primary" onClick={() => ref.current?.close()}>Continue working</button>
    </dialog>
  </>;
}
