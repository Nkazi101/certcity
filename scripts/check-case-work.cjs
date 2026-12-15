const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");

require.extensions[".ts"] = (module, file) => {
  const code = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  });
  module._compile(code.outputText, file);
};

const { missionPacks } = require("../lib/missions/packs/index.ts");
const { planShift, emptyShiftState, recordShift } = require("../lib/shifts/engine.ts");
const { blankEdits, taskFor, validEdits, readyFor, assess, scoreWork } = require("../lib/missions/case-work.ts");

const checked = new Map();
for (const pack of missionPacks) {
  const state = emptyShiftState();
  for (let n=1; n<=14; n++) {
    const plan = planShift(pack.content, state, n, n);
    const decisions = [];
    for (const [index,ticket] of plan.tickets.entries()) {
      for (const item of ticket.items) {
        const route = pack.correctRoute(item);
        const action = pack.consequence(item, route);
        const task = taskFor(pack.id,item,index === plan.tickets.length-1);
        if (!task) continue;
        const info = [pack.id, item.kind, item.twist, item.variant].join("/");
        checked.set(pack.id,1+(checked.get(pack.id)??0));
        assert.equal(readyFor(task,blankEdits,route),false,info);
        const edits = {...blankEdits};
        switch (task.mode) {
          case "sources": case "packet": edits.included = task.expected; break;
          case "mark": edits.marked = task.expected[0]; break;
          case "threads": edits.links = task.links; break;
          case "signature": edits.signature = route; break;
        }
        assert.ok(validEdits(task,edits), info + JSON.stringify(task));
        assert.ok(!validEdits(task,{ ...edits, included:[-1] }),info);
        assert.ok(!validEdits(task,{ ...edits, marked:task.options.length }),info);
        assert.ok(!validEdits(task,{ ...edits, links:{garbage:["missing"]} }),info);
        assert.ok(readyFor(task,edits,route),info);
        const restored = JSON.parse(JSON.stringify({route,edits}));
        const replay = assess(task,restored.edits,restored.route);
        const result = scoreWork(action,replay);
        assert.ok(result.correct,info);
        assert.ok(!scoreWork({ ...action, correct:false },replay).correct,info);
        assert.deepEqual(result, scoreWork(action,assess(task,edits,route)));
        const changed = {...restored.edits};
        switch (task.mode) {
          case "sources": case "packet": changed.included = [task.options.findIndex((_,i) => !task.expected.includes(i))]; break;
          case "mark": changed.marked = (edits.marked+1)%task.options.length; break;
          case "threads": {
            const id = Object.keys(task.links)[0];
            if (!task.records.length) continue;
            changed.links[id] = task.links[id].includes("none") ? [task.records[0]] : ["none"];
            break;
          }
          case "signature":
            assert.ok(!readyFor(task,edits,"changed-route"));
            continue;
        }
        const wrong = scoreWork(action,assess(task,changed,route));
        assert.equal(wrong.correct,false,info);
        assert.equal(wrong.follow,action.follow,info);
        decisions.push({ticketId:ticket.id, correct:wrong.correct, cost:wrong.minutes});
      }
    }
    if (decisions.length) {
      const record = recordShift(state,plan,decisions,{},"2026-12-14").shifts.at(-1);
      assert.ok(record.correct < plan.tickets.length,pack.id);
    }
  }
}
assert.deepEqual([...checked.keys()].sort(), ["arena-engine","billing-audit","catalog-forms","central-library","enrollment-table","market-bulletin","notice-pilot","permit-hearing","theatre-seats"]);
console.log(Object.fromEntries(checked));

// Check authored examples independently of the generated answer keys.
const { noticeFor, twistedNotice } = require("../lib/missions/packs/notice-pilot.ts");
const { formsScene } = require("../lib/missions/catalog-forms.ts");
const { itemFor } = require("../lib/missions/packs/catalog-forms.ts");
function markNotice(item, wording, correct) {
  const task = taskFor("notice-pilot",item,false);
  const marked = task.options.findIndex(s => wording.test(s));
  assert.ok(marked >= 0);
  assert.equal(assess(task,{...blankEdits,marked},"restore").correct, correct, wording.toString());
}
markNotice(noticeFor("dropped-doc",1),/bring/i,true);
markNotice(noticeFor("dropped-doc",1),/visit/i,false);
markNotice(noticeFor("wrong-parent",2),/^Dear/,true);
markNotice(noticeFor("rounded-date",1),/end of May/,true);
markNotice(noticeFor("blank-date",0),/^No confirmed/,true);
markNotice(twistedNotice("wrong-parent","guardian",1),/^All fields match/,true);

const fact = {id:"claim",period:"June",measures:"entries",value:"8"};
const source = (id,changes) => ({...fact,id,...changes});
const thread = taskFor("central-library",{stop:"end_turn",claims:[fact],sources:[
  source("till",{}),source("log",{value:"9"}),source("other",{period:"May"}),
]},false);
const linked = ids => assess(thread,{...blankEdits,links:{claim:ids}},"answer").correct;
assert.equal(linked(["log","till"]),true);
assert.equal(linked(["till"]),false);
assert.equal(linked(["till","log","other"]),false);
assert.equal(linked(["none"]),false);

const report = itemFor("finding",2);
const packet = taskFor("catalog-forms",report,false);
const build = labels => assess(packet,{...blankEdits,included:packet.options.flatMap((o,i) =>
  labels.includes(o.split(" · ")[0]) ? [i] : [])},"verified").correct;
assert.equal(build(["Claim","Record","Source","Coverage"]),true);
assert.equal(build(["Claim","Record","Coverage"]),false);
assert.equal(build(["Claim","Record","Source","Coverage","Full conversation"]),false);
const shown = formsScene([{item:report,route:"verified",correct:false,missing:["Source"]}]);
assert.match(shown.draft[0].text,/Missing Source/);
const bulky = formsScene([{item:report,route:"verified",correct:false,transcript:true}]);
assert.equal(bulky.tokens-shown.tokens,report.logTokens);
assert.ok(bulky.latest.harm);
console.log("Authored notices, conflicting records, packet contents and the room budget passed.");
