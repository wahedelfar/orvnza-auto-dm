import worker from "./_core.mjs";
import { makeEnv } from "./_env.mjs";

export default async () => {
  let done;
  await worker.scheduled({}, makeEnv(), {
    waitUntil: (p) => { done = p; },
  });
  if (done) await done;
  return new Response("ok");
};

export const config = { schedule: "*/5 * * * *" };
