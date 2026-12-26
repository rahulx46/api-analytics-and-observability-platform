import express from "express";
import analyticsContainer from "../Dependencies/dependencies.js";
const { analyticsController } = analyticsContainer.controllers;
import autheticate from "../../../shared/middlewares/authenticate.js";

/**
 * Defines authenticated HTTP routes for Analytics endpoint.
 */
const router = express.Router();

router.get("/stats", autheticate, (req, res, next) =>
  analyticsController.getStats(req, res, next),
);

router.get("/dashboard", autheticate, (req, res, next) =>
  analyticsController.getDashboard(req, res, next),
);

export default router;
