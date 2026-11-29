import { Router } from "express";

import {
  listTemplates,
  retrieveTemplate,
} from "../controllers/template.controller.js";

const router = Router();

router.get("/", listTemplates);

router.get("/:id", retrieveTemplate);

export default router;