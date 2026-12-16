import "dotenv/config";
import express from "express";
import cors from "cors";
import apiKeyRouter from "./routes/apiKey.routes.js";
import { errorHandler } from "./middlewares/error.middleware.js";
import { pool } from "./configs/db.js";
import chatRouter from "./routes/chat.routes.js";
import { evalRouter } from "./routes/eval.routes.js";
import { analyticsRouter } from "./routes/analytics.routes.js";

const app = express();

app.set("trust proxy", 1);
app.use(
  cors({
    exposedHeaders: ["X-Cache", "X-Latency-Ms", "X-RateLimit-Remaining"],
  }),
);
app.use(express.json());

await pool.query("SELECT 1");
console.log("[postgres] connected");

app.use(`/api/keys`, apiKeyRouter);
app.use("/v1", chatRouter);
app.use(`/api/evals`, evalRouter);
app.use(`/api/analytics`, analyticsRouter);

app.use(errorHandler);

const PORT = process.env.PORT ?? 5000;
// const BACKEND_URL = process.env.BACKEND_URL;

app.listen(PORT, () => {
  console.log(`server is listening on the port : ${PORT}`);
});
