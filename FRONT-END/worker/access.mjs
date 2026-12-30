// Who may use the portal. Cloudflare Access shows the login and decides who gets in; it then adds a signed token to every
// request. The token is checked here too, because Access guards only the addresses it was set up for: the site can also be
// reached at its workers.dev address, where nobody has been asked to sign in.
let keys = null, keysAt = 0;

const bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const json = s => JSON.parse(new TextDecoder().decode(bytes(s)));

async function publicKey(team, kid) {
  const age = Date.now() - keysAt;
  // Cloudflare changes its keys now and then: an unknown one is looked up again, at most once a minute.
  if (!keys || age > 3600e3 || (!keys.some(k => k.kid === kid) && age > 60e3)) {
    const res = await fetch(`${team}/cdn-cgi/access/certs`);
    if (!res.ok) throw new Error(`Access keys: ${res.status}`);
    keys = (await res.json()).keys; keysAt = Date.now();
  }
  const jwk = keys.find(k => k.kid === kid);
  return jwk && crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
}

export async function isAdmin(request, env) {
  try {
    // The team name on its own, or its whole address.
    const name = env.ACCESS_TEAM.trim().replace(/\/+$/, '');
    const team = /^https?:/.test(name) ? name : `https://${name.replace(/\.cloudflareaccess\.com$/, '')}.cloudflareaccess.com`;
    const [head, body, signature, extra] = (request.headers.get('Cf-Access-Jwt-Assertion') || '').split('.');
    if (!signature || extra !== undefined) return false;
    const { alg, kid } = json(head);
    if (alg !== 'RS256') return false;
    const key = await publicKey(team, kid);
    if (!key || !await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, bytes(signature), new TextEncoder().encode(`${head}.${body}`))) return false;
    const claims = json(body), now = Date.now() / 1000;
    return claims.iss === team && [claims.aud].flat().includes(env.ACCESS_AUD.trim()) && claims.exp > now && !(claims.nbf > now + 60);
  } catch (e) {
    console.error('sign-in check failed:', e.message);
    return false;
  }
}
