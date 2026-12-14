import { readFile } from 'node:fs/promises'
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import { clinicDate } from '../clinic.js'
import { ageAt, wrap } from './pdf-text.js'

const template = new URL('./templates/records/ambulator.pdf', import.meta.url)
const number = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 })
const visitDate = new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', timeZone: 'UTC' })

// Coordinates in points, measured from the bottom left of the original Letter form.
const firstLine = 524.83
const lastLine = 92
const leading = 13.5
const columns = [
  { x: 82, width: 236, offset: 2 },
  { x: 329, width: 79, offset: 0 },
  { x: 419, width: 120, offset: 0 },
  { x: 550, width: 34, offset: 0 },
]
const capacity = Math.floor((firstLine - lastLine) / leading) + 1
const equivalents = { '≤': '<=', '≥': '>=', '−': '-', 'μ': 'µ', '→': '->', '♀': 'Betina', '♂': 'Jantan' }

export async function createAmbulatorPdf(pet, visits) {
  const pdf = await PDFDocument.create()
  pdf.setTitle(`Ambulator Savena Petcare - ${pet.id}`)
  const [form] = await pdf.embedPdf(await readFile(template))
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  const bold = await pdf.embedFont(StandardFonts.TimesRomanBold)
  const supported = new Set(font.getCharacterSet())
  function clean(value) {
    const text = String(value ?? '').normalize('NFC').trim().replace(/\s+/g, ' ')
    return Array.from(text, (ch) => {
      if (supported.has(ch.codePointAt(0))) return ch
      if (equivalents[ch]) return equivalents[ch]
      // Never silently substitute an unknown symbol in a clinical note.
      throw Object.assign(new Error(`PDF belum mendukung karakter “${ch}” pada data pasien.`), { status: 422 })
    }).join('')
  }
  const age = ageAt(pet.birth, clinicDate.format(new Date()))
  const profile = [
    ['Nama Hewan', pet.name, 638.9],
    ['Signalement', [pet.species, pet.breed, pet.sex, pet.color, age].filter(Boolean).join(' / '), 615.9],
    ['Pemilik / No HP', [pet.owner, pet.phone].filter(Boolean).join(' / '), 593.38],
    ['Alamat', pet.address, 570.35],
  ]
  const overflow = []
  const fields = profile.map(([label, value, y]) => {
    const text = clean(value)
    let size = 10.5
    let lines = wrap(text, font, size, 374)
    if (lines.length > 1) {
      size = 9
      lines = wrap(text, font, size, 374)
    }
    if (lines.length > 2) {
      overflow.push(`${label}: ${text}`)
      lines = [lines[0], '(Lihat rincian di halaman terakhir)']
    }
    return { y, size, lines }
  })

  function addForm() {
    const page = pdf.addPage([form.width, form.height])
    page.drawPage(form)
    // The template already contains a slash within the blank signalment field.
    page.drawRectangle({ x: 241, y: 613, width: 8, height: 14, color: rgb(1, 1, 1) })
    for (const { y, lines, size } of fields) {
      lines.forEach((line, i) => page.drawText(line, {
        x: 211, y: y + (lines.length - 1) * 5 - i * 10, font, size,
      }))
    }
    return page
  }

  let page = addForm()
  let y = firstLine
  for (const visit of visits) {
    const therapy = [visit.treatment, visit.medication].filter(Boolean).join('\n')
    const cells = [visit.complaint, visit.diagnosis, therapy, visit.signature].map((value, i) =>
      String(value ?? '').split(/\r?\n/).flatMap((line) => wrap(clean(line), font, 10, columns[i].width)),
    )
    const date = new Date(visit.date)
    let continued = false
    do {
      const needed = Math.max(3, ...cells.map((lines, i) => lines.length + columns[i].offset))
      if (y !== firstLine && y - (needed - 1) * leading < lastLine) {
        page = addForm()
        y = firstLine
      }
      if (y !== firstLine) {
        page.drawLine({ start: { x: 22.5, y: y + 13 }, end: { x: 589.5, y: y + 13 }, thickness: 0.5 })
        page.drawText('BB :', { x: 82, y, size: 12, font: bold })
        page.drawText('T :', { x: 82, y: y - leading, size: 12, font: bold })
      }
      const dates = [visitDate.format(date), String(date.getUTCFullYear())]
      if (continued) dates.push('(lanj.)')
      dates.forEach((line, i) => page.drawText(line, { x: 28, y: y - i * leading, size: 10, font }))
      if (visit.weight != null) page.drawText(`${number.format(visit.weight)} kg`, { x: 109, y, size: 10, font })
      if (visit.temperature != null) page.drawText(`${number.format(visit.temperature)} °C`, { x: 109, y: y - leading, size: 10, font })
      cells.forEach((lines, i) => {
        const { x, offset } = columns[i]
        lines.splice(0, capacity - offset).forEach((line, index) => {
          page.drawText(line, { x, y: y - (index + offset) * leading, size: 10, font })
        })
      })
      y -= needed * leading + 12
      continued = true
    } while (cells.some((lines) => lines.length))
  }

  if (overflow.length) {
    const appendix = pdf.addPage([form.width, form.height])
    appendix.drawText('Rincian Identitas Pasien', { x: 48, y: 730, size: 16, font: bold })
    let top = 695
    for (const text of overflow) {
      for (const line of wrap(text, font, 11, 515)) {
        appendix.drawText(line, { x: 48, y: top, size: 11, font })
        top -= 15
      }
      top -= 12
    }
  }
  pdf.getPages().forEach((sheet, index) => {
    sheet.drawText(clean(pet.id), { x: 23, y: 66, font, size: 9 })
    sheet.drawText(`Halaman ${index + 1} dari ${pdf.getPageCount()}`, { x: 500, y: 66, font, size: 9 })
  })
  return Buffer.from(await pdf.save())
}
