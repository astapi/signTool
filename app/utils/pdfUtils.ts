import { PDFDocument } from "pdf-lib";

export interface SignaturePosition {
  x: number;
  y: number;
  width: number;
  height: number;
  page: number;
}

export async function addSignatureToPdf(
  pdfBytes: ArrayBuffer,
  signatureDataUrl: string,
  position: SignaturePosition
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.load(pdfBytes);
  const pages = pdfDoc.getPages();

  if (position.page < 0 || position.page >= pages.length) {
    throw new Error(`Invalid page number: ${position.page}`);
  }

  const page = pages[position.page];
  const pageHeight = page.getHeight();

  const base64Data = signatureDataUrl.split(",")[1];
  const signatureBytes = Uint8Array.from(atob(base64Data), (c) =>
    c.charCodeAt(0)
  );

  const signatureImage = await pdfDoc.embedPng(signatureBytes);

  const aspectRatio = signatureImage.width / signatureImage.height;
  let drawWidth = position.width;
  let drawHeight = position.height;

  if (drawWidth / drawHeight > aspectRatio) {
    drawWidth = drawHeight * aspectRatio;
  } else {
    drawHeight = drawWidth / aspectRatio;
  }

  page.drawImage(signatureImage, {
    x: position.x,
    y: pageHeight - position.y - drawHeight,
    width: drawWidth,
    height: drawHeight,
  });

  return pdfDoc.save();
}

export async function getPdfPageCount(pdfBytes: ArrayBuffer): Promise<number> {
  const pdfDoc = await PDFDocument.load(pdfBytes);
  return pdfDoc.getPageCount();
}

export async function getPdfPageSize(
  pdfBytes: ArrayBuffer,
  pageIndex: number
): Promise<{ width: number; height: number }> {
  const pdfDoc = await PDFDocument.load(pdfBytes);
  const pages = pdfDoc.getPages();

  if (pageIndex < 0 || pageIndex >= pages.length) {
    throw new Error(`Invalid page number: ${pageIndex}`);
  }

  const page = pages[pageIndex];
  return {
    width: page.getWidth(),
    height: page.getHeight(),
  };
}
