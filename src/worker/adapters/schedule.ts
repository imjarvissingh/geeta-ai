import { maintain } from "./d1-ops.ts";

/** Hourly retention. Logs counts only; both need a person to act (docs/RUNBOOK.md). */
export async function d1Ops(_: unknown, env: { OPS: D1Database }) {
  const { disputed, overdue } = await maintain(env.OPS, Date);
  console.log(JSON.stringify({ job: "maintain", disputed, overdue }));
}
