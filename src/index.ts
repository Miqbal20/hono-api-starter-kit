import { app } from "./app.js";
import { env } from "./config/env.js";

console.log(`Server listening on http://localhost:${env.PORT}`);

export default {
  fetch: app.fetch,
  port: env.PORT,
};
