export function parseNumber(text: string): number | null {
  const normalized = text.trim().replace(',', '.').replace('−', '-')
  if (normalized === '' || !/^-?\d+(\.\d+)?$/.test(normalized)) {
    return null
  }
  return Number(normalized)
}
