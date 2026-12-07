-- City Dispatch's scored check and 7-day review, version 3 (lib/exam-practice.ts): the counter's skills in new places.
-- Task 2.2 plus 1.1 (tool_use_id pairing) and 5.2 (a person on request, a question for look-alike records).
-- 1. The v3 forms and items. v2 attempts stay in the database; the app shows them as earlier results.
-- 2. A peak day held with Claude's counter rules is accepted as the Dispatch outcome (the order lookup it replaced is gone).
-- 3. The study check serves v3, and 7-day review reminders follow the v3 review.

insert into certcity_private.assessment_forms (track_id, release_no, form_id, mission_id, kind) values
  ('architect-foundations', 1, 'bike-share-service.v3', 'dispatch-lookup', 'mission_check');

insert into certcity_private.item_families (track_id, family_id, eligibility) values
  ('architect-foundations', 'bike-share-service.v3.lookup', 'study_only'),
  ('architect-foundations', 'bike-share-service.v3.retry', 'study_only'),
  ('architect-foundations', 'bike-share-service.v3.validation', 'study_only'),
  ('architect-foundations', 'bike-share-service.v3.pairing', 'study_only'),
  ('architect-foundations', 'bike-share-service.v3.person', 'study_only');

insert into certcity_private.item_revisions (track_id, release_no, item_id, family_id, blueprint_version, domain_no, objective_no, source_url, prompt, rubric) values
  ('architect-foundations', 1, 'bike-share-service.v3.lookup', 'bike-share-service.v3.lookup', '2026-07.v1', 2, 2, 'https://modelcontextprotocol.io/specification/2026-07-28/server/tools', '{"id":"lookup","prompt":"A week of logs shows 212 ‘no open tickets’ replies. In 37 of them the depot API had returned `401 token_expired`, which the MCP `get_tickets` tool converts to the same `{\"tickets\": []}` it returns for a completed empty search. Riders at 4 stations were told repairs were finished when they were not. What is the best first change?","options":[["prompt","Tell the agent in its instructions to describe empty results as uncertain at stations with recent login problems."],["contract","Keep completed empty searches as data, and return the expired token as a structured tool error with its category."],["cache","When the depot API rejects the token, return the last cached open tickets and attach their age to the reply."],["verify","Keep the current response and have the agent verify every empty result with a second identical lookup."]]}', '{"correct":["contract"],"explanation":"The tool knows whether the search completed, so the fix belongs in its contract: completed empty results stay data, and an authentication failure becomes a tool error the agent can act on. Prompt hedging guesses, cached tickets may be stale, and a second identical lookup returns the same ambiguous empty list."}'),
  ('architect-foundations', 1, 'bike-share-service.v3.retry', 'bike-share-service.v3.retry', '2026-07.v1', 2, 2, 'https://modelcontextprotocol.io/specification/2026-07-28/server/tools', '{"id":"retry","prompt":"The depot API answers a read-only ticket lookup with `429 Too Many Requests` and a 300 ms retry-after hint. The public reply budget is 1.2 s and 700 ms remain; a retry takes at most 250 ms after the wait, and the dependency permits one local retry. Which two behaviors should the tool implement?","options":[["retry","Wait out the 300 ms hint and retry the read once inside the tool, within the remaining 700 ms budget."],["queue","Queue a background refresh and return the latest cached ticket status as if it were the current result."],["handoff","If the retry also fails, return a transient tool error with the attempts made and leave status unconfirmed."],["worker","Hand every first 429 to a second subagent that starts with a fresh 1.2 s request budget of its own."],["shorten","On a second 429, shorten the requested date range and return whatever ticket count that narrower search finds."]]}', '{"correct":["retry","handoff"],"explanation":"Waiting 300 ms and retrying once fits the 700 ms left, and the read is safe to repeat. If that retry fails, availability is still unknown, so return a structured transient error with the attempts. Cached data has different freshness, a new subagent cannot reset the rider’s deadline, and a narrower search answers another question."}'),
  ('architect-foundations', 1, 'bike-share-service.v3.validation', 'bike-share-service.v3.validation', '2026-07.v1', 2, 2, 'https://modelcontextprotocol.io/specification/2026-07-28/server/tools', '{"id":"validation","prompt":"The booking tool accepts numeric station IDs only. Last week 23 requests passed names such as `Union Sq`, which matches stations 31 and 58 at opposite entrances, and the service has no name resolver. Two of those requests were auto-matched by the agent and booked the wrong entrance. Which tool response lets the assistant recover safely?","options":[["strip","Resolve the name at the MCP boundary to the first matching station and note the choice in the confirmation."],["schema","Make the input schema numeric and return one generic invalid-request message for every kind of booking failure it sees."],["suggest","Pick the station with the most past bookings for that name and include the original text in the confirmation."],["clarify","Return a validation error naming `station_id` as the field to fix, so the assistant asks which entrance is meant."]]}', '{"correct":["clarify"],"explanation":"The request needs a corrected value before it can safely run, and only the rider knows which entrance they mean. A validation error that names the field lets the assistant ask. Auto-matching and popularity guesses can book the wrong station, and one generic error hides which field to fix."}'),
  ('architect-foundations', 1, 'bike-share-service.v3.pairing', 'bike-share-service.v3.pairing', '2026-07.v1', 1, 1, 'https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools', '{"id":"pairing","prompt":"A rider asks about stations 14 and 32 in one message. Claude calls `get_tickets` for both in the same turn, as `toolu_A` (station 14) and `toolu_B` (station 32), and station 32’s result finishes first. Last week 9 riders were given the other station’s tickets. How should the application return the two results to Claude?","options":[["arrival","Send each result back in its own user message as soon as it arrives, so Claude reads them in finishing order."],["merge","Combine both into one `tool_result` whose text starts each section with the station number it covers."],["id","Send both back in one user message as `tool_result` blocks, each carrying the `tool_use_id` of its call."],["serial","Turn off parallel tool use so only one lookup runs at a time and results can’t finish out of order."]]}', '{"correct":["id"],"explanation":"Each `tool_result` names the `tool_use_id` of the call it answers, and the results for one turn’s calls go back together in the next user message, so finishing order doesn’t matter. Separate messages break that turn structure, one merged result leaves a call unanswered, and switching off parallel calls avoids the mix-up only by making every rider wait longer."}'),
  ('architect-foundations', 1, 'bike-share-service.v3.person', 'bike-share-service.v3.person', '2026-07.v1', 5, 2, 'https://www.anthropic.com/research/building-effective-agents', '{"id":"person","prompt":"A rider writes: “I’ve reported this broken dock three times. Please let me talk to a person.” The `get_tickets` call succeeds and shows a repair booked for Thursday. Station staff can take over chats, and each handoff takes them about three minutes. What should the assistant do?","options":[["status","Give the Thursday repair date, since the lookup answered the question, and offer a person if they ask again."],["queue","Add the rider to the general callback queue with no notes, so staff time goes to the oldest chats first."],["recheck","Run the lookup again to confirm the Thursday booking before deciding whether a person needs to step in."],["handoff","Tell the rider a person is taking over, and hand staff the request, the ticket history and the Thursday booking."]]}', '{"correct":["handoff"],"explanation":"An explicit request for a person is the reason to escalate, whatever the tool returned. Handing off with the request, the history and the lookup result means staff don’t start over. Answering anyway ignores what the rider asked for, re-running a successful lookup adds nothing, and a bare queue entry throws away the context the rider has already given three times."}');

