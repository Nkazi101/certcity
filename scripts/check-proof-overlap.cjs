// Fails when a mission pack's proof item copies an exam-style item from elsewhere in the repo. Each pack proof prompt and
// option text (lib/missions/packs/*.ts, `proofQuestions`) is compared with every string in the practice banks, follow-ups,
// assessment forms, capstones, study-guide practice and City Dispatch checks. A shared run of 12 or more consecutive words,
// after lower-casing and dropping punctuation, counts as a copy: a learner who has seen the bank item would be scored on
// recall, not on the mission.
// By default only the packs registered in lib/missions/packs/index.ts (`missionPacks`) are checked: those are the ones a
// learner can reach. `--all` checks every pack file (an unregistered draft such as service-envelope too).
// Run: node scripts/check-proof-overlap.cjs [--min=12] [--pack=<file>] [--all] [--rationales]   (exits 1 when any overlap is found)
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

const root = path.join(__dirname, "..");
const args = process.argv.slice(2);
const flag = (name) => args.find((arg) => arg.startsWith(`--${name}=`))?.split("=")[1];
const MIN = Number(flag("min") ?? 12);
const onlyPack = flag("pack")?.replace(/\.ts$/, "");
const withRationales = args.includes("--rationales");
const everyFile = args.includes("--all");

/** Exam-style item sources. Lessons, orientations, glossary and objective text are teaching copy, not items, so they are left out. */
const sourceRoots = ["lib/exam-practice.ts", "lib/certification.ts", "lib/claude", "lib/shifts"];
const excluded = [
  "lib/claude/lessons/",
  "lib/claude/orientations/",
  "lib/claude/blueprints.ts",
  "lib/claude/december-blueprints.ts",
  "lib/claude/mission-experiences.ts",
  "lib/claude/skill-notes.ts",
];

function walk(rel) {
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) return [];
  if (fs.statSync(full).isFile()) return rel.endsWith(".ts") ? [rel] : [];
  return fs.readdirSync(full).sort().flatMap((name) => walk(path.posix.join(rel, name)));
}

const BREAK = "\u0000";
/** The text of a string-valued expression; template holes and non-string parts become word breaks. */
function textOf(node) {
  if (!node) return null;
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
  if (ts.isTemplateExpression(node)) return [node.head.text, ...node.templateSpans.map((span) => span.literal.text)].join(` ${BREAK} `);
  if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node)) return textOf(node.expression);
  if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken) {
    const left = textOf(node.left);
    const right = textOf(node.right);
    if (left === null && right === null) return null;
    return `${left ?? ` ${BREAK} `}${right ?? ` ${BREAK} `}`;
  }
  return null;
}

