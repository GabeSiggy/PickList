/** Stable key for history/re-add (R6): case and spacing insensitive. */
export function historyKey(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ').replace(/[\/#?\[\]]/g, '-').slice(0, 120) || 'item';
}

/** Parses a typed price like "3.49", "$3.49", "349" (cents shortcut is NOT applied), "3,49". */
export function parsePrice(input: string): number | null {
  const cleaned = input.replace(/[$\s]/g, '').replace(',', '.');
  if (!/^\d*\.?\d{0,2}$/.test(cleaned) || cleaned === '' || cleaned === '.') return null;
  const n = Number(cleaned);
  return Number.isFinite(n) && n >= 0 && n < 100000 ? Math.round(n * 100) / 100 : null;
}

/** Parses a quantity; defaults to 1. Allows decimals for weighed produce. */
export function parseQuantity(input: string): number {
  const n = Number(input.replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 1000) / 1000 : 1;
}

/** Normalises a barcode: digits only; UPC-A (12) is padded to EAN-13 so both scans match. */
export function normalizeBarcode(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 6 || digits.length > 14) return null;
  return digits.length === 12 ? `0${digits}` : digits;
}

export function newInviteCode(random: () => number = Math.random): string {
  const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 10; i++) code += alphabet[Math.floor(random() * alphabet.length)];
  return code;
}
