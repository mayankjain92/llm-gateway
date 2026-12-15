import express, { Router } from "express";
import {
  createApiKey,
  deleteApiKey,
  listApiKeys,
  updateApiKeys,
} from "../controllers/apiKey.controller.js";

const apiKeyRouter: Router = express.Router();

apiKeyRouter.get(`/`, listApiKeys);
apiKeyRouter.post(`/`, createApiKey);
apiKeyRouter.patch(`/:id`, updateApiKeys);
apiKeyRouter.delete(`/:id`, deleteApiKey);

export default apiKeyRouter;
