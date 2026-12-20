import { describe, expect, it } from 'vitest';
import { historyKey, newInviteCode, normalizeBarcode, parsePrice, parseQuantity } from './items';

describe('R6 history key', () => {
  it('matches the same item regardless of case and spacing', () => {
    expect(historyKey('  Whole  Milk ')).toBe(historyKey('whole milk'));
  });
  it('is a safe document id', () => {
    expect(historyKey('a/b#c')).toBe('a-b-c');
    expect(historyKey('   ')).toBe('item');
  });
});

describe('R15 typed prices', () => {
  it.each([
    ['3.49', 3.49], ['$3.49', 3.49], ['3,49', 3.49], ['12', 12], ['.99', 0.99], [' 4.5 ', 4.5],
  ])('%s -> %s', (input, expected) => expect(parsePrice(input)).toBe(expected));
  it.each(['', 'abc', '3.499', '.', '-2', '1.2.3'])('rejects %s', (input) => expect(parsePrice(input)).toBeNull());
});

describe('R4 quantity', () => {
  it('defaults to 1 and keeps decimals for weighed items', () => {
    expect(parseQuantity('')).toBe(1);
    expect(parseQuantity('0')).toBe(1);
    expect(parseQuantity('2.5')).toBe(2.5);
  });
});

describe('R16 barcodes', () => {
  it('treats UPC-A and EAN-13 forms of the same code as equal', () => {
    expect(normalizeBarcode('012345678905')).toBe('0012345678905');
    expect(normalizeBarcode('0012345678905')).toBe('0012345678905');
  });
  it('rejects junk', () => {
    expect(normalizeBarcode('abc')).toBeNull();
    expect(normalizeBarcode('123')).toBeNull();
  });
});

it('invite codes are 10 unambiguous characters', () => {
  const code = newInviteCode();
  expect(code).toMatch(/^[A-HJKMNP-Z2-9]{10}$/);
});
