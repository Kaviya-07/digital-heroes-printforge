import ApiError from "../../utils/ApiError.js";

function fail(message, field = "TEXT_FIT_FAILED") { throw new ApiError(422, message, [{ field, message }]); }

function textLayout(context, text, width, fontSize, lineHeight, charSpacing) {
  const lines = [];
  for (const paragraph of String(text).split(/\r?\n/)) {
    const words = paragraph.split(/\s+/u).filter(Boolean);
    if (!words.length) { lines.push(""); continue; }
    let line = "";
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      const widthWithSpacing = context.measureText(candidate).width + Math.max(0, [...candidate].length - 1) * charSpacing;
      if (line && widthWithSpacing > width) { lines.push(line); line = word; }
      else line = candidate;
      if (!line || context.measureText(line).width + Math.max(0, [...line].length - 1) * charSpacing > width) {
        let segment = "";
        for (const character of [...line]) {
          const next = segment + character;
          if (segment && context.measureText(next).width + Math.max(0, [...next].length - 1) * charSpacing > width) { lines.push(segment); segment = character; }
          else segment = next;
        }
        line = segment;
      }
    }
    if (line) lines.push(line);
  }
  return { lines, height: Math.max(1, lines.length) * fontSize * lineHeight };
}

export async function applyVariablePlaceholders(editorJson, fields, mergedData) {
  const { createCanvas } = await import("canvas");
  const json = structuredClone(editorJson);
  const objects = [];
  const visit = list => { for (const item of list || []) { objects.push(item); if (Array.isArray(item.objects)) visit(item.objects); } };
  visit(json.objects);
  const metadata = [];
  for (const field of fields) {
    const target = objects.find(object => object.id === field.canvas_object_id || object.placeholderKey === field.field_key);
    const raw = mergedData?.[field.field_key];
    const value = raw == null ? String(field.default_value ?? "") : String(raw);
    if (!target || !["text", "textbox", "i-text"].includes(target.type)) {
      fail(`Placeholder “${field.field_key}” must match an existing supported text object`, "REQUIRED_PLACEHOLDER_MISSING");
    }
    if (field.is_required && !value.trim()) fail(`Required CSV value for “${field.field_key}” is empty`, "REQUIRED_PLACEHOLDER_MISSING");
    if (field.maximum_length && [...value].length > field.maximum_length) fail(`CSV value for “${field.field_key}” exceeds ${field.maximum_length} characters`, "REQUIRED_PLACEHOLDER_MISSING");
    if (field.field_type === "image" && value) fail(`Image placeholder “${field.field_key}” is not supported by this production renderer`, "UNSUPPORTED_PLACEHOLDER_TYPE");
    if (field.field_type === "number" && value && !/^-?\d+(?:\.\d+)?$/.test(value)) fail(`CSV value for “${field.field_key}” is not a valid number`, "REQUIRED_PLACEHOLDER_MISSING");
    if (value.includes("\n") && target.type !== "textbox") fail(`Placeholder “${field.field_key}” contains line breaks but is not a textbox`, "TEXT_FIT_FAILED");

    const originalSize = Number(target.fontSize || 24);
    const minSize = Number(field.minimum_font_size || originalSize);
    const maxSize = Math.min(Number(field.maximum_font_size || originalSize), originalSize);
    const width = Number(target.width) * Number(target.scaleX || 1);
    const height = Number(target.height) * Number(target.scaleY || 1);
    if (![originalSize, minSize, maxSize, width, height].every(Number.isFinite) || width <= 0 || height <= 0 || minSize <= 0 || maxSize < minSize) fail(`Placeholder geometry for “${field.field_key}” is invalid`, "INVALID_OBJECT_TRANSFORM");
    const context = createCanvas(1, 1).getContext("2d");
    const family = String(target.fontFamily || "Arial").replace(/["\\]/g, "");
    const weight = String(target.fontWeight || "normal").replace(/[^a-zA-Z0-9 ]/g, "");
    const style = String(target.fontStyle || "normal").replace(/[^a-zA-Z0-9 ]/g, "");
    const lineHeight = Math.max(0.5, Math.min(4, Number(target.lineHeight || 1.16)));
    const charSpacing = Math.max(0, Number(target.charSpacing || 0) / 1000 * originalSize);
    const measure = size => { context.font = `${style} ${weight} ${size}px "${family}"`; return textLayout(context, value, width, size, lineHeight, charSpacing); };
    let low = minSize, high = maxSize, best = null;
    for (let i = 0; i < 18; i++) {
      const mid = (low + high) / 2;
      const result = measure(mid);
      if (result.height <= height + 0.5) { best = { size: mid, ...result }; low = mid; } else high = mid;
    }
    if (!field.auto_fit) { const result = measure(originalSize); best = result.height <= height + 0.5 ? { size: originalSize, ...result } : null; }
    if (!best || best.size < minSize - 0.05) fail(`CSV text for “${field.field_key}” does not fit its approved placeholder box at the minimum font size`, "TEXT_FIT_FAILED");
    target.text = value;
    target.fontSize = Math.floor(best.size * 100) / 100;
    metadata.push({ fieldKey: field.field_key, originalFontSize: originalSize, finalFontSize: target.fontSize, fitted: target.fontSize < originalSize, lineCount: best.lines.length, status: "fit" });
  }
  return { editorJson: json, fittingMetadata: metadata };
}
