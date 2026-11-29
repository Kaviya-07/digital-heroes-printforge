
import Decimal from "decimal.js";

import { getStripe } from "../config/stripe.js";
import { supabaseAdmin } from "../config/supabase.js";

import {
  getOwnedOrder,
} from "../repositories/order.repository.js";

import ApiError from "../utils/ApiError.js";

const checkError = error => {
  if (error) {
    console.error(
      "Payment database error:",
      error.code
    );

    throw new ApiError(
      500,
      "Payment operation failed"
    );
  }
};

// ==========================================
// CREATE STRIPE CHECKOUT SESSION
// ==========================================

export const createCheckoutSession = async (
  userId,
  orderId
) => {
  const stripe = getStripe();

  const order = await getOwnedOrder(
    userId,
    orderId
  );

  if (
    order.payment_status === "paid" ||
    order.status !== "order"
  ) {
    throw new ApiError(
      409,
      "Order is not payable"
    );
  }

  const { data: payment, error } =
    await supabaseAdmin.rpc(
      "reserve_order_payment",
      {
        p_user_id: userId,
        p_order_id: orderId,
      }
    );

  if (error?.code === "P0001") {
    throw new ApiError(
      409,
      "Payment cannot be initiated"
    );
  }

  checkError(error);

  // Reuse an existing checkout session.

  if (payment.checkout_session_id) {
    const existing =
      await stripe.checkout.sessions.retrieve(
        payment.checkout_session_id
      );

    if (existing.status === "open") {
      return {
        orderId,
        paymentId: payment.id,
        sessionId: existing.id,
        checkoutUrl: existing.url,
      };
    }

    if (existing.status === "complete") {
      throw new ApiError(
        409,
        "Payment confirmation is pending"
      );
    }

    if (existing.status === "expired") {
      const { error: expireError } =
        await supabaseAdmin.rpc(
          "expire_stripe_payment",
          {
            p_payment_id: payment.id,
            p_order_id: orderId,
            p_session_id: existing.id,
          }
        );

      checkError(expireError);

      throw new ApiError(
        409,
        "Payment session expired. Please retry."
      );
    }
  }

  const amountInPence = new Decimal(
    payment.amount
  ).times(100).toNumber();

  if (
    !Number.isSafeInteger(amountInPence) ||
    amountInPence <= 0 ||
    payment.currency !== "GBP"
  ) {
    throw new ApiError(
      400,
      "Invalid payment amount or currency"
    );
  }

  const frontendUrl =
    process.env.FRONTEND_URL.replace(/\/$/, "");

  const session =
    await stripe.checkout.sessions.create(
      {
        mode: "payment",

        payment_method_types: ["card"],

        client_reference_id: order.id,

        line_items: [
          {
            price_data: {
              currency: "gbp",

              product_data: {
                name:
                  `PrintForge Order ${order.order_number}`,
              },

              unit_amount: amountInPence,
            },

            quantity: 1,
          },
        ],

        metadata: {
          orderId: order.id,
          paymentId: payment.id,
        },

        payment_intent_data: {
          metadata: {
            orderId: order.id,
            paymentId: payment.id,
          },
        },

        success_url:
          `${frontendUrl}/payment/success` +
          `?orderId=${order.id}` +
          "&session_id={CHECKOUT_SESSION_ID}",

        cancel_url:
          `${frontendUrl}/payment/cancel` +
          `?orderId=${order.id}`,
      },

      {
        idempotencyKey:
          payment.idempotency_key,
      }
    );

  const { error: updateError } =
    await supabaseAdmin
      .from("payments")
      .update({
        checkout_session_id: session.id,
      })
      .eq("id", payment.id)
      .eq("order_id", order.id);

  checkError(updateError);

  return {
    orderId: order.id,
    paymentId: payment.id,
    sessionId: session.id,
    checkoutUrl: session.url,
  };
};

// ==========================================
// GET PAYMENT STATUS
// ==========================================

export const retrievePaymentStatus = async (
  userId,
  orderId
) => {
  const order = await getOwnedOrder(
    userId,
    orderId
  );

  return {
    orderId: order.id,
    orderNumber: order.order_number,
    paymentStatus: order.payment_status,
    orderStatus: order.status,
    totalAmount: order.total_amount,
    currency: order.currency,
  };
};

// ==========================================
// VERIFY AND PROCESS STRIPE WEBHOOK
// ==========================================

export const processStripeWebhook = async (
  rawBody,
  signature
) => {
  const stripe = getStripe();

  const webhookSecret =
    process.env.STRIPE_WEBHOOK_SECRET;

  if (!webhookSecret) {
    throw new ApiError(
      503,
      "Stripe webhook is not configured"
    );
  }

  let event;

  try {
    event = stripe.webhooks.constructEvent(
      rawBody,
      signature,
      webhookSecret
    );
  } catch {
    throw new ApiError(
      400,
      "Invalid webhook signature"
    );
  }

  if (event.livemode) {
    throw new ApiError(
      400,
      "Live payments are not supported"
    );
  }

  const supportedEvents = [
    "checkout.session.completed",
    "checkout.session.async_payment_succeeded",
    "checkout.session.expired",
  ];

  if (!supportedEvents.includes(event.type)) {
    return {
      received: true,
      ignored: true,
    };
  }

  const session = event.data.object;

  const orderId =
    session.metadata?.orderId;

  const paymentId =
    session.metadata?.paymentId;

  if (!orderId || !paymentId) {
    return {
      received: true,
      ignored: true,
    };
  }

  if (
    event.type === "checkout.session.expired"
  ) {
    const { error } =
      await supabaseAdmin.rpc(
        "expire_stripe_payment",
        {
          p_payment_id: paymentId,
          p_order_id: orderId,
          p_session_id: session.id,
        }
      );

    checkError(error);

    return { received: true };
  }

  if (
    session.payment_status !== "paid" ||
    session.mode !== "payment"
  ) {
    return {
      received: true,
      awaitingPayment: true,
    };
  }

  if (
    typeof session.payment_intent !== "string" ||
    !Number.isSafeInteger(session.amount_total) ||
    !session.currency
  ) {
    throw new ApiError(
      400,
      "Invalid payment information"
    );
  }

  const amount = new Decimal(
    session.amount_total
  ).dividedBy(100).toFixed(2);

  const { data, error } =
    await supabaseAdmin.rpc(
      "confirm_stripe_payment",
      {
        p_event_id: event.id,

        p_event_type: event.type,

        p_payment_id: paymentId,

        p_order_id: orderId,

        p_session_id: session.id,

        p_provider_payment_id:
          session.payment_intent,

        p_amount: amount,

        p_currency:
          session.currency.toUpperCase(),
      }
    );

  checkError(error);

  return {
    received: true,
    result: data,
  };
};
