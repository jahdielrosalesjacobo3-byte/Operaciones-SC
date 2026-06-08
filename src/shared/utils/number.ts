const INT_FORMATTER = new Intl.NumberFormat('es-MX');

export function formatInteger(value: number): string {
  return INT_FORMATTER.format(value);
}

export function formatDecimal(value: number, decimals = 1): string {
  return value.toLocaleString('es-MX', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatCurrency(value: number, currency = 'MXN'): string {
  return value.toLocaleString('es-MX', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  });
}

export function formatKilometers(value: number): string {
  return `${formatDecimal(value)} km`;
}

export function formatHours(value: number): string {
  return `${formatDecimal(value)} hrs`;
}