insert into certcity_private.assessment_form_items (track_id, release_no, form_id, item_id, position) values
  ('architect-foundations', 1, 'bike-share-service.v3', 'bike-share-service.v3.lookup', 1),
  ('architect-foundations', 1, 'bike-share-service.v3', 'bike-share-service.v3.retry', 2),
  ('architect-foundations', 1, 'bike-share-service.v3', 'bike-share-service.v3.validation', 3),
  ('architect-foundations', 1, 'bike-share-service.v3', 'bike-share-service.v3.pairing', 4),
  ('architect-foundations', 1, 'bike-share-service.v3', 'bike-share-service.v3.person', 5);

insert into certcity_private.assessment_forms (track_id, release_no, form_id, mission_id, kind) values
  ('architect-foundations', 1, 'arts-center-equipment.v3', 'dispatch-lookup', 'followup');

insert into certcity_private.item_families (track_id, family_id, eligibility) values
  ('architect-foundations', 'arts-center-equipment.v3.coverage', 'study_only'),
  ('architect-foundations', 'arts-center-equipment.v3.execution', 'study_only'),
  ('architect-foundations', 'arts-center-equipment.v3.permission', 'study_only'),
  ('architect-foundations', 'arts-center-equipment.v3.pairing', 'study_only'),
  ('architect-foundations', 'arts-center-equipment.v3.escalation', 'study_only');

