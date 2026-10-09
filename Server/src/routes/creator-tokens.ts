import { Hono } from "hono";

import {
  getMyCreatorToken,
  launchMyCreatorToken,
  prepareMyCreatorToken,
  confirmMyCreatorToken,
} from "../controllers/creator-tokens.controller";
import { authMiddleware } from "../middleware/authMiddleware";
import type { AppEnv } from "../types/app";

export const creatorTokensRoute = new Hono<AppEnv>();

creatorTokensRoute.get("/me", authMiddleware, getMyCreatorToken);
creatorTokensRoute.post("/me/launch", authMiddleware, launchMyCreatorToken);
creatorTokensRoute.post("/me/prepare", authMiddleware, prepareMyCreatorToken);
creatorTokensRoute.post("/me/confirm", authMiddleware, confirmMyCreatorToken);
