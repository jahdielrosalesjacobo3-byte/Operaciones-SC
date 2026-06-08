'use client';

import { useActionState } from 'react';

import { loginAction, type LoginFormState } from '@/server/auth/actions';
import { FormBanner } from '@/shared/components/form-banner';

interface LoginPageProps {
  /** Ruta interna saneada a la que regresar tras autenticarse. */
  from: string;
  /** SSO con Entra ID disponible (AZURE_* configuradas). */
  azureEnabled: boolean;
  /** Form local transicional (OPS_AUTH_* configuradas). */
  localEnabled: boolean;
  /** Error del callback SSO (?error=), ya traducido a copy. */
  ssoError: string | null;
}

const INITIAL_STATE: LoginFormState = { error: null };

function MicrosoftLogo() {
  return (
    <svg viewBox="0 0 21 21" className="h-4 w-4 flex-shrink-0" aria-hidden="true">
      <rect x="1" y="1" width="9" height="9" fill="#F25022" />
      <rect x="11" y="1" width="9" height="9" fill="#7FBA00" />
      <rect x="1" y="11" width="9" height="9" fill="#00A4EF" />
      <rect x="11" y="11" width="9" height="9" fill="#FFB900" />
    </svg>
  );
}

/**
 * Acceso al puesto de mando: split asimétrico con el lenguaje del
 * command-block (panel oscuro de identidad) y formulario sobre canvas.
 * SSO con Microsoft como método principal; credenciales locales solo si
 * el entorno las define (fase de transición).
 */
export function LoginPage({ from, azureEnabled, localEnabled, ssoError }: LoginPageProps) {
  const [state, formAction, pending] = useActionState(loginAction, INITIAL_STATE);

  return (
    <div className="flex min-h-screen flex-col bg-brand-bg lg:flex-row">

      {/* Panel de identidad (command-block) */}
      <section
        aria-label="Identidad del sistema"
        className="command-block flex flex-col justify-between px-6 py-6 lg:w-[55%] lg:px-14 lg:py-12"
      >
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-[26px] w-[26px] flex-shrink-0 items-center justify-center rounded-md"
            style={{ background: 'linear-gradient(135deg, #4F46E5 0%, #6366F1 100%)', boxShadow: '0 2px 8px rgb(79 70 229 / 0.4)' }}
          >
            <span className="font-heading text-[10px] font-bold leading-none tracking-tight text-white">
              SC
            </span>
          </div>
          <span className="font-heading text-[13px] font-semibold tracking-tight text-white">
            Operaciones SC
          </span>
        </div>

        <div className="mt-10 lg:mt-0">
          <h1 className="font-heading text-[26px] font-bold leading-tight tracking-tight text-white lg:text-[34px]">
            Operaciones SC
          </h1>
          <p className="mt-2 text-sm text-slate-400 lg:text-[15px]">
            Centro de control operativo
          </p>
        </div>

        <p className="mt-10 hidden font-heading text-[10px] font-semibold uppercase tracking-[1.2px] text-indigo-300 lg:mt-0 lg:block">
          OPS-SC · Acceso restringido · v2026
        </p>
      </section>

      {/* Acceso */}
      <section
        aria-label="Acceso al sistema"
        className="flex flex-1 items-start justify-center px-4 py-10 lg:items-center lg:px-12"
      >
        <div className="w-full max-w-sm rounded-2xl border border-slate-200/80 bg-white p-7 shadow-sm lg:p-8">
          <h2 className="font-heading text-[17px] font-bold tracking-tight text-brand-text">
            Acceso al sistema
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Usa tu cuenta corporativa de SecureCorp.
          </p>

          {ssoError && (
            <FormBanner type="error" className="mt-4">
              {ssoError}
            </FormBanner>
          )}

          {azureEnabled ? (
            <a
              href={`/api/auth/azure/login?from=${encodeURIComponent(from)}`}
              className="mt-5 flex h-10 w-full cursor-pointer items-center justify-center gap-2.5 rounded-lg bg-brand-primary px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-brand-secondary focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2"
            >
              <MicrosoftLogo />
              Continuar con Microsoft
            </a>
          ) : (
            <FormBanner type="info" className="mt-5">
              El acceso con Microsoft aún no está configurado en este entorno.
            </FormBanner>
          )}

          {/* Credenciales locales: fase de transición */}
          {localEnabled && (
            <>
              <div className="mt-6 flex items-center gap-3" aria-hidden="true">
                <span className="h-px flex-1 bg-slate-200" />
                <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  Acceso temporal
                </span>
                <span className="h-px flex-1 bg-slate-200" />
              </div>

              {state.error && (
                <FormBanner type="error" className="mt-4">
                  {state.error}
                </FormBanner>
              )}

              <form action={formAction} className="mt-4 space-y-4">
                <input type="hidden" name="from" value={from} />

                <div>
                  <label
                    htmlFor="login-username"
                    className="mb-1.5 block text-xs font-semibold text-gray-700"
                  >
                    Usuario
                  </label>
                  <input
                    id="login-username"
                    name="username"
                    type="text"
                    required
                    autoComplete="username"
                    disabled={pending}
                    aria-describedby={state.error ? 'login-error-hint' : undefined}
                    className="h-9 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-brand-text transition-colors duration-150 placeholder:text-gray-300 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-400"
                  />
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="mb-1.5 block text-xs font-semibold text-gray-700"
                  >
                    Contraseña
                  </label>
                  <input
                    id="login-password"
                    name="password"
                    type="password"
                    required
                    autoComplete="current-password"
                    disabled={pending}
                    aria-describedby={state.error ? 'login-error-hint' : undefined}
                    className="h-9 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-brand-text transition-colors duration-150 placeholder:text-gray-300 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-400"
                  />
                </div>

                {state.error && (
                  <p id="login-error-hint" className="sr-only">
                    {state.error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={pending}
                  className="h-9 w-full cursor-pointer rounded-lg border border-gray-200 bg-white px-4 text-sm font-medium text-gray-700 transition-colors duration-150 hover:border-brand-primary hover:text-brand-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {pending ? 'Verificando…' : 'Iniciar sesión'}
                </button>
              </form>
            </>
          )}
        </div>
      </section>

    </div>
  );
}
