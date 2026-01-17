// src/index.ts
import app from "./app.js";

const PORT = 4000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});

