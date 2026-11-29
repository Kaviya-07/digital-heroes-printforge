
import PDFDocument from "pdfkit";

import ApiError from "./ApiError.js";

const supportedFonts = [
  "Helvetica",
  "Helvetica-Bold",
  "Helvetica-Oblique",
  "Times-Roman",
  "Times-Bold",
  "Courier",
  "Courier-Bold",
];

export const fitText = ({

  text,
  maxWidth,
  maxHeight,
  minFontSize = 8,
  maxFontSize = 36,
  fontFamily = "Helvetica-Bold",

}) => {

  const value = String(text ?? "");

  if (
    !Number.isFinite(maxWidth) ||
    !Number.isFinite(maxHeight) ||
    !Number.isFinite(minFontSize) ||
    !Number.isFinite(maxFontSize) ||
    maxWidth <= 0 ||
    maxHeight <= 0 ||
    minFontSize <= 0 ||
    maxFontSize < minFontSize ||
    maxFontSize > 500 ||
    value.length > 2000
  ) {

    throw new ApiError(
      400,
      "Invalid text fitting configuration"
    );

  }

  if (!supportedFonts.includes(fontFamily)) {

    throw new ApiError(
      400,
      "Unsupported font family"
    );

  }

  const doc = new PDFDocument({
    autoFirstPage: false,
  });

  doc.on("data", () => {});

  try {

    doc.font(fontFamily);

    const measure = fontSize => {

      doc.fontSize(fontSize);

      const width = doc.widthOfString(value);

      const height = doc.currentLineHeight(true);

      return {
        width,
        height,
        fits:
          width <= maxWidth &&
          height <= maxHeight,
      };

    };

    // This utility supports single-line text.

    if (/[\r\n]/.test(value)) {

      return {
        text: value,
        fontSize: minFontSize,
        fits: false,
        warning: "Multiline text is not supported",
      };

    }

    const minimum = measure(minFontSize);

    if (!minimum.fits) {

      return {
        text: value,
        fontSize: minFontSize,
        measuredWidth: minimum.width,
        measuredHeight: minimum.height,
        fits: false,
        warning:
          "Text exceeds available space at minimum font size",
      };

    }

    let low = minFontSize;
    let high = maxFontSize;

    // Binary search for largest fitting font.

    for (let i = 0; i < 20; i++) {

      const middle = (low + high) / 2;

      if (measure(middle).fits) {
        low = middle;
      } else {
        high = middle;
      }

    }

    const fontSize =
      Math.floor(low * 100) / 100;

    const result = measure(fontSize);

    return {
      text: value,
      fontSize,
      measuredWidth: result.width,
      measuredHeight: result.height,
      fits: result.fits,
      warning: null,
    };

  } finally {

    doc.end();

  }

};
