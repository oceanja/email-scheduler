import express from "express";
import emailRoutes from "./modules/email/email.routes.js";

const app = express();

app.use(express.json());

app.use("/api/email", emailRoutes);

app.get("/", (req, res) => {
  res.send(" Backend Running");
});

export default app;
