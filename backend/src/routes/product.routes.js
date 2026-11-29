
import { Router } from "express";

import {
  listDivisions,
  listCategories,
  listProducts,
  getProductDetails,
} from "../controllers/product.controller.js";

const router = Router();

router.get("/divisions", listDivisions);

router.get("/categories", listCategories);

router.get("/", listProducts);

router.get("/:slug", getProductDetails);

export default router;
