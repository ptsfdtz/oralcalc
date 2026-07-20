import fontkit from '@pdf-lib/fontkit';
import JSZip from 'jszip';
import { PDFDocument, rgb, type PDFFont, type PDFPage } from 'pdf-lib';

import type { PdfFilePayload, SavedPdfBatch, WorksheetPdfOptions } from '@/types';
import { downloadBlob, formatProblem, formatTimestampForFilename, sanitizeFilename } from '@/utils/oralcalc';

const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;
const PAGE_MARGIN = 34;
const HEADER_HEIGHT = 92;
const FOOTER_HEIGHT = 20;
const COLUMN_COUNT = 4;
const MIN_ROW_HEIGHT = 28;
const MAX_ROW_HEIGHT = 46;
const TABLE_HEIGHT = A4_HEIGHT - PAGE_MARGIN * 2 - HEADER_HEIGHT - FOOTER_HEIGHT;
const ROWS_PER_PAGE = Math.floor(TABLE_HEIGHT / MIN_ROW_HEIGHT);
const QUESTIONS_PER_PAGE = ROWS_PER_PAGE * COLUMN_COUNT;
const FONT_URL = `${import.meta.env.BASE_URL}fonts/NotoSansSC-Oralcalc.ttf`;

let fontBytesPromise: Promise<ArrayBuffer> | null = null;

function loadWorksheetFont(): Promise<ArrayBuffer> {
  if (!fontBytesPromise) {
    fontBytesPromise = fetch(FONT_URL).then((response) => {
      if (!response.ok) {
        throw new Error(`font-load-failed-${response.status}`);
      }

      return response.arrayBuffer();
    });
  }

  return fontBytesPromise;
}

function drawCenteredText(page: PDFPage, text: string, y: number, size: number, font: PDFFont): void {
  const width = font.widthOfTextAtSize(text, size);
  page.drawText(text, {
    x: (A4_WIDTH - width) / 2,
    y,
    size,
    font,
    color: rgb(0.08, 0.1, 0.13),
  });
}

function fitTextSize(text: string, font: PDFFont, preferredSize: number, maxWidth: number): number {
  let size = preferredSize;

  while (size > 7.5 && font.widthOfTextAtSize(text, size) > maxWidth) {
    size -= 0.25;
  }

  return size;
}

function drawWorksheetHeader(page: PDFPage, options: WorksheetPdfOptions, font: PDFFont): void {
  drawCenteredText(page, options.title, A4_HEIGHT - PAGE_MARGIN - 20, 20, font);

  page.drawText('班级: ______________    姓名: ______________    日期: ______________    用时: __________', {
    x: PAGE_MARGIN,
    y: A4_HEIGHT - PAGE_MARGIN - 48,
    size: 10,
    font,
    color: rgb(0.16, 0.18, 0.21),
  });

  const meta = `第 ${options.worksheetNumber} 份 / 共 ${options.worksheetTotal} 份    范围 ${options.rangeText}    ${options.operatorText}`;
  page.drawText(meta, {
    x: PAGE_MARGIN,
    y: A4_HEIGHT - PAGE_MARGIN - 70,
    size: 9,
    font,
    color: rgb(0.38, 0.4, 0.44),
  });
}

