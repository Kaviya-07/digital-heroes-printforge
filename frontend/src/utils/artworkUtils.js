export const EDITOR_DPI = 96;

export const FONTS = [
  "Arial",
  "Helvetica",
  "Verdana",
  "Georgia",
  "Times New Roman",
  "Courier New",
  "Trebuchet MS",
  "Tahoma",
  "Impact",
];

export function mmToPixels(mm, dpi = EDITOR_DPI) {
  return (Number(mm) / 25.4) * dpi;
}

export function pixelsToMm(px, dpi = EDITOR_DPI) {
  return (Number(px) / dpi) * 25.4;
}

export function getArtworkDimensions(
  configuration,
  bleedMm = 3,
  safeMarginMm = 3
) {
  const widthMm = Number(configuration.widthMm);
  const heightMm = Number(configuration.heightMm);

  const width = mmToPixels(widthMm);
  const height = mmToPixels(heightMm);
  const bleed = mmToPixels(bleedMm);
  const safeMargin = mmToPixels(safeMarginMm);

  return {
    widthMm,
    heightMm,
    width,
    height,
    bleed,
    safeMargin,
    totalWidth: Math.round(width + bleed * 2),
    totalHeight: Math.round(height + bleed * 2),
  };
}

export function getPrintDimensions(
  widthMm,
  heightMm,
  bleedMm = 3,
  dpi = 300
) {
  return {
    width: Math.round(
      mmToPixels(
        Number(widthMm) + Number(bleedMm) * 2,
        dpi
      )
    ),

    height: Math.round(
      mmToPixels(
        Number(heightMm) + Number(bleedMm) * 2,
        dpi
      )
    ),
  };
}

export function readImageFile(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error("Select an image."));
      return;
    }

    const allowedTypes = [
      "image/png",
      "image/jpeg",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      reject(
        new Error("Use a PNG, JPG or WebP image.")
      );
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      reject(
        new Error("Image must be below 5 MB.")
      );
      return;
    }

    const reader = new FileReader();

    reader.onload = () => resolve(reader.result);

    reader.onerror = () =>
      reject(new Error("Unable to read image."));

    reader.readAsDataURL(file);
  });
}

export function validateArtwork(canvas, dimensions) {
  const warnings = [];
  const errors = [];

  const objects = canvas.getObjects();

  if (!objects.length) {
    errors.push("Add artwork before continuing.");
  }

  const safeLeft =
    dimensions.bleed + dimensions.safeMargin;

  const safeTop =
    dimensions.bleed + dimensions.safeMargin;

  const safeRight =
    dimensions.bleed +
    dimensions.width -
    dimensions.safeMargin;

  const safeBottom =
    dimensions.bleed +
    dimensions.height -
    dimensions.safeMargin;

  objects.forEach((object, index) => {
    const bounds = object.getBoundingRect();

    const name =
      object.name || `Object ${index + 1}`;

    if (
      bounds.left < 0 ||
      bounds.top < 0 ||
      bounds.left + bounds.width >
        dimensions.totalWidth ||
      bounds.top + bounds.height >
        dimensions.totalHeight
    ) {
      errors.push(
        `${name} extends outside the artwork area.`
      );
    }

    if (
      object.type.toLowerCase().includes("text") &&
      (
        bounds.left < safeLeft ||
        bounds.top < safeTop ||
        bounds.left + bounds.width > safeRight ||
        bounds.top + bounds.height > safeBottom
      )
    ) {
      warnings.push(
        `${name} extends outside the safe margin.`
      );
    }

    if (object.type.toLowerCase() === "image") {
      const effectiveDpi = Math.min(
        EDITOR_DPI / Math.abs(object.scaleX || 1),
        EDITOR_DPI / Math.abs(object.scaleY || 1)
      );

      if (effectiveDpi < 300) {
        warnings.push(
          `${name} may have insufficient print resolution.`
        );
      }
    }
  });

  return {
    errors,
    warnings,
    isValid: errors.length === 0,
  };
}