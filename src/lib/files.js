// Reads the text out of an uploaded file, so it can be compared with other projects.
export const MAX_FILE = 2 * 1024 * 1024
const MAX_TEXT = 200_000

const PLAIN = /\.(txt|md|csv|json|xml|html?|css|jsx?|tsx?|py|java|php|c|cpp|h|cs|sql|kt|dart|rb|go|sh|ya?ml|ini)$/i
export const ACCEPT = '.pdf,.docx,.pptx,.txt,.md,.zip,.html,.css,.js,.jsx,.ts,.py,.java,.php,.c,.cpp,.cs,.sql'
const allowed = name => ACCEPT.split(',').some(end => name.toLowerCase().endsWith(end))

export async function readFile(file) {
  if (!allowed(file.name)) throw new Error('This file type is not accepted. Use PDF, Word, PowerPoint, text, code or a ZIP.')
  if (file.size > MAX_FILE) throw new Error(`This file is ${(file.size / 1024 / 1024).toFixed(1)} MB. The limit is 2 MB, so compress the pictures or send the report without them.`)
  if (!file.size) throw new Error('This file is empty.')
  const bytes = new Uint8Array(await file.arrayBuffer())
  let text
  try { text = await textOf(file.name, bytes) } catch { throw new Error('This file cannot be opened. It may be damaged or locked with a password.') }
  return { name: file.name.slice(0, 120), size: file.size, data: await asDataUrl(file), text: text.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, MAX_TEXT) }
}

async function textOf(name, bytes) {
  if (/\.pdf$/i.test(name)) return pdfText(bytes)
  if (/\.(docx|pptx|zip)$/i.test(name)) return zipText(name, bytes)
  return new TextDecoder().decode(bytes)
}

async function pdfText(bytes) {
  const pdfjs = await import('pdfjs-dist')
  pdfjs.GlobalWorkerOptions.workerSrc = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default
  const task = pdfjs.getDocument({ data: bytes.slice() })
  const pdf = await task.promise
  const pages = []
  for (let number = 1; number <= Math.min(pdf.numPages, 200); number++) {
    const { items } = await (await pdf.getPage(number)).getTextContent()
    pages.push(items.map(item => item.str + (item.hasEOL ? '\n' : '')).join(' '))
  }
  await task.destroy()
  return pages.join('\n\n')
}

const plain = xml => xml.replace(/<\/(w|a):p>/g, '\n').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&')

async function zipText(name, bytes) {
  const { strFromU8, unzipSync } = await import('fflate')
  const wanted = /\.docx$/i.test(name) ? /^word\/(document|footnotes)\.xml$/ : /\.pptx$/i.test(name) ? /^ppt\/slides\/slide\d+\.xml$/ : PLAIN
  let total = 0
  const files = unzipSync(bytes, {
    // Only the files with text, and never more than 8 MB unpacked
    filter: ({ name: path, originalSize }) => wanted.test(path) && !/(^|\/)(node_modules|vendor|dist|build|\.git)\//.test(path) && (total += originalSize) < 8 * 1024 * 1024,
  })
  const office = wanted !== PLAIN
  return Object.values(files).map(content => (office ? plain(strFromU8(content)) : strFromU8(content))).join('\n\n')
}

const asDataUrl = file => new Promise((resolve, reject) => {
  const reader = new FileReader()
  reader.onload = () => resolve(reader.result)
  reader.onerror = () => reject(new Error('This file cannot be read.'))
  reader.readAsDataURL(file)
})

export function saveAs(name, content) {
  const link = document.createElement('a')
  link.download = name
  link.href = typeof content === 'string' && content.startsWith('data:') ? content : URL.createObjectURL(new Blob([content], { type: 'text/csv' }))
  link.click()
  if (link.href.startsWith('blob:')) setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

const cell = value => {
  const text = String(value ?? '')
  const safe = /^[=+\-@]/.test(text) && Number.isNaN(Number(text)) ? `'${text}` : text // a spreadsheet would run it as a formula
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}
export const csv = rows => '\ufeff' + rows.map(row => row.map(cell).join(',')).join('\r\n')
