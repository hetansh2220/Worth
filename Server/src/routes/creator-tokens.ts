import { Hono } from "hono";

import {
  getMyCreatorToken,
  launchMyCreatorToken,
  prepareMyCreatorToken,
  confirmMyCreatorToken,
  prepareCreatorTokenSwap,
  submitCreatorTokenSwap,
  getCreatorTokenChart,
} from "../controllers/creator-tokens.controller";
import { authMiddleware } from "../middleware/authMiddleware";
import { walletRequiredMiddleware } from "../middleware/authMiddleware";
import type { AppEnv } from "../types/app";

export const creatorTokensRoute = new Hono<AppEnv>();

creatorTokensRoute.get("/chart/:username", getCreatorTokenChart);

creatorTokensRoute.get("/me", authMiddleware, getMyCreatorToken);
creatorTokensRoute.post("/me/launch", authMiddleware, launchMyCreatorToken);
creatorTokensRoute.post("/me/prepare", authMiddleware, prepareMyCreatorToken);
creatorTokensRoute.post("/me/confirm", authMiddleware, confirmMyCreatorToken);
creatorTokensRoute.post("/swap/prepare", authMiddleware, walletRequiredMiddleware, prepareCreatorTokenSwap);
creatorTokensRoute.post("/swap/submit", authMiddleware, submitCreatorTokenSwap);
