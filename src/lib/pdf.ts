// Reads a lab PDF entirely in the browser. Nothing is uploaded.
import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

export interface PdfText { lines: string[]; hasTextLayer: boolean; pages: number; firstPageJpeg?: string }

interface Item { str: string; x: number; y: number; w: number }

export async function readPdf(file: ArrayBuffer): Promise<PdfText> {
  const doc = await pdfjs.getDocument({ data: new Uint8Array(file) }).promise;
  const lines: string[] = [];
  let chars = 0;
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    const items: Item[] = (content.items as { str: string; transform: number[]; width: number }[])
      .filter(i => i.str.trim())
      .map(i => ({ str: i.str, x: i.transform[4], y: i.transform[5], w: i.width }));
    chars += items.reduce((n, i) => n + i.str.length, 0);
    // group into rows by y (tolerance 3pt), then order by x, inserting wide gaps as column breaks
    items.sort((a, b) => b.y - a.y || a.x - b.x);
    const rows: Item[][] = [];
    for (const it of items) {
      const row = rows.find(r => Math.abs(r[0].y - it.y) < 3);
      if (row) row.push(it); else rows.push([it]);
    }
    for (const row of rows) {
      row.sort((a, b) => a.x - b.x);
      let line = '';
      let lastEnd = -Infinity;
      for (const it of row) {
        const gap = it.x - lastEnd;
        line += line ? (gap > 12 ? '    ' : gap > 1.5 ? ' ' : '') : '';
        line += it.str;
        lastEnd = it.x + it.w;
      }
      lines.push(line.trimEnd());
    }
  }
  const hasTextLayer = chars > 80;
  let firstPageJpeg: string | undefined;
  if (!hasTextLayer && typeof document !== 'undefined') {
    const page = await doc.getPage(1);
    const vp = page.getViewport({ scale: 1.6 });
    const canvas = document.createElement('canvas');
    canvas.width = vp.width; canvas.height = vp.height;
    await page.render({ canvas, canvasContext: canvas.getContext('2d')!, viewport: vp } as never).promise;
    firstPageJpeg = canvas.toDataURL('image/jpeg', 0.85).split(',')[1];
  }
  return { lines, hasTextLayer, pages: doc.numPages, firstPageJpeg };
}
