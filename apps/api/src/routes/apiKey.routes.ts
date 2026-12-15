import express, { Router } from "express";
import { createApiKey } from "../controllers/apiKey.controller.js";

const apiKeyRouter: Router = express.Router();

apiKeyRouter.post(`/`, createApiKey);

export default apiKeyRouter;
