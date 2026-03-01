import PDFDocument from 'pdfkit';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';

const s3 = new S3Client({});

const FONT_SIZE = 11;
const LINE_HEIGHT = 1.4;
const MARGIN = 72;
const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;

export async function generateCorrectedPdf(
  correctedText: string,
  s3Bucket: string,
  s3Key: string,
): Promise<void> {
  const buffer = await buildPdfBuffer(correctedText);

  await s3.send(
    new PutObjectCommand({
      Bucket: s3Bucket,
      Key: s3Key,
      Body: buffer,
      ContentType: 'application/pdf',
    }),
  );
}

function buildPdfBuffer(text: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margins: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN },
      info: {
        Title: 'Documento Corrigido - Fiscaliza',
        Creator: 'Fiscaliza AI Review',
      },
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const contentWidth = PAGE_WIDTH - MARGIN * 2;

    const paragraphs = text.split(/\n{2,}/);

    for (const paragraph of paragraphs) {
      const trimmed = paragraph.trim();
      if (!trimmed) continue;

      const isHeading =
        trimmed.length < 120 &&
        (trimmed === trimmed.toUpperCase() || /^(Art\.|CAPÍTULO|SEÇÃO|TÍTULO|ANEXO)\b/i.test(trimmed));

      if (isHeading) {
        doc.fontSize(FONT_SIZE + 2).font('Helvetica-Bold');
      } else {
        doc.fontSize(FONT_SIZE).font('Helvetica');
      }

      doc.text(trimmed, {
        width: contentWidth,
        align: isHeading ? 'center' : 'justify',
        lineGap: FONT_SIZE * (LINE_HEIGHT - 1),
        paragraphGap: 8,
      });

      doc.moveDown(0.5);
    }

    doc.end();
  });
}
