export type CredentialMode = 'real' | 'pendiente' | 'no-tiene' | 'x-instalar' | 'sin-dato';

export function parseCredentialMode(value: string | null | undefined): {
  mode: CredentialMode;
  realValue: string;
} {
  if (!value || value.trim() === '') return { mode: 'sin-dato', realValue: '' };
  const normalized = value.trim().toLowerCase();
  if (normalized === 'pendiente') return { mode: 'pendiente', realValue: '' };
  if (normalized === 'no tiene') return { mode: 'no-tiene', realValue: '' };
  if (normalized === 'x instalar') return { mode: 'x-instalar', realValue: '' };
  return { mode: 'real', realValue: value.trim() };
}

export function serializeCredentialValue(mode: CredentialMode, realValue: string): string {
  switch (mode) {
    case 'pendiente': return 'Pendiente';
    case 'no-tiene': return 'NO TIENE';
    case 'x-instalar': return 'x instalar';
    case 'sin-dato': return '';
    case 'real': return realValue;
  }
}
