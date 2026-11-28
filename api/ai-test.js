import worker from "./_engine.js";
import { makeEnv } from "./_env.js";
import { adapt } from "./_adapter.js";

export default adapt((req) => worker.fetch(req, makeEnv(), {}), "/ai-test");
