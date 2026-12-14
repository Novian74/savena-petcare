export function ageAt(birth, date) {
  if (!birth || birth > date) return ''
  const [year, month, day] = date.split('-').map(Number)
  const [birthYear, birthMonth, birthDay] = birth.split('-').map(Number)
  const months = Math.max(0, (year - birthYear) * 12 + month - birthMonth - Number(day < birthDay))
  const years = Math.floor(months / 12)
  const remaining = months % 12
  return [years && `${years} tahun`, remaining && `${remaining} bulan`].filter(Boolean).join(' ')
    || 'Kurang dari 1 bulan'
}

export function wrap(text, font, size, width) {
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
