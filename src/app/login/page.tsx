import type { Metadata } from 'next';

import { LoginPage } from '@/features/auth/components/login-page';
import { isAzureConfigured } from '@/server/auth/azure';
import { safeInternalPath } from '@/server/auth/paths';

export const metadata: Metadata = {
  title: 'Acceso - Operaciones SC',
  description: 'Acceso al centro de control operativo',
};

const SSO_ERRORS: Record<string, string> = {
  sso: 'No fue posible iniciar sesión con Microsoft. Intenta de nuevo.',
  unauthorized: 'Tu cuenta está dada de baja en Operaciones SC. Contacta a IT.',
};

interface LoginRouteProps {
  searchParams: Promise<{ from?: string; error?: string }>;
}

export default async function LoginRoute({ searchParams }: LoginRouteProps) {
  const { from, error } = await searchParams;
  return (
    <LoginPage
      from={safeInternalPath(from)}
      azureEnabled={await isAzureConfigured()}
      // Form local transicional: desaparece al retirar OPS_AUTH_* del entorno.
      localEnabled={Boolean(process.env.OPS_AUTH_USER && process.env.OPS_AUTH_PASSWORD_HASH)}
      ssoError={error ? SSO_ERRORS[error] ?? SSO_ERRORS.sso : null}
    />
  );
}
