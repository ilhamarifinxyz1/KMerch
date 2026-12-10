import { describe, expect, it } from 'vitest';
import { formatAge, formatRupiah } from './format';

describe('formatRupiah', () => {
  it('formats standard IDR amounts cleanly without decimals', () => {
    expect(formatRupiah(350000).replace(/\s/g, ' ')).toBe('Rp 350.000');
    expect(formatRupiah(2500000).replace(/\s/g, ' ')).toBe('Rp 2.500.000');
  });

  it('formats large amounts up to Rp 99 billion accurately', () => {
    expect(formatRupiah(99000000000).replace(/\s/g, ' ')).toBe('Rp 99.000.000.000');
  });
});

describe('formatAge', () => {
  it('formats kitten ages under 12 months', () => {
    expect(formatAge(5)).toBe('5 Bulan');
    expect(formatAge(11)).toBe('11 Bulan');
  });

  it('formats exact years and years with remaining months', () => {
    expect(formatAge(12)).toBe('1 Tahun');
    expect(formatAge(24)).toBe('2 Tahun');
    expect(formatAge(15)).toBe('1 Thn 3 Bln');
  });
});
