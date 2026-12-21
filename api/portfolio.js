import { randomUUID, timingSafeEqual } from 'node:crypto';
import { Buffer } from 'node:buffer';
import { env } from 'node:process';
import { isIP } from 'node:net';
import { projects, otherProjects } from '../src/data/portfolio.js';
import { HttpError, portfolioStorage, readLocalMedia, validImageUrl } from '../server/storage.js';
import { assertPasswordAdminRequest, hasPasswordSession, passwordCookie, passwordSettings, signInWithPassword } from '../server/admin-auth.js';

const defaults = { projects, otherProjects, portrait: '' };
const uploadLimit = 4 * 1024 * 1024;
const categories = new Set(['Operations', 'Logistics', 'Consumer', 'Events']);
const themes = new Set(projects.map(project => project.theme));
const visuals = new Set(projects.map(project => project.visual));
const messageId = /^\d{13}-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const messageAttempts = new Map();

function respond(response, status, data) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' }).end(JSON.stringify(data));
}

function requireMethod(request, response, method) {
  if (request.method === method) return;
  response.setHeader('Allow', method);
  throw new HttpError(405, 'Method not allowed.');
}

function requireAdmin(request, adminKey) {
  if (!/^[a-f0-9]{64}$/i.test(adminKey || '')) {
    throw new HttpError(503, 'Set a 64-character PORTFOLIO_ADMIN_KEY on the server.');
  }
  const match = /^Bearer ([a-f0-9]{64})$/i.exec(request.headers.authorization || '');
  if (!match || !timingSafeEqual(Buffer.from(match[1]), Buffer.from(adminKey))) {
    throw new HttpError(401, 'Enter a valid admin key.');
  }
}

async function readBody(request, limit) {
  if (Number(request.headers['content-length']) > limit) throw new HttpError(413, 'The file or message is too large.');
  const chunks = [];
  let count = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    count += chunk.length;
    if (count > limit) {
      request.resume();
      throw new HttpError(413, 'The file or message is too large.');
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function readJson(request, limit) {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers['content-type'] || '')) {
    throw new HttpError(415, 'Send a JSON request.');
  }
  const raw = await readBody(request, limit);
  try {
    const value = JSON.parse(raw.toString());
    if (value && typeof value === 'object' && !Array.isArray(value)) return value;
  } catch {
    // Handled by the input error below.
  }
  throw new HttpError(400, 'Invalid request data.');
}

function text(value, max, label) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) {
    throw new HttpError(400, `${label} is required and must be at most ${max} characters.`);
  }
  return value.trim();
}

function optionalText(value, max, label) {
  if (value == null) return '';
  if (typeof value !== 'string' || value.trim().length > max) {
    throw new HttpError(400, `${label} must be at most ${max} characters.`);
  }
  return value.trim();
}

function textList(value, count, max, label) {
  if (!Array.isArray(value) || value.length > count) throw new HttpError(400, `Enter at most ${count} ${label.toLowerCase()}.`);
  return value.map(item => text(item, max, label));
}

function sanitizeContent(content) {
  if (!content || !Array.isArray(content.projects) || content.projects.length > 60 || !validImageUrl(content.portrait)) {
    throw new HttpError(400, 'Invalid portfolio settings.');
  }

  const seen = new Set();
  const visible = content.projects.map(project => {
    if (!project || !/^[a-z0-9-]{1,70}$/.test(project.id || '') || seen.has(project.id) ||
      !categories.has(project.category) || !themes.has(project.theme) || !visuals.has(project.visual) ||
      !validImageUrl(project.image || '')) throw new HttpError(400, 'A project contains invalid settings.');
    seen.add(project.id);
    return {
      id: project.id,
      title: text(project.title, 120, 'Project title'),
      category: project.category,
      type: text(project.type, 100, 'Project type'),
      description: text(project.description, 700, 'Description'),
      stack: textList(project.stack, 12, 45, 'Technologies'),
      highlights: textList(project.highlights, 8, 300, 'Highlights'),
      theme: project.theme,
      visual: project.visual,
      image: project.image || '',
    };
  });

  return {
    projects: visible,
    otherProjects: textList(content.otherProjects, 60, 120, 'Project names'),
    portrait: content.portrait,
  };
}

function fileType(data, isCv) {
  const signature = data.subarray(0, 12);
  if (isCv) {
    if (signature.toString('ascii', 0, 5) === '%PDF-' && data.subarray(-2048).includes(Buffer.from('%%EOF'))) {
      return { extension: 'pdf', mime: 'application/pdf' };
    }
    throw new HttpError(415, 'Choose a valid PDF file.');
  }
  if (data.length > 12 && signature.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) {
    return { extension: 'png', mime: 'image/png' };
  }
  if (data.length > 12 && signature.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex'))) {
    return { extension: 'jpg', mime: 'image/jpeg' };
  }
  if (data.length > 12 && signature.toString('ascii', 0, 4) === 'RIFF' && signature.toString('ascii', 8, 12) === 'WEBP') {
    return { extension: 'webp', mime: 'image/webp' };
  }
  throw new HttpError(415, 'Choose a PNG, JPEG, or WebP image.');
}

function rateLimitMessage(request, now) {
  const forwarded = request.headers['x-vercel-forwarded-for'];
  const address = typeof forwarded === 'string' && isIP(forwarded) ? forwarded : request.socket.remoteAddress || 'unknown';
  for (const [key, attempt] of messageAttempts) {
    if (attempt.until <= now) messageAttempts.delete(key);
  }
  if (messageAttempts.size >= 1000 && !messageAttempts.has(address)) {
    throw new HttpError(429, 'Too many messages. Try again in a minute.');
  }
  const attempt = messageAttempts.get(address) ?? { count: 0, until: now + 60000 };
  if (attempt.count >= 5) throw new HttpError(429, 'Too many messages. Try again in a minute.');
  attempt.count += 1;
  messageAttempts.set(address, attempt);
}

