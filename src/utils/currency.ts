const idrFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

export function formatIDR(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return idrFormatter.format(safe);
}