insert into certcity_private.item_revisions (track_id, release_no, item_id, family_id, blueprint_version, domain_no, objective_no, source_url, prompt, rubric) values
  ('architect-foundations', 1, 'arts-center-equipment.v3.coverage', 'arts-center-equipment.v3.coverage', '2026-07.v1', 2, 2, 'https://modelcontextprotocol.io/specification/2026-07-28/server/tools', '{"id":"coverage","prompt":"A planner asks about spotlights and microphones for Saturday. The lighting inventory returns a completed search with `spotlights: []`. The sound inventory returns `isError: true`, `errorCategory: \"unavailable\"` and `message: \"maintenance window until 18:00\"`; it is 16:40 and the planner needs an answer by 17:00. Which response best serves the planner?","options":[["all-unknown","Report that availability across the center is unknown until both inventories can be checked after 18:00."],["all-empty","Report no spotlights or microphones available, noting that the catalog may lag behind actual stock levels."],["partial","Report no spotlights, mark microphones unconfirmed until 18:00, and pass the sound attempt to staff."],["estimate","Report no spotlights and use last week’s sound inventory count as the current microphone availability."]]}', '{"correct":["partial"],"explanation":"The lighting result is a completed search, so it answers the spotlight question now. The sound inventory failed and will not return before the planner’s deadline, so microphone availability is unconfirmed. Keeping the verified answer and the explicit gap serves the planner without implying completeness or presenting stale counts as current."}'),
  ('architect-foundations', 1, 'arts-center-equipment.v3.execution', 'arts-center-equipment.v3.execution', '2026-07.v1', 2, 2, 'https://modelcontextprotocol.io/specification/2026-07-28/server/tools', '{"id":"execution","prompt":"An authenticated staff member requests a ten-day loan of a mixing desk. The call reaches the reservation tool, which rejects it before any write because the published limit is seven days. Last month the assistant retried 19 such rejections as if they were outages. Which two choices belong in the tool’s response?","options":[["rpc","Return a JSON-RPC unknown-tool error so the client can tell this rejection apart from a reservation success."],["flag","Set `isError` to true on the MCP tool result so the client and agent both see the call as failed."],["success","Return a successful response with an empty reservation ID and describe the rejection in the text content."],["payload","Include a business-rule category, `isRetryable: false`, and the seven-day maximum so the assistant can offer it."],["retryable","Mark the ten-day request retryable, since the assistant could shorten it to seven days on another call."]]}', '{"correct":["flag","payload"],"explanation":"The tool ran and returned a policy failure, so the MCP result flag marks it as an error and the payload explains what must change. A non-retryable business category stops the outage-style retries. A shorter loan is a different request that needs its own approval, not a retry of this one."}'),
  ('architect-foundations', 1, 'arts-center-equipment.v3.permission', 'arts-center-equipment.v3.permission', '2026-07.v1', 2, 2, 'https://modelcontextprotocol.io/specification/2026-07-28/server/tools', '{"id":"permission","prompt":"A volunteer opens the stockroom inventory, which requires a staff role. The first call fails with `errorCategory: \"transient\"` during a network blip. Thirty seconds later, with connectivity restored, the server returns `errorCategory: \"permission\"` and `isRetryable: false` for the volunteer’s current identity. The retry policy allows two attempts. What should the assistant do next?","options":[["retry","Use the second allowed attempt, since the first failure was a transient network problem that may simply recur."],["access","Act on the latest permission result, stop retrying with this identity, and explain the approved access route."],["filter","Retry with a narrower inventory filter to confirm whether the denial covers only some stockroom items."],["review","Ask a staff subagent to fetch the inventory and give the volunteer a summarized version of the result."]]}', '{"correct":["access"],"explanation":"The latest call reached the service and established a non-retryable permission boundary, which supersedes the earlier transient failure. Retrying or narrowing the request cannot change the volunteer’s role, and routing through a staff subagent would bypass the access control. Explain the restriction and the approved route instead."}'),
  ('architect-foundations', 1, 'arts-center-equipment.v3.pairing', 'arts-center-equipment.v3.pairing', '2026-07.v1', 1, 1, 'https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools', '{"id":"pairing","prompt":"For one request, the assistant reads both inventories in parallel: `toolu_L` reads lighting and `toolu_S` reads sound. A log shows the app built the next message with `toolu_L` holding the sound result and `toolu_S` holding the lighting result, because it assigned responses in the order they arrived. A planner was promised microphones that were never in stock. What should change?","options":[["position","Wait for both responses, then assign them to the calls in the order the calls appear in Claude’s message."],["sort","Sort the `tool_result` blocks alphabetically by tool name, so the lighting result always comes before the sound result."],["match","Keep each call’s `tool_use_id` with the request it started, and build each `tool_result` from that call’s own response."],["prompt","Add a system prompt line asking Claude to check that each result’s content matches the tool it called."]]}', '{"correct":["match"],"explanation":"The ID ties a response to the call that produced it; any rule based on order, whether arrival, position or name, breaks as soon as timing changes. Asking Claude to spot the swap relies on the model catching an application bug the application can simply avoid."}'),
  ('architect-foundations', 1, 'arts-center-equipment.v3.escalation', 'arts-center-equipment.v3.escalation', '2026-07.v1', 5, 2, 'https://www.anthropic.com/research/building-effective-agents', '{"id":"escalation","prompt":"Two chats arrive. A planner asks about “the Lee booking”, and the reservation search completes with two bookings under Lee, for different rooms on different nights. A performer writes “I need to speak to someone, now”, and their inventory lookup has succeeded. Which two handling rules should the assistant follow?","options":[["clarify","Ask the planner which room or night they mean before showing or changing either of the Lee bookings."],["recent","Use the Lee booking with the most recent change, since that is the one most likely to be under discussion."],["handoff","Hand the performer to staff right away, with the request and the lookup result attached to the handoff."],["answer","Answer the performer from the lookup first, and escalate only if a second message still asks for someone."],["both","Send both chats to staff, since each involves a judgment the assistant should not make on its own."]]}', '{"correct":["clarify","handoff"],"explanation":"A finished search with two matches is an answer that needs one more detail, and only the planner has it; guessing could show or change someone else’s booking. An explicit request for a person is an escalation trigger regardless of the lookup. Sending the planner to staff spends staff time on a question one reply would settle."}');

