import express from "express";
import cors from "cors";
import emailRoutes from "./modules/email/email.routes.js";

const app = express();

/* ✅ CORS — MUST be before routes */
app.use(
  cors({
    origin: "http://localhost:3000",
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json());

app.use("/api/email", emailRoutes);

app.get("/", (req, res) => {
  res.send("Backend Running");
});

export default app;