/** Words with case, apostrophes and punctuation normalised away; a BREAK stays as its own token so no run crosses it. */
function words(text) {
  return text
    .toLowerCase()
    .replace(/[‘’ʼ']/g, "")
    .replace(/[‐-―]/g, " ")
    .split(BREAK)
    .map((part) => part.replace(/[^\p{L}\p{N}]+/gu, " ").trim().split(" ").filter(Boolean))
    .reduce((all, part, index) => (index ? [...all, BREAK, ...part] : part), []);
}

function grams(tokens) {
  const out = [];
  for (let start = 0; start + MIN <= tokens.length; start += 1) {
    const slice = tokens.slice(start, start + MIN);
    if (!slice.includes(BREAK)) out.push([start, slice.join(" ")]);
  }
  return out;
}

function parse(rel) {
  const full = path.join(root, rel);
  return ts.createSourceFile(full, fs.readFileSync(full, "utf8"), ts.ScriptTarget.ES2022, true, ts.ScriptKind.TS);
}

// 1. Index every 12-word run in the item sources.
const index = new Map();
const sourceFiles = sourceRoots.flatMap(walk).filter((rel) => !excluded.some((prefix) => rel.startsWith(prefix)));
let sourceStrings = 0;
for (const rel of sourceFiles) {
  const file = parse(rel);
  const visit = (node) => {
    const text = ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateExpression(node) ? textOf(node) : null;
    // A `+` chain is read whole at its top; its pieces are skipped so a run across the join is still found.
    const chain = ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken && !(ts.isBinaryExpression(node.parent) && node.parent.operatorToken.kind === ts.SyntaxKind.PlusToken) ? textOf(node) : null;
    const value = chain ?? text;
    if (value !== null) {
      const tokens = words(value);
      if (tokens.length >= MIN) {
        sourceStrings += 1;
        const line = file.getLineAndCharacterOfPosition(node.getStart(file)).line + 1;
        for (const [, gram] of grams(tokens)) {
          if (!index.has(gram)) index.set(gram, `${rel}:${line}`);
        }
      }
      if (chain !== null) return;
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
}

// 2. Read each pack's proof items.
function propertyOf(object, name) {
  const property = object.properties.find((item) => item.name && ts.isIdentifier(item.name) && item.name.text === name || item.name && ts.isStringLiteral(item.name) && item.name.text === name);
  if (!property) return undefined;
  return ts.isPropertyAssignment(property) ? property.initializer : undefined;
}

function proofItems(rel) {
  const file = parse(rel);
  const items = [];
  const unreadable = [];
  const visit = (node) => {
    const named = (ts.isVariableDeclaration(node) || ts.isPropertyAssignment(node)) && node.name && ts.isIdentifier(node.name) && node.name.text === "proofQuestions";
    if (named && node.initializer && ts.isArrayLiteralExpression(node.initializer)) {
      for (const element of node.initializer.elements) {
        if (!ts.isObjectLiteralExpression(element)) { unreadable.push("(non-literal item)"); continue; }
        const id = textOf(propertyOf(element, "id")) ?? "(no id)";
        const fields = [];
        const prompt = textOf(propertyOf(element, "prompt"));
        if (prompt === null) unreadable.push(`${id} prompt`); else fields.push(["prompt", prompt]);
        const options = propertyOf(element, "options");
        if (options && ts.isArrayLiteralExpression(options)) {
          for (const option of options.elements) {
            if (!ts.isArrayLiteralExpression(option)) { unreadable.push(`${id} option`); continue; }
            const key = textOf(option.elements[0]) ?? "?";
            const text = textOf(option.elements[1]);
            if (text === null) unreadable.push(`${id} option ${key}`); else fields.push([`option ${key}`, text]);
            if (withRationales) {
              const rationale = textOf(option.elements[2]);
              if (rationale !== null) fields.push([`rationale ${key}`, rationale]);
            }
          }
        }
        items.push({ id, fields });
      }
      return;
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return { items, unreadable };
}

// 3. Compare, merging consecutive matching windows into one reported run.
const packDir = "lib/missions/packs";
/** The pack files `missionPacks` lists: each name in its array, through the import that brings it in. */
function registeredFiles() {
  const file = parse(path.posix.join(packDir, "index.ts"));
  const from = new Map();
  let listed = null;
  const visit = (node) => {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier) && node.importClause?.namedBindings && ts.isNamedImports(node.importClause.namedBindings)) {
      for (const element of node.importClause.namedBindings.elements) from.set(element.name.text, node.moduleSpecifier.text);
    }
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.name.text === "missionPacks") {
      let value = node.initializer;
      while (value && (ts.isAsExpression(value) || ts.isParenthesizedExpression(value))) value = value.expression;
      if (value && ts.isArrayLiteralExpression(value)) listed = value.elements.map((element) => ts.isIdentifier(element) ? element.text : null);
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  if (!listed || listed.some((name) => !name || !from.has(name) || !from.get(name).startsWith("./"))) {
    console.error("check-proof-overlap: could not read the registered packs from lib/missions/packs/index.ts (missionPacks)");
    process.exit(1);
  }
  return new Set(listed.map((name) => `${path.posix.basename(from.get(name))}.ts`));
}
const registered = everyFile ? null : registeredFiles();
const packs = fs.readdirSync(path.join(root, packDir)).filter((name) => name.endsWith(".ts") && name !== "index.ts").sort()
  .filter((name) => !registered || registered.has(name))
  .filter((name) => !onlyPack || name === `${onlyPack}.ts`);
if (registered) for (const name of registered) if (!fs.existsSync(path.join(root, packDir, name))) {
  console.error(`check-proof-overlap: ${name} is registered in missionPacks but not found in ${packDir}`);
  process.exit(1);
}
if (onlyPack && !packs.length) {
  console.error(`check-proof-overlap: no ${everyFile ? "" : "registered "}pack file ${onlyPack}.ts${everyFile ? "" : " (add --all for an unregistered one)"}`);
  process.exit(1);
}
let total = 0;
let checked = 0;
const report = [];
for (const name of packs) {
  const rel = path.posix.join(packDir, name);
  const { items, unreadable } = proofItems(rel);
  const lines = [];
  for (const { id, fields } of items) {
    for (const [field, text] of fields) {
      checked += 1;
      const tokens = words(text);
      const hits = grams(tokens).map(([start, gram]) => [start, index.get(gram)]).filter(([, where]) => where);
      let run = null;
      const flush = () => {
        if (!run) return;
        const phrase = tokens.slice(run.start, run.end + MIN).join(" ");
        lines.push(`  ${id} · ${field} · ${run.end - run.start + MIN} words · ${run.where}\n    "${phrase}"`);
        total += 1;
        run = null;
      };
      for (const [start, where] of hits) {
        if (run && start === run.end + 1) run.end = start;
        else { flush(); run = { start, end: start, where }; }
      }
      flush();
    }
  }
  if (unreadable.length) lines.push(`  (not checked: ${unreadable.join(", ")})`);
  if (lines.length) report.push(`${name.replace(/\.ts$/, "")} (${items.length} proof items)\n${lines.join("\n")}`);
}

if (report.length) console.log(report.join("\n\n") + "\n");
console.log(`Proof overlap · ${packs.length} ${registered ? "registered " : ""}packs, ${checked} prompts and options against ${sourceStrings} strings in ${sourceFiles.length} item files · ${total} shared run${total === 1 ? "" : "s"} of ${MIN}+ words.`);
if (total) process.exitCode = 1;
