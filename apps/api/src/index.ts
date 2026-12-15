import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import apiKeyRouter from "./routes/apiKey.routes.js";
import { errorHandler } from "./middlewares/error.middleware.js";
import { connectDb } from "./configs/db.js";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

app.use(connectDb);

app.use(`/api/keys`, apiKeyRouter);

app.use(errorHandler);

const PORT = process.env.PORT ?? 5000;
// const BACKEND_URL = process.env.BACKEND_URL;

app.listen(PORT, () => {
  console.log(`server is listening on the port : ${PORT}`);
});