insert into certcity_private.assessment_form_items (track_id, release_no, form_id, item_id, position) values
  ('architect-foundations', 1, 'arts-center-equipment.v3', 'arts-center-equipment.v3.coverage', 1),
  ('architect-foundations', 1, 'arts-center-equipment.v3', 'arts-center-equipment.v3.execution', 2),
  ('architect-foundations', 1, 'arts-center-equipment.v3', 'arts-center-equipment.v3.permission', 3),
  ('architect-foundations', 1, 'arts-center-equipment.v3', 'arts-center-equipment.v3.pairing', 4),
  ('architect-foundations', 1, 'arts-center-equipment.v3', 'arts-center-equipment.v3.escalation', 5);

-- 2. The peak day: the edge function replays the learner's rules on the shared engine
--    (supabase/functions/_shared/dispatch-rules.ts) and records the run; a run that held the day is the Dispatch outcome.
insert into certcity_private.simulation_fixtures
  (track_id, release_no, mission_id, fixture_id, visibility, definition)
values ('architect-foundations', 1, 'dispatch-lookup', 'peak-day-v1', 'preview',
  '{"customers":30,"period":"peak_day","engine":"counter-rules-v1","limits":{"staffMinutes":36,"spendCents":180}}');

create function public.commit_dispatch_peak_run(
  actor_id uuid,
  target_attempt uuid,
  command uuid,
  expected_revision bigint,
  request_hash text,
  rules_snapshot jsonb,
  result_summary jsonb,
  goal_met boolean
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  attempt public.mission_attempts;
  run public.simulation_runs;
begin
  select * into attempt from public.mission_attempts
    where id = target_attempt and user_id = actor_id
      and track_id = 'architect-foundations' and release_no = 1 and mission_id = 'dispatch-lookup'
    for update;

  if not found then
    return jsonb_build_object('status', 'missing');
  end if;

  select * into run from public.simulation_runs where attempt_id = target_attempt and command_id = command;
  if found then
    if run.request_sha256 <> request_hash then
      return jsonb_build_object('status', 'command_conflict');
    end if;
    return jsonb_build_object('status', 'saved', 'run', to_jsonb(run));
  end if;

  if attempt.status <> 'active' or attempt.revision <> expected_revision then
    return jsonb_build_object('status', 'stale', 'revision', attempt.revision);
  end if;

  update public.mission_attempts set revision = revision + 1, draft = rules_snapshot
    where id = target_attempt returning * into attempt;

  insert into public.simulation_runs (
    attempt_id, user_id, track_id, release_no, mission_id, command_id, request_sha256,
    committed_revision, fixture_id, policy, summary, passed
  ) values (
    target_attempt, actor_id, attempt.track_id, attempt.release_no, attempt.mission_id, command, request_hash,
    attempt.revision, 'peak-day-v1', rules_snapshot, result_summary, goal_met
  ) returning * into run;

  if goal_met then
    insert into public.mission_outcomes (user_id, track_id, mission_id, release_no, run_id, accepted_at)
      values (actor_id, attempt.track_id, attempt.mission_id, attempt.release_no, run.id, run.committed_at)
      on conflict (user_id, track_id, mission_id) do update
      set release_no = excluded.release_no, run_id = excluded.run_id, accepted_at = excluded.accepted_at;
  end if;

  return jsonb_build_object('status', 'saved', 'run', to_jsonb(run));
end;
$$;

revoke all on function public.commit_dispatch_peak_run(uuid, uuid, uuid, bigint, text, jsonb, jsonb, boolean)
  from public, anon, authenticated;
grant execute on function public.commit_dispatch_peak_run(uuid, uuid, uuid, bigint, text, jsonb, jsonb, boolean)
  to service_role;

-- 3. The study check serves the v3 forms. A learner who submitted v2 takes v3 as a new attempt; v2 rows remain.
create unique index assessment_attempts_dispatch_study_v3
  on public.assessment_attempts (user_id, track_id, release_no, form_id)
  where track_id = 'architect-foundations' and release_no = 1
    and form_id in ('bike-share-service.v3', 'arts-center-equipment.v3');

-- Same function as 20261114024734_dispatch_study_checks.sql, with the v3 form ids.
create or replace function public.dispatch_study_check(actor_id uuid, operation text, stage text default null, answers jsonb default null)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  first_form constant text := 'bike-share-service.v3';
  followup_form constant text := 'arts-center-equipment.v3';
  form text;
  attempt public.assessment_attempts;
  schedule public.study_schedule;
  item record;
  picks jsonb;
  expected jsonb;
  submitted timestamptz;
begin
  if operation = 'status' then
    return (
      select jsonb_build_object(
        'first', certcity_private.dispatch_study_result(a.id),
        'followup', certcity_private.dispatch_study_result(b.id),
        'dueAt', floor(extract(epoch from s.due_at) * 1000)::bigint,
        'eligible', exists (
          select from public.mission_outcomes outcome
          where outcome.user_id = actor.user_id and outcome.track_id = 'architect-foundations'
            and outcome.mission_id = 'dispatch-lookup'
        )
      )
      from (select actor_id as user_id) actor
      left join public.assessment_attempts a on a.user_id = actor.user_id
        and a.track_id = 'architect-foundations' and a.release_no = 1 and a.form_id = first_form
      left join public.study_schedule s on s.source_attempt_id = a.id and s.release_no = 1 and s.form_id = followup_form
      left join public.assessment_attempts b on b.user_id = actor.user_id
        and b.track_id = 'architect-foundations' and b.release_no = 1 and b.form_id = followup_form
    );
  end if;

  if operation is null or operation not in ('start', 'submit') or stage is null or stage not in ('first', 'followup') then
    return jsonb_build_object('status', 'invalid');
  end if;
  form := case when stage = 'first' then first_form else followup_form end;

  if stage = 'followup' then
    select s.* into schedule from public.study_schedule s
    join public.assessment_attempts a on a.id = s.source_attempt_id
    where s.user_id = actor_id and a.track_id = 'architect-foundations'
      and a.release_no = 1 and a.form_id = first_form and s.release_no = 1 and s.form_id = followup_form;
    if not found or clock_timestamp() < schedule.due_at then
      return jsonb_build_object('status', 'not_due');
    end if;
  elsif not exists (
    select from public.mission_outcomes
    where user_id = actor_id and track_id = 'architect-foundations' and mission_id = 'dispatch-lookup'
  ) then
    return jsonb_build_object('status', 'shift_required');
  end if;

  if operation = 'start' then
    insert into public.assessment_attempts (user_id, track_id, release_no, form_id)
    values (actor_id, 'architect-foundations', 1, form)
    on conflict do nothing;
  end if;
  select * into attempt from public.assessment_attempts
    where user_id = actor_id and track_id = 'architect-foundations' and release_no = 1 and form_id = form
    for update;

  if not found or attempt.status = 'abandoned' then
    return jsonb_build_object('status', 'start_required');
  end if;
  if attempt.status = 'submitted' then
    return jsonb_build_object('status', 'submitted', 'result', certcity_private.dispatch_study_result(attempt.id));
  end if;

  if operation = 'start' then
    insert into certcity_private.item_exposures
      (attempt_id, user_id, track_id, release_no, form_id, item_id, family_id, delivery_position, option_order)
    select attempt.id, actor_id, f.track_id, f.release_no, f.form_id, f.item_id, r.family_id, f.position,
      array(select option->>0 from jsonb_array_elements(r.prompt->'options') with ordinality as choices(option, position)
        order by position)
    from certcity_private.assessment_form_items f
    join certcity_private.item_revisions r using (track_id, release_no, item_id)
    where (f.track_id, f.release_no, f.form_id) = (attempt.track_id, attempt.release_no, attempt.form_id)
    on conflict do nothing;

    insert into certcity_private.first_family_exposures (user_id, track_id, family_id, release_no, attempt_id, item_id)
    select actor_id, exposure.track_id, exposure.family_id, exposure.release_no, exposure.attempt_id, exposure.item_id
    from certcity_private.item_exposures exposure where exposure.attempt_id = attempt.id
    on conflict (user_id, track_id, family_id) do nothing;

    return jsonb_build_object('status', 'open');
  end if;

  if jsonb_typeof(answers) is distinct from 'object' or
     (select count(*) from jsonb_object_keys(answers)) <> (
       select count(*) from certcity_private.item_exposures where attempt_id = attempt.id
     ) or answers = '{}'::jsonb then
    return jsonb_build_object('status', 'invalid');
  end if;

  submitted := clock_timestamp();
  for item in
    select exposure.item_id, exposure.family_id, exposure.option_order,
      revision.prompt->>'id' as question_key, revision.rubric->'correct' as correct
    from certcity_private.item_exposures exposure
    join certcity_private.item_revisions revision using (track_id, release_no, item_id, family_id)
    where exposure.attempt_id = attempt.id order by exposure.delivery_position
  loop
    picks := answers->item.question_key;
    expected := item.correct;
    if jsonb_typeof(picks) is distinct from 'array' then
      return jsonb_build_object('status', 'invalid');
    end if;
    if jsonb_array_length(picks) <> jsonb_array_length(expected)
      or exists (
        select from jsonb_array_elements(picks) as choice(value)
        where jsonb_typeof(value) <> 'string' or not ((value #>> '{}') = any(item.option_order))
      )
      or (select count(distinct value) from jsonb_array_elements(picks) as choice(value)) <> jsonb_array_length(picks)
    then
      return jsonb_build_object('status', 'invalid');
    end if;
  end loop;

  insert into certcity_private.assessment_responses
    (attempt_id, item_id, user_id, track_id, release_no, family_id, response, correct, rubric_version, submitted_at)
  select attempt.id, exposure.item_id, actor_id, exposure.track_id, exposure.release_no, exposure.family_id,
    answers -> (revision.prompt->>'id'),
    (answers -> (revision.prompt->>'id')) @> (revision.rubric->'correct'),
    '1', submitted
  from certcity_private.item_exposures exposure
  join certcity_private.item_revisions revision using (track_id, release_no, item_id, family_id)
  where exposure.attempt_id = attempt.id;

  update public.assessment_attempts set status = 'submitted', closed_at = submitted where id = attempt.id;
  if stage = 'first' then
    insert into public.study_schedule (user_id, track_id, source_attempt_id, source_release_no, release_no, form_id, due_at)
    values (actor_id, attempt.track_id, attempt.id, attempt.release_no, attempt.release_no, followup_form,
      submitted + interval '168 hours');
  else
    update public.study_schedule set completed_at = submitted where id = schedule.id;
  end if;

  return jsonb_build_object('status', 'submitted', 'result', certcity_private.dispatch_study_result(attempt.id));
end;
$$;


-- 7-day review reminders follow the v3 review. Same function as 20261125220000_developer_professional_track.sql,
-- with the v3 follow-up form id.
create or replace function certcity_private.notification_candidates(run_at timestamptz)
returns table (event_key text, user_id uuid, recipient text, kind text, track_id text, guide text, due_at timestamptz, signup_email text)
language sql stable security definer set search_path = '' as $$
  with enabled as materialized (
    select p.user_id, p.enabled_at, u.email::text as email
    from public.study_email_preferences p join auth.users u on u.id = p.user_id
    where u.email_confirmed_at is not null and nullif(u.email, '') is not null
      and not coalesce(u.is_anonymous, false) and coalesce(u.banned_until, run_at) <= run_at
  ), guides (track_id, code, guide, capstone_id, transfer_id) as (
    values
      ('associate-foundations', 'CCAO-F', 'july-2026', 'associate-admissions-project-lab-v2', 'associate-camps-project-retention-v2'),
      ('associate-foundations', 'CCAO-F', 'december-2026', 'associate-admissions-project-lab-v2', 'associate-camps-project-retention-v2'),
      ('developer-foundations', 'CCDV-F', 'july-2026', 'developer-invoice-api-lab-v2', 'developer-depot-reorder-retention-v2'),
      ('developer-foundations', 'CCDV-F', 'december-2026', 'developer-invoice-api-lab-v2', 'developer-depot-reorder-retention-v2'),
      ('architect-foundations', 'CCAR-F', 'july-2026', 'architect-dispatch-repo-lab-v2', 'architect-permits-repo-retention-v2'),
      ('architect-professional', 'CCAR-P', 'july-2026', 'professional-support-rollout-lab-v2', 'professional-utility-rollout-retention-v2'),
      ('architect-professional', 'CCAR-P', 'december-2026', 'professional-support-rollout-lab-v2', 'professional-utility-rollout-retention-v2'),
      ('developer-professional', 'CCDV-P', 'july-2026', 'developer-professional-claims-ops-lab-v1', 'developer-professional-disputes-ops-transfer-v1')
  ), academy_saves as materialized (
    select p.user_id, split_part(p.save_key, '.', 3) as code, p.save_key,
      certcity_private.email_progress_json(p.payload) as payload
    from public.learner_progress p join enabled e using (user_id)
    where split_part(p.save_key, '.', 3) in ('CCAO-F', 'CCDV-F', 'CCAR-F', 'CCAR-P', 'CCDV-P')
      and p.save_key like 'certcity.practice.%'
      and (p.save_key like '%.2026-07.v1' or p.save_key like '%.readiness.v1')
  ), study as (
    select p.user_id, 'academy_followup'::text as kind, g.track_id, g.guide, a.due_at
    from academy_saves p join guides g on g.code = p.code
    cross join lateral (
      select min(certcity_private.study_unlock_at(item->'submittedAt')) filter (where item->>'mode' = 'mixed') as due_at,
        bool_or(item->>'mode' = 'followup') as completed
      from jsonb_array_elements(case when jsonb_typeof(p.payload->'attempts') = 'array' then p.payload->'attempts' end) item
      where coalesce(item->>'version', 'july-2026') = g.guide
    ) a
    where p.save_key = 'certcity.practice.' || p.code || '.2026-07.v1' and not a.completed
    union all
    select p.user_id, 'academy_practical', g.track_id, g.guide, a.due_at
    from academy_saves p join guides g on g.code = p.code
    cross join lateral (
      select min(certcity_private.study_unlock_at(item->'submittedAt')) filter (
        where item->>'stage' = 'capstone' and item->>'scenarioId' = g.capstone_id and item->'passed' = 'true'::jsonb
      ) as due_at,
        max(certcity_private.study_unlock_at(item->'submittedAt') - interval '168 hours') filter (
          where item->>'stage' = 'transfer' and item->>'scenarioId' = g.transfer_id
        ) as last_transfer_at
      from jsonb_array_elements(case when jsonb_typeof(p.payload->'capstones') = 'array' then p.payload->'capstones' end) item
      where item->>'trackId' = g.track_id and item->>'version' = g.guide
    ) a
    where p.save_key = 'certcity.practice.' || p.code || '.readiness.v1'
      and (a.last_transfer_at is null or a.last_transfer_at < a.due_at)
    union all
    select s.user_id, 'dispatch_followup', s.track_id, null, s.due_at
    from public.study_schedule s join enabled e using (user_id)
    where s.track_id = 'architect-foundations' and s.release_no = 1 and s.form_id = 'arts-center-equipment.v3'
      and s.completed_at is null and s.due_at between run_at - interval '72 hours' and run_at
  ), report_hours as (
    select distinct date_trunc('hour', r.created_at, 'UTC') + interval '1 hour' as window_end
    from public.practice_item_reports r
    where r.created_at >= run_at - interval '24 hours' and r.created_at < date_trunc('hour', run_at, 'UTC')
  )
  select concat_ws('/', s.kind, s.user_id, s.track_id, s.guide), s.user_id, e.email, s.kind, s.track_id, s.guide, min(s.due_at), null
  from study s join enabled e using (user_id)
  where s.due_at between greatest(e.enabled_at, run_at - interval '72 hours') and run_at
  group by s.user_id, e.email, s.kind, s.track_id, s.guide
  union all
  select 'question_reports/' || extract(epoch from window_end)::bigint, null, null, 'question_reports', null, null, window_end, null
  from report_hours
  union all
  select 'account_signup/' || s.user_id, s.user_id, null, 'account_signup', null, null, s.confirmed_at, u.email::text
  from certcity_private.account_signup_events s join auth.users u on u.id = s.user_id
  where s.confirmed_at between run_at - interval '72 hours' and run_at and nullif(u.email, '') is not null;
$$;
