import express from "express";
import cors from "cors";
import emailRoutes from "./modules/email/email.routes.js";

const app = express();

// Allowed frontend origins — comma-separated FRONTEND_URL, defaults to local dev.
const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:3000")
  .split(",")
  .map((o) => o.trim());

/* ✅ CORS — MUST be before routes */
app.use(
  cors({
    origin: allowedOrigins,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json());

app.use("/api/email", emailRoutes);

app.get("/", (_req, res) => {
  res.send("Backend Running");
});

export default app;
