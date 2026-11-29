
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

import env from "./config/env.js";
import { supabaseAdmin } from "./config/supabase.js";

import authRoutes from "./routes/auth.routes.js";
import userRoutes from "./routes/user.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import productRoutes from "./routes/product.routes.js";
import pricingRoutes from "./routes/pricing.routes.js";
import designRoutes from "./routes/design.routes.js";
import templateRoutes from "./routes/template.routes.js";
import artworkRoutes from "./routes/artwork.routes.js";
import cartRoutes from "./routes/cart.routes.js";
import quoteRoutes from "./routes/quote.routes.js";
import orderRoutes from "./routes/order.routes.js";
import paymentRoutes from "./routes/payment.routes.js";
import invoiceRoutes from "./routes/invoice.routes.js";
import variableDataRoutes from "./routes/variableData.routes.js";
import adminCatalogueRoutes from "./routes/adminCatalogue.routes.js";
import adminSalesRoutes from "./routes/adminSales.routes.js";
import {
  stripeWebhook,
} from "./controllers/payment.controller.js";
import proofRoutes from "./routes/proof.routes.js";
import adminTemplateGalleryRoutes from "./routes/adminTemplateGallery.routes.js";
import galleryRoutes from "./routes/gallery.routes.js";
import adminProofRoutes from "./routes/adminProof.routes.js";
import adminVariableDataRoutes from "./routes/adminVariableData.routes.js";
import adminProductionRoutes from "./routes/adminProduction.routes.js";

import {
  notFound,
  errorHandler,
} from "./middleware/error.middleware.js";

const app = express();

// ==========================================
// SECURITY MIDDLEWARE
// ==========================================

app.disable("x-powered-by");

app.use(helmet());

app.use(
  cors({
    origin: env.FRONTEND_URL,
    credentials: false,
    methods: [
      "GET",
      "POST",
      "PUT",
      "PATCH",
      "DELETE",
      "OPTIONS",
    ],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
    ],
  })
);

// ==========================================
// REQUEST PARSING
// ==========================================

// Stripe webhook must receive the raw body.

app.post(
  "/api/payments/webhook",
  express.raw({
    type: "application/json",
    limit: "1mb",
  }),
  stripeWebhook
);

// Normal JSON parsing for other APIs.

app.use(express.json({ limit: "1mb" }));
app.use(
  express.urlencoded({
    extended: true,
    limit: "1mb",
  })
);

// ==========================================
// GLOBAL RATE LIMIT
// ==========================================

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 500,
  standardHeaders: true,
  legacyHeaders: false,

  message: {
    statusCode: 429,
    success: false,
    message: "Too many API requests",
    errors: [],
  },
});

app.use("/api", apiLimiter);

// Prevent sensitive API responses from being cached.

app.use("/api", (req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

// ==========================================
// ROOT ROUTE
// ==========================================

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Welcome to PrintForge API",
  });
});

// ==========================================
// HEALTH CHECK
// ==========================================

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "PrintForge API is running",
    environment: env.NODE_ENV,
    timestamp: new Date().toISOString(),
  });
});

// ==========================================
// DATABASE HEALTH CHECK
// ==========================================

app.get("/api/health/database", async (req, res) => {
  try {
    const { error } = await supabaseAdmin
      .from("products")
      .select("id")
      .limit(1)

    if (error) {
      throw error;
    }

    return res.status(200).json({
      success: true,
      database: "Supabase PostgreSQL",
      status: "connected",
      message: "Database connection successful",
    });
  } catch (error) {
    console.error("Database connection check failed");

    return res.status(503).json({
      success: false,
      database: "Supabase PostgreSQL",
      status: "disconnected",
      message: "Database connection failed",
    });
  }
});

// ==========================================
// APPLICATION ROUTES
// ==========================================

app.use("/api/auth", authRoutes);

app.use("/api/users", userRoutes);

app.use("/api/admin", adminRoutes);
app.use("/api/admin", adminTemplateGalleryRoutes);
app.use("/api/admin/proofs", adminProofRoutes);
app.use("/api/admin/variable-data", adminVariableDataRoutes);
app.use("/api/admin/production", adminProductionRoutes);
app.use("/api/gallery", galleryRoutes);

app.use("/api/products", productRoutes);

app.use("/api/pricing", pricingRoutes);

app.use("/api/templates", templateRoutes);

app.use("/api/designs", designRoutes);

app.use("/api/artwork", artworkRoutes);

app.use("/api/cart", cartRoutes);

app.use("/api/quotes", quoteRoutes);

app.use("/api/orders", orderRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/invoices", invoiceRoutes);

app.use("/api/proofs", proofRoutes);
app.use("/api/variable-data", variableDataRoutes);
app.use("/api/admin/catalogue", adminCatalogueRoutes);
app.use("/api/admin/sales", adminSalesRoutes);


// Future modules:
// app.use("/api/cart", cartRoutes);
// app.use("/api/orders", orderRoutes);
// app.use("/api/payments", paymentRoutes);
// app.use("/api/proofs", proofRoutes);
// app.use("/api/production", productionRoutes);

// ==========================================
// ERROR HANDLING
// ==========================================

app.use(notFound);

app.use(errorHandler);

export default app;
