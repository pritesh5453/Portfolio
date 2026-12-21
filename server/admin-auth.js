import { Buffer } from 'node:buffer';
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';
import { env } from 'node:process';
import { SignJWT, jwtVerify } from 'jose';
import { HttpError } from './storage.js';

const sessionCookie = 'portfolio-admin-session';
const sessionLifetime = 8 * 60 * 60;
const issuer = 'pritesh-portfolio';
const slowDown = new Map();
const localSecret = randomBytes(32);

export function passwordSettings(options = {}) {
  const local = Boolean(options.directory);
  const id = local ? options.adminId : env.PORTFOLIO_ADMIN_ID;
  const password = local ? options.adminPassword : env.PORTFOLIO_ADMIN_PASSWORD;
  if (!local && !id && !password) return null;

  const configuredSecret = local ? options.adminSessionSecret : env.PORTFOLIO_ADMIN_SESSION_SECRET;
  const secret = /^[a-f0-9]{64}$/i.test(configuredSecret || '')
    ? Buffer.from(configuredSecret, 'hex')
    : local && !configuredSecret ? localSecret : null;
  const configured = id?.trim() && id.length <= 64 && password?.length >= 15 && password.length <= 256 && secret;

  return {
    local,
    audience: local ? 'portfolio-preview' : 'portfolio-production',
    id: id?.trim(),
    password,
    signingKey: configured
      ? createHmac('sha256', secret).update(JSON.stringify([issuer, id.trim(), password])).digest()
      : null,
  };
}

export function assertPasswordAdminRequest(request, settings) {
  const protocol = settings.local && !request.socket.encrypted ? 'http' : 'https';
  if (settings.local) {
    const address = request.socket.remoteAddress;
    const host = request.headers.host || '';
    if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(address) ||
      !/^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(host)) {
      throw new HttpError(403, 'Open the local admin on localhost.');
    }
  }

  const origin = request.headers.origin;
  if (request.method !== 'GET' && origin && origin !== `${protocol}://${request.headers.host}`) {
    throw new HttpError(403, 'Open the admin panel to complete this action.');
  }
}

function cookieValue(request) {
  const header = request.headers.cookie || '';
  return header.split(';').map(entry => entry.trim()).find(entry => entry.startsWith(`${sessionCookie}=`))
    ?.slice(sessionCookie.length + 1);
}

export async function hasPasswordSession(request, settings) {
  const token = cookieValue(request);
  if (!token || !settings.signingKey) return false;

  try {
    await jwtVerify(token, settings.signingKey, {
      algorithms: ['HS256'],
      issuer,
      audience: settings.audience,
      subject: settings.id,
      requiredClaims: ['iat', 'exp'],
    });
    return true;
  } catch {
    return false;
  }
}

function countAttempt(request, settings) {
  const forwarded = request.headers['x-vercel-forwarded-for'];
  const address = !settings.local && typeof forwarded === 'string' && isIP(forwarded)
    ? forwarded
    : request.socket.remoteAddress || 'unknown';
  const now = Date.now();

  for (const [key, attempt] of slowDown) {
    if (attempt.until <= now) slowDown.delete(key);
  }
  if (slowDown.size >= 1000 && !slowDown.has(address)) {
    throw new HttpError(429, 'Too many sign-in attempts. Try again in a minute.');
  }

  const attempt = slowDown.get(address) ?? { count: 0, until: now + 60000 };
  if (attempt.count >= 8) throw new HttpError(429, 'Too many sign-in attempts. Try again in a minute.');
  attempt.count += 1;
  slowDown.set(address, attempt);
  return address;
}

function digest(value) {
  return createHash('sha256').update(value).digest();
}

export async function signInWithPassword(request, credentials, settings) {
  if (!settings.signingKey) {
    throw new HttpError(503, settings.local
      ? 'Set PORTFOLIO_ADMIN_ID and a password of at least 15 characters in .env.local.'
      : 'Configure the admin ID, a password of at least 15 characters, and the session secret in Vercel.');
  }

  const address = countAttempt(request, settings);
  const { id, password } = credentials;
  if (typeof id !== 'string' || id.length > 64 || typeof password !== 'string' || password.length > 256) {
    throw new HttpError(401, 'Incorrect ID or password.');
  }
  const validId = timingSafeEqual(digest(id.trim()), digest(settings.id));
  const validPassword = timingSafeEqual(digest(password), digest(settings.password));
  if (!validId || !validPassword) throw new HttpError(401, 'Incorrect ID or password.');
  slowDown.delete(address);

  return new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuer(issuer)
    .setAudience(settings.audience)
    .setSubject(settings.id)
    .setIssuedAt()
    .setExpirationTime(`${sessionLifetime}s`)
    .sign(settings.signingKey);
}

export function passwordCookie(request, settings, token = '') {
  const secure = !settings.local || request.socket.encrypted ? '; Secure' : '';
  return `${sessionCookie}=${token}; Path=/api/portfolio; HttpOnly; SameSite=Strict; Max-Age=${token ? sessionLifetime : 0}${secure}`;
}
