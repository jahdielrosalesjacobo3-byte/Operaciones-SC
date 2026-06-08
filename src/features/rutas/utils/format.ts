export function formatNumber(value: number): string {
  return value.toLocaleString('es-MX');
}

export function formatDecimal(value: number, decimals = 1): string {
  return value.toLocaleString('es-MX', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}
