import express from "express";
import type { Router } from "express";
import { getAnalytics } from "../controllers/analytics.controller.js";

export const analyticsRouter: Router = express.Router();

analyticsRouter.get(`/`, getAnalytics);
