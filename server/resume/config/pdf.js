import { PDFParse } from "pdf-parse";
export default async function extractText(data) {
  const pdf = new PDFParse({ data });
  try {
    const result = await pdf.getText();
    return result.text.replace(/^--\s*\d+\s+of\s+\d+\s*--$/gm, "").trim();
  } finally {
    await pdf.destroy();
  }
}
