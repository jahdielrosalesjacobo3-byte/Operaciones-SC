import * as oidc from 'openid-client';

import { prisma } from '@/lib/prisma';

/**
 * SSO con Microsoft Entra ID: authorization code flow + PKCE.
 *
 * Modo de cliente según configuración:
 * - Con `azureClientSecret` / AZURE_CLIENT_SECRET → cliente confidencial (Web).
 * - Sin secret → cliente público (`None`); requiere flujos de cliente público en Entra.
 */

const OIDC_SCOPE = 'openid profile email';

/** Cookies efímeras del handshake OIDC (10 min). */
export const OIDC_STATE_COOKIE = 'ops_oidc_state';
export const OIDC_VERIFIER_COOKIE = 'ops_oidc_verifier';
export const OIDC_FROM_COOKIE = 'ops_oidc_from';
export const OIDC_COOKIE_MAX_AGE = 10 * 60;

interface AzureSettings {
  clientId: string;
  tenantId: string;
  redirectUri: string;
  clientSecret: string | null;
}

async function getAzureSettings(): Promise<AzureSettings | null> {
  const envClientId = process.env.AZURE_CLIENT_ID?.trim();
  const envTenantId = process.env.AZURE_TENANT_ID?.trim();
  const envRedirectUri = process.env.AZURE_REDIRECT_URI?.trim();
  const envClientSecret = process.env.AZURE_CLIENT_SECRET?.trim();
  if (envClientId && envTenantId && envRedirectUri) {
    return {
      clientId: envClientId,
      tenantId: envTenantId,
      redirectUri: envRedirectUri,
      clientSecret: envClientSecret || null,
    };
  }

  const rows = await prisma.authSetting.findMany({
    where: {
      key: { in: ['azureClientId', 'azureTenantId', 'azureRedirectUri', 'azureClientSecret'] },
    },
  });
  const byKey = new Map(rows.map((row) => [row.key, row.value]));
  const clientId = byKey.get('azureClientId');
  const tenantId = byKey.get('azureTenantId');
  const redirectUri = byKey.get('azureRedirectUri');
  if (!clientId || !tenantId || !redirectUri) return null;
  return { clientId, tenantId, redirectUri, clientSecret: byKey.get('azureClientSecret') ?? null };
}

export async function isAzureConfigured(): Promise<boolean> {
  try {
    return (await getAzureSettings()) !== null;
  } catch {
    return false;
  }
}

async function getConfig(settings: AzureSettings): Promise<oidc.Configuration> {
  return oidc.discovery(
    new URL(`https://login.microsoftonline.com/${settings.tenantId}/v2.0`),
    settings.clientId,
    undefined,
    settings.clientSecret ? oidc.ClientSecretPost(settings.clientSecret) : oidc.None(),
  );
}

export interface AzureAuthStart {
  authorizationUrl: string;
  state: string;
  codeVerifier: string;
}

export async function startAzureLogin(): Promise<AzureAuthStart> {
  const settings = await getAzureSettings();
  if (!settings) throw new Error('[auth] SSO sin configurar en AuthSetting');

  const config = await getConfig(settings);
  const codeVerifier = oidc.randomPKCECodeVerifier();
  const codeChallenge = await oidc.calculatePKCECodeChallenge(codeVerifier);
  const state = oidc.randomState();

  const authorizationUrl = oidc.buildAuthorizationUrl(config, {
    redirect_uri: settings.redirectUri,
    scope: OIDC_SCOPE,
    state,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
  }).href;

  return { authorizationUrl, state, codeVerifier };
}

export interface AzureIdentity {
  email: string;
  name: string | null;
}

/**
 * Intercambia el código del callback (PKCE) y devuelve la identidad verificada
 * del id_token (firma validada por openid-client contra el JWKS del tenant).
 */
export async function completeAzureLogin(
  callbackUrl: URL,
  expectedState: string,
  codeVerifier: string,
): Promise<AzureIdentity | null> {
  const settings = await getAzureSettings();
  if (!settings) return null;

  const registeredCallbackUrl = new URL(settings.redirectUri);
  registeredCallbackUrl.search = callbackUrl.search;

  const config = await getConfig(settings);
  const tokens = await oidc.authorizationCodeGrant(config, registeredCallbackUrl, {
    expectedState,
    pkceCodeVerifier: codeVerifier,
  });

  const claims = tokens.claims();
  if (!claims) return null;

  const rawEmail =
    (typeof claims.email === 'string' && claims.email) ||
    (typeof claims.preferred_username === 'string' && claims.preferred_username) ||
    null;
  if (!rawEmail) return null;

  return {
    email: rawEmail.toLowerCase(),
    name: typeof claims.name === 'string' ? claims.name : null,
  };
}
