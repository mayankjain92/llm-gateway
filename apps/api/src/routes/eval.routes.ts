import express, { Router } from "express";
import {
  getEvalById,
  listEvals,
  runEval,
} from "../controllers/eval.controller.js";
import { ipRateLimit } from "../middlewares/rateLimit.middleware.js";

export const evalRouter: Router = express.Router();

evalRouter.post(`/run`, ipRateLimit(5, 3600), runEval);
evalRouter.get(`/`, listEvals);
evalRouter.get(`/:id`, getEvalById);