export async function buildWorksheetPdf(options: WorksheetPdfOptions): Promise<Uint8Array> {
  const document = await PDFDocument.create();
  document.registerFontkit(fontkit);
  const font = await document.embedFont(await loadWorksheetFont(), { subset: true });
  const pageCount = Math.max(1, Math.ceil(options.questions.length / QUESTIONS_PER_PAGE));
  const columnWidth = (A4_WIDTH - PAGE_MARGIN * 2) / COLUMN_COUNT;
  const tableTop = A4_HEIGHT - PAGE_MARGIN - HEADER_HEIGHT;

  for (let pageIndex = 0; pageIndex < pageCount; pageIndex += 1) {
    const page = document.addPage([A4_WIDTH, A4_HEIGHT]);
    drawWorksheetHeader(page, options, font);
    const pageQuestions = options.questions.slice(pageIndex * QUESTIONS_PER_PAGE, (pageIndex + 1) * QUESTIONS_PER_PAGE);
    const pageRows = Math.ceil(pageQuestions.length / COLUMN_COUNT);
    const rowHeight = Math.min(MAX_ROW_HEIGHT, TABLE_HEIGHT / Math.max(pageRows, 1));
    const preferredFontSize = rowHeight >= 38 ? 12 : 10.5;

    for (let rowIndex = 0; rowIndex < pageRows; rowIndex += 1) {
      for (let columnIndex = 0; columnIndex < COLUMN_COUNT; columnIndex += 1) {
        const x = PAGE_MARGIN + columnIndex * columnWidth;
        const y = tableTop - (rowIndex + 1) * rowHeight;
        page.drawRectangle({
          x,
          y,
          width: columnWidth,
          height: rowHeight,
          borderWidth: 0.6,
          borderColor: rgb(0.86, 0.87, 0.89),
        });

        const problem = pageQuestions[rowIndex * COLUMN_COUNT + columnIndex];
        if (!problem) {
          continue;
        }

        const text = formatProblem(problem, options.showAnswerWithRandomBlankOperand);
        const fontSize = fitTextSize(text, font, preferredFontSize, columnWidth - 10);
        page.drawText(text, {
          x: x + 5,
          y: y + (rowHeight - fontSize) / 2 - 1,
          size: fontSize,
          font,
          color: rgb(0.08, 0.1, 0.13),
        });
      }
    }

    page.drawText(`${pageIndex + 1} / ${pageCount}`, {
      x: A4_WIDTH / 2 - 10,
      y: 18,
      size: 8,
      font,
      color: rgb(0.5, 0.52, 0.55),
    });
  }

  document.setTitle(options.title);
  document.setProducer('OralCalc');
  return document.save();
}

export async function buildPdfBatch(
  options: WorksheetPdfOptions[],
  baseName = '小学口算练习',
): Promise<{ folderName: string; files: PdfFilePayload[] }> {
  const timestamp = formatTimestampForFilename(new Date());
  const safeBaseName = sanitizeFilename(baseName);
  const folderName = `${safeBaseName}-${timestamp}`;
  const files: PdfFilePayload[] = [];

  for (const worksheetOptions of options) {
    const bytes = await buildWorksheetPdf(worksheetOptions);
    const sequence = String(worksheetOptions.worksheetNumber).padStart(2, '0');
    files.push({
      fileName: `${safeBaseName}-${timestamp}-${sequence}.pdf`,
      bytes: Array.from(bytes),
    });
  }

  return { folderName, files };
}

async function saveWithTauri(folderName: string, files: PdfFilePayload[]): Promise<SavedPdfBatch> {
  const { invoke } = await import('@tauri-apps/api/core');
  return invoke<SavedPdfBatch>('save_pdf_batch', { folderName, files });
}

async function saveWithBrowser(folderName: string, files: PdfFilePayload[]): Promise<SavedPdfBatch> {
  if (files.length === 1) {
    downloadBlob(new Blob([new Uint8Array(files[0].bytes)], { type: 'application/pdf' }), files[0].fileName);
    return { directory: '浏览器下载目录', fileNames: [files[0].fileName] };
  }

  const zip = new JSZip();
  files.forEach((file) => zip.file(file.fileName, new Uint8Array(file.bytes)));
  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } });
  downloadBlob(blob, `${folderName}.zip`);
  return { directory: '浏览器下载目录', fileNames: files.map((file) => file.fileName) };
}

export async function savePdfBatch(folderName: string, files: PdfFilePayload[]): Promise<SavedPdfBatch> {
  const isTauriRuntime = '__TAURI_INTERNALS__' in window;
  return isTauriRuntime ? saveWithTauri(folderName, files) : saveWithBrowser(folderName, files);
}
