import worker from "./_core.mjs";
import { makeEnv } from "./_env.mjs";

export default async (req) => {
  return worker.fetch(req, makeEnv(), {});
};