export default async function portfolio(request, response, options = {}) {
  const params = new URL(request.url, 'http://localhost').searchParams;
  const action = params.get('action');
  const storage = portfolioStorage(options.directory);
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('X-Content-Type-Options', 'nosniff');

  try {
    if (params.has('media')) {
      if (request.method !== 'GET' && request.method !== 'HEAD') requireMethod(request, response, 'GET');
      const media = await readLocalMedia(options.directory, params.get('media'), params.get('download') === '1');
      if (!media) throw new HttpError(404, 'Media not found.');
      response.setHeader('Content-Type', media.type);
      response.setHeader('Content-Length', media.body.length);
      if (media.attachment) response.setHeader('Content-Disposition', 'attachment; filename="Pritesh-Pawar-CV.pdf"');
      response.end(request.method === 'HEAD' ? undefined : media.body);
      return;
    }

    if (!action) {
      requireMethod(request, response, 'GET');
      respond(response, 200, (await storage.readContent())?.value ?? defaults);
      return;
    }

    if (action === 'message') {
      requireMethod(request, response, 'POST');
      const body = await readJson(request, 16000);
      if (body._honey) {
        respond(response, 202, { saved: true });
        return;
      }
      const name = text(body.name, 100, 'Name');
      const message = text(body.message, 3000, 'Message');
      const email = optionalText(body.email, 254, 'Email');
      const phone = optionalText(body.phone, 50, 'Phone number');
      if (email && !/^[^\s@]+@[^\s@]+$/.test(email)) {
        throw new HttpError(400, 'Enter a valid email address.');
      }
      const now = Date.now();
      if (!messageId.test(body.id || '') || Math.abs(9999999999999 - Number(body.id.slice(0, 13)) - now) > 86400000) {
        throw new HttpError(400, 'Refresh the page before trying again.');
      }
      rateLimitMessage(request, now);
      await storage.saveMessage(body.id, { id: body.id, name, email, phone, message, createdAt: new Date(now).toISOString() });
      respond(response, 201, { saved: true });
      return;
    }

    const passwordAuth = passwordSettings(options);
    if (action === 'auth') {
      requireMethod(request, response, 'GET');
      if (passwordAuth) assertPasswordAdminRequest(request, passwordAuth);
      respond(response, 200, {
        mode: passwordAuth ? 'password' : 'key',
        signedIn: Boolean(passwordAuth && await hasPasswordSession(request, passwordAuth)),
      });
      return;
    }

    if (passwordAuth) {
      assertPasswordAdminRequest(request, passwordAuth);
      if (action === 'login') {
        requireMethod(request, response, 'POST');
        const token = await signInWithPassword(request, await readJson(request, 4000), passwordAuth);
        response.setHeader('Set-Cookie', passwordCookie(request, passwordAuth, token));
        respond(response, 200, { signedIn: true });
        return;
      }
      if (action === 'logout') {
        requireMethod(request, response, 'POST');
        response.setHeader('Set-Cookie', passwordCookie(request, passwordAuth));
        respond(response, 200, { signedIn: false });
        return;
      }
      if (!(await hasPasswordSession(request, passwordAuth))) {
        throw new HttpError(401, 'Sign in to the portfolio admin.');
      }
    } else {
      requireAdmin(request, env.PORTFOLIO_ADMIN_KEY);
    }

    if (action === 'admin') {
      requireMethod(request, response, 'GET');
      if (!options.directory && !env.PORTFOLIO_PRIVATE_READ_WRITE_TOKEN) {
        throw new HttpError(503, 'Connect the private portfolio store before signing in.');
      }
      const document = await storage.readContent();
      respond(response, 200, { content: document?.value ?? defaults, version: document?.version ?? null });
      return;
    }
    if (action === 'inbox') {
      requireMethod(request, response, 'GET');
      const cursor = params.get('cursor');
      if (cursor && cursor.length > 1024) throw new HttpError(400, 'Invalid inbox cursor.');
      respond(response, 200, await storage.inbox(cursor));
      return;
    }
    if (action === 'save') {
      requireMethod(request, response, 'PUT');
      const { content, version } = await readJson(request, 400000);
      if (version !== null && (typeof version !== 'string' || !version || version.length > 128)) {
        throw new HttpError(400, 'Invalid portfolio version.');
      }
      const validated = sanitizeContent(content);
      const nextVersion = await storage.saveContent(validated, version);
      respond(response, 200, { content: validated, version: nextVersion });
      return;
    }
    if (action === 'upload') {
      requireMethod(request, response, 'POST');
      const kind = params.get('kind');
      if (kind !== 'cv' && kind !== 'image') throw new HttpError(400, 'Unknown upload type.');
      const file = await readBody(request, uploadLimit);
      const { extension, mime } = fileType(file, kind === 'cv');
      const pathname = kind === 'cv'
        ? `Pritesh-Pawar-CV-${Date.now()}-${randomUUID()}.pdf`
        : `portfolio-media/${randomUUID()}.${extension}`;
      respond(response, 201, { url: await storage.saveMedia(pathname, file, mime) });
      return;
    }

    throw new HttpError(404, 'Action not found.');
  } catch (error) {
    if (error instanceof HttpError) {
      respond(response, error.status, { error: error.message });
    } else {
      console.error('Portfolio request failed:', error.name);
      respond(response, 503, { error: 'The portfolio service is temporarily unavailable.' });
    }
  }
}
