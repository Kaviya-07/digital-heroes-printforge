
import Stripe from "stripe";
import "dotenv/config";
import ApiError from "../utils/ApiError.js";

let stripeClient;

export const getStripe = () => {
  const key = process.env.STRIPE_SECRET_KEY;

  if (!key || !key.startsWith("sk_test_")) {
    throw new ApiError(
      503,
      "Stripe test payment is not configured"
    );
  }

  if (!stripeClient) {
    stripeClient = new Stripe(key);
  }

  return stripeClient;
};
