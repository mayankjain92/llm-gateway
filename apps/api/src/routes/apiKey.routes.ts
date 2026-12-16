import express, { Router } from "express";
import {
  createApiKey,
  deleteApiKey,
  listApiKeys,
  updateApiKeys,
} from "../controllers/apiKey.controller.js";
import { ipRateLimit } from "../middlewares/rateLimit.middleware.js";

const apiKeyRouter: Router = express.Router();

apiKeyRouter.get(`/`, listApiKeys);
apiKeyRouter.post(`/`, ipRateLimit(10, 3600), createApiKey);
apiKeyRouter.patch(`/:id`, updateApiKeys);
apiKeyRouter.delete(`/:id`, deleteApiKey);

export default apiKeyRouter;
