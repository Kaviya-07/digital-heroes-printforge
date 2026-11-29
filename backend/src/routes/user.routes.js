import { Router } from "express";

import {
  authenticate,
} from "../middleware/auth.middleware.js";

import {
  authorize,
} from "../middleware/role.middleware.js";

import validate from
  "../middleware/validate.middleware.js";

import {
  getProfile,
  updateProfile,
} from "../controllers/user.controller.js";

import {
  updateProfileSchema,
} from "../validators/user.validator.js";

import {
  listAddresses,
  addAddress,
  editAddress,
  removeAddress,
} from "../controllers/address.controller.js";

import {
  savedAddressSchema,
} from "../validators/address.validator.js";

const router = Router();

router.use(authenticate);

router.get(
  "/profile",
  getProfile
);

router.patch(
  "/profile",
  validate(updateProfileSchema),
  updateProfile
);

router.get(
  "/addresses",
  authorize("customer"),
  listAddresses
);

router.post(
  "/addresses",
  authorize("customer"),
  validate(savedAddressSchema),
  addAddress
);

router.patch(
  "/addresses/:id",
  authorize("customer"),
  validate(savedAddressSchema),
  editAddress
);

router.delete(
  "/addresses/:id",
  authorize("customer"),
  removeAddress
);

export default router;