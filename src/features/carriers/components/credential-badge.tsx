export const PROVIDERS = ['altan', 'globalstar', 'multicarrier', 'orion'] as const;
export type Provider = (typeof PROVIDERS)[number];

const PROVIDER_LABEL: Record<Provider, string> = {
  altan: 'ALTAN',
  globalstar: 'GSTAR',
  multicarrier: 'MULTI',
  orion: 'ORION',
};

const PROVIDER_STYLE: Record<Provider, string> = {
  altan: 'border-blue-200 bg-blue-50 text-blue-700',
  globalstar: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  multicarrier: 'border-violet-200 bg-violet-50 text-violet-700',
  orion: 'border-amber-200 bg-amber-50 text-amber-700',
};

const PROVIDER_DOT: Record<Provider, string> = {
  altan: 'bg-blue-400',
  globalstar: 'bg-emerald-400',
  multicarrier: 'bg-violet-400',
  orion: 'bg-amber-400',
};

export const SPECIAL = new Set([
  'Pendiente',
  'NO TIENE',
  'x instalar',
  'pendiente',
  'no tiene',
]);

function shortValue(v: string): string {
  return v.length > 5 ? `${v.slice(0, 5)}…` : v;
}

function shortSpecial(v: string): string {
  const u = v.toLowerCase();
  if (u === 'pendiente') return 'Pend.';
  if (u === 'no tiene') return 'N/T';
  if (u === 'x instalar') return 'inst.';
  return shortValue(v);
}

interface CredentialBadgeProps {
  provider: Provider;
  value: string | null | undefined;
}

export function CredentialBadge({ provider, value }: CredentialBadgeProps) {
  const label = PROVIDER_LABEL[provider];

  if (value == null) {
    return (
      <span className="inline-flex items-center gap-1 rounded border border-gray-100 bg-gray-50 px-1.5 py-0.5 text-[10px] font-medium text-gray-300">
        <span className="h-1.5 w-1.5 flex-shrink-0 rounded-full bg-gray-200" />
        {label}
        <span className="text-gray-200">· —</span>
      </span>
    );
  }

  if (SPECIAL.has(value)) {
    return (
      <span
        className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700"
        title={value}
      >
        <span className="h-1.5 w-1.5 flex-shrink-0 rounded-full bg-amber-400" />
        {label}
        <span className="text-amber-500">· {shortSpecial(value)}</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-medium ${PROVIDER_STYLE[provider]}`}
      title={value}
    >
      <span className={`h-1.5 w-1.5 flex-shrink-0 rounded-full ${PROVIDER_DOT[provider]}`} />
      {label}
      <span className="opacity-60">· {shortValue(value)}</span>
    </span>
  );
}
