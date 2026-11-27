import worker from "./_core.mjs";
import { makeEnv } from "./_env.mjs";

export default async () => {
  await worker.scheduled({}, makeEnv(), {});
  return new Response("ok");
};

export const config = { schedule: "*/5 * * * *" };
