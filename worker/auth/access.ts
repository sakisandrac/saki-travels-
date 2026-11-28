import { createRemoteJWKSet, jwtVerify } from 'jose';

export type AccessConfig = { ACCESS_TEAM_DOMAIN?: string; ACCESS_AUD?: string };
export type Identity = { subject: string; email: string };
export type Authenticate = (request: Request, config: AccessConfig) => Promise<Identity | null>;

const keySets = new Map<string, ReturnType<typeof createRemoteJWKSet>>();
export const authenticate: Authenticate = async (request, config) => {
  const domain = config.ACCESS_TEAM_DOMAIN;
  const audience = config.ACCESS_AUD;
  const token = request.headers.get('Cf-Access-Jwt-Assertion');
  if (!domain || !audience || !token || !/^[a-z0-9-]+\.cloudflareaccess\.com$/.test(domain)) return null;
  const issuer = 'https://' + domain;
  try {
    let keys = keySets.get(issuer);
    if (!keys) {
      keys = createRemoteJWKSet(new URL(issuer + '/cdn-cgi/access/certs'));
      keySets.set(issuer, keys);
    }
    const { payload } = await jwtVerify(token, keys, {
      issuer, audience, algorithms: ['RS256'], requiredClaims: ['exp', 'sub', 'email'],
    });
    if (typeof payload.sub !== 'string' || !payload.sub || typeof payload.email !== 'string' || !payload.email) return null;
    return { subject: payload.sub, email: payload.email.trim().toLowerCase() };
  } catch {
    return null;
  }
};
