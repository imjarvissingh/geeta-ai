/**
 * Release entry. No safety screen, provider, cost profile, bot check or corpus is approved, so chat is paused and
 * verse routes are closed. Mock code is not reachable from here; a test checks the built bundle. Activation needs a separate approval.
 */
import { d1Ops } from "./adapters/schedule.ts";
import { createApp } from "./api/app.ts";
import { TIMING } from "./chat/deadline.ts";
import { CORPUS, type Env } from "./config.ts";
import { CAPS } from "./guard/cost.ts";

const app = createApp<Env>((env) => ({
  ...CORPUS,
  corpusDb: env.CORPUS,
  opsDb: env.OPS,
  addressLimit: env.ADDRESS_LIMIT,
  sessionKey: env.SESSION_KEY,
  screen: null,
  providers: null,
  profiles: null,
  botCheck: null,
  allowSynthetic: false,
  caps: CAPS,
  timing: TIMING,
  clock: Date,
}));
export default { fetch: app.fetch, scheduled: d1Ops } satisfies ExportedHandler<Env>;
