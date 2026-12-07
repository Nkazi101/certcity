// Glosses the prose inside already-written markup: every text node in ordinary elements becomes <Glossed>, so terms in
// hand-written work areas are underlined with their plain definitions like everywhere else. Interactive and code
// elements are left alone (a definition button inside a button, label or option would be invalid or steal the click).
import { Children, Fragment, cloneElement, isValidElement } from "react";
import type { ReactElement, ReactNode } from "react";
import { Glossed } from "./peek";

const untouched = new Set(["button", "option", "select", "summary", "a", "label", "textarea", "input", "code", "pre", "kbd", "svg", "legend", "h1", "h2", "h3", "h4", "h5", "h6"]);

function gloss(node: ReactNode): ReactNode {
  if (typeof node === "string") return node.trim() ? <Glossed text={node} /> : node;
  if (Array.isArray(node)) return Children.map(node, (child) => gloss(child));
  if (!isValidElement(node)) return node;
  const element = node as ReactElement<{ children?: ReactNode }>;
  if (element.type !== Fragment && (typeof element.type !== "string" || untouched.has(element.type))) return element;
  if (element.props.children === undefined) return element;
  return cloneElement(element, undefined, gloss(element.props.children));
}

export function GlossTree({ children }: { children: ReactNode }) {
  return <>{gloss(children)}</>;
}
