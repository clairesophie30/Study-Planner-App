import { GlobalWorkerOptions, getDocument } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

GlobalWorkerOptions.workerSrc = workerUrl

// Returns the text of each page. This file loads only when a student chooses a PDF.
export async function openPdf(data, maxPages) {
  const task = getDocument({ data, isEvalSupported: false })
  try {
    const pdf = await task.promise
    const pages = []
    for (let number = 1; number <= Math.min(pdf.numPages, maxPages); number += 1) {
      const page = await pdf.getPage(number)
      const { items } = await page.getTextContent()
      pages.push(items.map((item) => `${item.str ?? ''}${item.hasEOL ? '\n' : ' '}`).join(''))
    }
    return pages
  } finally {
    await task.destroy()
  }
}
