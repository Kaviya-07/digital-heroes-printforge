import PDFDocument from "pdfkit";

export async function rasterPdf(png, dimensions) {
  const doc = new PDFDocument({ autoFirstPage: false, compress: true });
  const chunks = [];
  const done = new Promise((resolve, reject) => { doc.on("data", chunk => chunks.push(chunk)); doc.on("end", () => resolve(Buffer.concat(chunks))); doc.on("error", reject); });
  doc.addPage({ size: [dimensions.pageWidthPt, dimensions.pageHeightPt], margin: 0 });
  doc.image(png, 0, 0, { width: dimensions.pageWidthPt, height: dimensions.pageHeightPt });
  doc.page.dictionary.data.TrimBox = dimensions.trimBoxPt;
  doc.page.dictionary.data.BleedBox = [0, 0, dimensions.pageWidthPt, dimensions.pageHeightPt];
  doc.end();
  return done;
}
