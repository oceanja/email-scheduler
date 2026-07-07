/**
 * Combined entrypoint: runs the Express API AND the BullMQ worker in a single
 * process. Convenient for single-service deployments (one dyno/instance).
 * For separate scaling, use `npm run start` + `npm run start:worker` instead.
 */
import { env } from "./env.js";
import app from "./app.js";
import "./queue/email.worker.js"; // side-effect: starts the worker

app.listen(env.port, "0.0.0.0", () => {
  console.log(`Server + worker running on port ${env.port}`);
});
