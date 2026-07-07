import { env } from "./env.js";
import app from "./app.js";

app.listen(env.port, "0.0.0.0", () => {
  console.log(`Server running on port ${env.port}`);
});
