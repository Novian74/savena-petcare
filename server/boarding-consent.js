import { readFile } from 'node:fs/promises'
import { PDFDocument, StandardFonts } from 'pdf-lib'

const firstTemplate = new URL('./templates/boarding/consent-page-1.pdf', import.meta.url)
const secondTemplate = new URL('./templates/boarding/consent-page-2.pdf', import.meta.url)
const dateFormat = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeZone: 'UTC' })
const weightFormat = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 })

function ageAtCheckIn(birth, checkIn) {
  if (!birth || birth > checkIn) return ''
  const [year, month, day] = checkIn.split('-').map(Number)
  const [birthYear, birthMonth, birthDay] = birth.split('-').map(Number)
  const months = Math.max(0, (year - birthYear) * 12 + month - birthMonth - Number(day < birthDay))
  const years = Math.floor(months / 12)
  const remaining = months % 12
  return [years && `${years} tahun`, remaining && `${remaining} bulan`].filter(Boolean).join(' ')
    || 'Kurang dari 1 bulan'
}

function wrap(text, font, size, width) {
  const lines = []
  let line = ''
  const fits = (value) => font.widthOfTextAtSize(value, size) <= width
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word
    if (fits(next)) {
      line = next
      continue
    }
    if (line) lines.push(line)
    line = ''
    for (const character of word) {
      if (!fits(line + character)) {
        lines.push(line)
        line = ''
      }
      line += character
    }
  }
  if (line) lines.push(line)
  return lines
}

export async function createBoardingConsent(stay) {
  const templates = await Promise.all([firstTemplate, secondTemplate].map(async (path) =>
    PDFDocument.load(await readFile(path)),
  ))
  const pdf = await PDFDocument.create()
  pdf.setTitle('Formulir Persetujuan Penitipan Hewan Savena Petcare')
  for (const template of templates) {
    const [page] = await pdf.copyPages(template, [0])
    pdf.addPage(page)
  }
  const [first, second] = pdf.getPages()
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold)
  const characters = new Set(font.getCharacterSet())
  const printable = (value) => Array.from(String(value ?? '').normalize('NFKC').trim().replace(/\s+/g, ' '),
    (letter) => characters.has(letter.codePointAt(0)) ? letter : '?',
  ).join('')
  const { pet, species, breed, sex, birth, owner, address, phone } = stay.consentProfile
  const age = ageAtCheckIn(birth, stay.start)
  const profile = [species, breed, sex, age].map((value) => value || '—').join(' / ')
  const fields = [
    ['Nama hewan', pet, 201, 2],
    ['Jenis / Ras / Jenis kelamin / Umur', profile, 223, 2],
    ['Berat badan', stay.weight == null ? '' : `${weightFormat.format(stay.weight)} kg`, 245, 2],
    ['Status vaksin', stay.vaccine, 267, 2],
    ['Status obat cacing', stay.deworming, 289, 2],
    ['Kondisi hewan', stay.condition, 311, 3],
    ['Nama pemilik', owner, 380, 2],
    ['Alamat', address, 402, 2],
    ['No. telepon', phone, 424, 1],
  ]
  const date = (value) => dateFormat.format(new Date(value))
  const checkIn = `Kandang: ${stay.cageId}   |   Masuk: ${date(stay.start)}   |   Rencana keluar: ${date(stay.plannedEnd)}`
  first.drawText(printable(checkIn), { x: 72, y: first.getHeight() - 153, size: 10, font })

  // Field baselines align with the printed labels in the original form.
  const overflow = []
  for (const [label, value, top, maxLines] of fields) {
    const text = printable(value)
    const lines = wrap(text, font, 10, 326)
    if (lines.length > maxLines) {
      overflow.push(`${label}: ${text}`)
      lines.splice(maxLines - 1, Infinity, 'Lihat rincian di halaman 2')
    }
    lines.forEach((line, index) => {
      first.drawText(line, { x: 211, y: first.getHeight() - top - index * 11, size: 10, font })
    })
  }

  if (overflow.length) {
    let page = second
    let y = second.getHeight() - 387
    page.drawText('Rincian isian formulir', { x: 72, y, size: 11, font: bold })
    y -= 19
    for (const field of overflow) {
      for (const line of wrap(field, font, 10, 468)) {
        if (y < 72) {
          page = pdf.addPage([second.getWidth(), second.getHeight()])
          y = page.getHeight() - 72
        }
        page.drawText(line, { x: 72, y, size: 10, font })
        y -= 13
      }
      y -= 5
    }
  }

  return Buffer.from(await pdf.save())
}
