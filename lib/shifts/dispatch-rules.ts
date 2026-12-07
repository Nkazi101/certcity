// City Dispatch, stages two and three. After handling customers by hand, the learner writes the rules the assistant
// follows for each kind of lookup result (the old "order lookup" lesson: design the error contract, not just apply it),
// watches the assistant use them on a normal day, then on the peak day: a supplier outage at rush hour with live staff-time
// and lookup-spend limits (the old "peak-shift routing desk": bounded retries, escalation with context, a clarifying
// question for look-alike orders). Every outcome comes from the same consequence() the counter uses by hand.
export * from "../../supabase/functions/_shared/dispatch-rules";
