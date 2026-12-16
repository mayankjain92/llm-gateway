import express, { Router } from "express";
import { listEvals, runEval } from "../controllers/eval.controller.js";

export const evalRouter: Router = express.Router();

evalRouter.post(`/run`, runEval);
evalRouter.get(`/`, listEvals);
