import express, { Router } from "express";
import { requireApiKey } from "../middlewares/auth.middleware.js";
import { rateLimit } from "../middlewares/rateLimit.middleware.js";
import { handleChat } from "../controllers/chat.controller.js";

const chatRouter: Router = express.Router();

chatRouter.post(`/chat`, requireApiKey, rateLimit, handleChat);

export default chatRouter;
