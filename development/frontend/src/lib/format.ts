export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatAge(months: number): string {
  if (months < 12) {
    return `${months} Bulan`;
  }
  const years = Math.floor(months / 12);
  const rem = months % 12;
  return rem === 0 ? `${years} Tahun` : `${years} Thn ${rem} Bln`;
}
