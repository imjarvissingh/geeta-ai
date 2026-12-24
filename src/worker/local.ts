/** LOCAL ENTRY. Mock providers and synthetic data. Answers only on this machine, so it is useless if ever deployed. */
import { createFakeBotCheck, createFakes, SYNTHETIC_PROFILES } from "./adapters/fakes.ts";
import { d1Ops } from "./adapters/schedule.ts";
import { syntheticScreen } from "./adapters/synthetic-screen.ts";
import { createApp } from "./api/app.ts";
import { TIMING } from "./chat/deadline.ts";
import { CORPUS, type Env } from "./config.ts";
import { CAPS } from "./guard/cost.ts";

const botCheck = createFakeBotCheck();
const app = createApp<Env>((env) => ({
  ...CORPUS,
  corpusDb: env.CORPUS,
  opsDb: env.OPS,
  addressLimit: env.ADDRESS_LIMIT,
  sessionKey: env.SESSION_KEY,
  screen: syntheticScreen,
  providers: createFakes,
  profiles: SYNTHETIC_PROFILES,
  botCheck,
  allowSynthetic: true,
  caps: CAPS,
  timing: TIMING,
  clock: Date,
}));
const LOOPBACK = new Set(["localhost", "127.0.0.1", "[::1]"]);

export default {
  fetch(request, env, ctx) {
    if (!LOOPBACK.has(new URL(request.url).hostname)) return new Response("Local build", { status: 421 });
    return app.fetch(request, env, ctx);
  },
  scheduled: d1Ops,
} satisfies ExportedHandler<Env>;
