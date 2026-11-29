
import PDFDocument from "pdfkit";

import { supabaseAdmin } from "../config/supabase.js";

import {
  getOwnedOrder,
} from "../repositories/order.repository.js";

import {
  createSignedUrl,
} from "./storage.service.js";

import ApiError from "../utils/ApiError.js";

const money = value =>
  `GBP ${Number(value).toFixed(2)}`;

const generateInvoicePDF = (
  invoice,
  order
) => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margin: 45,
    });

    const chunks = [];

    doc.on("data", chunk => {
      chunks.push(chunk);
    });

    doc.on("end", () => {
      resolve(Buffer.concat(chunks));
    });

    doc.on("error", reject);

    // HEADER

    doc
      .font("Helvetica-Bold")
      .fontSize(28)
      .fillColor("#183B35")
      .text("PrintForge.");

    doc
      .font("Helvetica")
      .fontSize(10)
      .fillColor("#555555")
      .text("Custom Print Solutions");

    doc.moveDown();

    doc
      .font("Helvetica-Bold")
      .fontSize(22)
      .fillColor("#183B35")
      .text("DEMO INVOICE");

    doc
      .font("Helvetica")
      .fontSize(10)
      .fillColor("#222222")
      .text(
        `Invoice: ${invoice.invoice_number}`
      )
      .text(
        `Order: ${order.order_number}`
      )
      .text(
        `Date: ${
          new Date(invoice.issued_at)
            .toISOString()
            .slice(0, 10)
        }`
      )
      .text("Payment status: PAID");

    doc.moveDown();

    // BILLING INFORMATION

    const billing =
      invoice.billing_snapshot ?? {};

    doc
      .font("Helvetica-Bold")
      .fontSize(12)
      .text("Bill To");

    doc
      .font("Helvetica")
      .fontSize(10);

    [
      billing.recipient_name,
      billing.company_name,
      billing.address_line_1,
      billing.address_line_2,
      billing.city,
      billing.postal_code,
      billing.country,
      billing.email,
    ].filter(Boolean).forEach(line => {
      doc.text(String(line));
    });

    doc.moveDown(2);

    // PRODUCT DETAILS

    for (const item of order.order_items) {
      if (doc.y > 650) {
        doc.addPage();
      }

      doc
        .font("Helvetica-Bold")
        .fontSize(11)
        .fillColor("#183B35")
        .text(item.product_name);

      doc
        .font("Helvetica")
        .fontSize(10)
        .fillColor("#222222")
        .text(
          `${item.width_mm} x ${item.height_mm} mm`
        )
        .text(
          `Material: ${item.material_name ?? "-"}`
        )
        .text(
          `Quantity: ${item.quantity}`
        )
        .text(
          `Unit price: ${money(item.unit_price)}`
        )
        .text(
          `Discount: ${money(item.discount_amount)}`
        )
        .text(
          `VAT: ${money(item.tax_amount)}`
        )
        .text(
          `Line total: ${money(item.total_amount)}`,
          { align: "right" }
        );

      doc.moveDown();

      doc
        .moveTo(45, doc.y)
        .lineTo(550, doc.y)
        .strokeColor("#DDDDDD")
        .stroke();

      doc.moveDown();
    }

    // INVOICE SUMMARY

    if (doc.y > 570) {
      doc.addPage();
    }

    const summary = [
      ["Subtotal", order.subtotal],
      ["Discount", order.discount_amount],
      ["Setup fees", order.setup_amount],
      [
        "Minimum order adjustment",
        order.minimum_order_adjustment
      ],
      ["Shipping", order.shipping_amount],
      ["Net amount", invoice.net_amount],
      ["VAT", invoice.tax_amount],
    ];

    doc
      .font("Helvetica")
      .fontSize(10);

    summary.forEach(([label, amount]) => {
      doc.text(
        `${label}: ${money(amount)}`,
        { align: "right" }
      );
    });

    doc.moveDown();

    doc
      .font("Helvetica-Bold")
      .fontSize(16)
      .fillColor("#183B35")
      .text(
        `TOTAL: ${money(invoice.total_amount)}`,
        { align: "right" }
      );

    doc.moveDown(2);

    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor("#666666")
      .text(
        "Test-mode invoice. Not a statutory tax invoice.",
        { align: "center" }
      );

    doc.end();
  });
};

// ==========================================
// GET CUSTOMER INVOICE
// ==========================================

export const retrieveInvoice = async (
  userId,
  orderId
) => {
  const order = await getOwnedOrder(
    userId,
    orderId
  );

  if (order.payment_status !== "paid") {
    throw new ApiError(
      409,
      "Invoice is unavailable until payment is confirmed"
    );
  }

  const { data: invoice, error } =
    await supabaseAdmin
      .from("invoices")
      .select("*")
      .eq("order_id", orderId)
      .maybeSingle();

  if (error) {
    throw new ApiError(
      500,
      "Unable to retrieve invoice"
    );
  }

  if (!invoice) {
    throw new ApiError(
      404,
      "Invoice not found"
    );
  }

  return { invoice, order };
};

// ==========================================
// GENERATE AND DOWNLOAD INVOICE
// ==========================================

export const downloadInvoice = async (
  userId,
  orderId
) => {
  const { invoice, order } =
    await retrieveInvoice(
      userId,
      orderId
    );

  let storagePath = invoice.storage_path;

  if (!storagePath) {
    storagePath =
      `${order.order_number}/` +
      `${invoice.invoice_number}.pdf`;

    const buffer = await generateInvoicePDF(
      invoice,
      order
    );

    const { error } =
      await supabaseAdmin.storage
        .from("invoices")
        .upload(storagePath, buffer, {
          contentType: "application/pdf",
          upsert: false,
        });

    if (error) {
      // Another request may have generated it.
      // Verify that the expected object exists.

      const folder = order.order_number;

      const { data: files, error: listError } =
        await supabaseAdmin.storage
          .from("invoices")
          .list(folder, {
            search:
              `${invoice.invoice_number}.pdf`,
          });

      const exists = files?.some(
        file =>
          file.name ===
          `${invoice.invoice_number}.pdf`
      );

      if (listError || !exists) {
        throw new ApiError(
          500,
          "Unable to store invoice"
        );
      }
    }

    const { error: updateError } =
      await supabaseAdmin
        .from("invoices")
        .update({
          storage_path: storagePath,
        })
        .eq("id", invoice.id);

    if (updateError) {
      throw new ApiError(
        500,
        "Unable to save invoice location"
      );
    }
  }

  const downloadUrl = await createSignedUrl(
    "invoices",
    storagePath,
    300
  );

  return {
    invoiceNumber: invoice.invoice_number,
    downloadUrl,
    expiresIn: 300,
  };
};
