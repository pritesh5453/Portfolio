import { mkdir, readFile, readdir, rename, unlink, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { env } from 'node:process';
import { BlobPreconditionFailedError, get, list, put } from '@vercel/blob';

const contentPath = 'portfolio/content.json';
const inboxPrefix = 'portfolio/inbox/';
const imagePath = /^portfolio-media\/[a-f0-9-]{36}\.(?:jpg|png|webp)$/;
const cvPath = /^Pritesh-Pawar-CV-\d{13}-[a-f0-9-]{36}\.pdf$/;
let localContentWrites = Promise.resolve();

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function readLocal(path) {
  try {
    return await readFile(path);
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

async function listLocal(path) {
  try {
    return await readdir(path);
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

async function atomicWrite(path, content) {
  await mkdir(dirname(path), { recursive: true });
  const temporary = `${path}.${randomUUID()}.tmp`;
  await writeFile(temporary, content, { flag: 'wx' });
  try {
    await rename(temporary, path);
  } catch (error) {
    await unlink(temporary).catch(() => {});
    throw error;
  }
}

function mediaUrl(path) {
  return `/api/portfolio?media=${encodeURIComponent(path)}`;
}

export function validImageUrl(value) {
  if (value === '') return true;
  if (typeof value !== 'string' || value.length > 350) return false;
  try {
    const url = new URL(value, 'https://portfolio.local');
    if (url.origin === 'https://portfolio.local') {
      return value === mediaUrl(url.searchParams.get('media')) && imagePath.test(url.searchParams.get('media'));
    }
    return url.protocol === 'https:' && /^[a-z\d-]+\.public\.blob\.vercel-storage\.com$/i.test(url.hostname) &&
      !url.username && !url.password && !url.port && !url.search && !url.hash && imagePath.test(url.pathname.slice(1));
  } catch {
    return false;
  }
}

export async function readLocalMedia(directory, pathname, download = false) {
  if (!directory || !pathname || (!imagePath.test(pathname) && !cvPath.test(pathname))) return null;
  const body = await readLocal(join(directory, 'public', pathname));
  if (!body) return null;
  const extension = pathname.split('.').at(-1);
  return {
    body,
    type: { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', pdf: 'application/pdf' }[extension],
    attachment: download && extension === 'pdf',
  };
}

export async function latestLocalCv(directory, download) {
  const files = await listLocal(join(directory, 'public'));
  const latest = files.filter(file => cvPath.test(file)).sort().at(-1);
  return latest ? `${mediaUrl(latest)}${download ? '&download=1' : ''}` : null;
}

export function portfolioStorage(directory) {
  const privateToken = env.PORTFOLIO_PRIVATE_READ_WRITE_TOKEN;
  const publicToken = env.BLOB_READ_WRITE_TOKEN;
  const privateOptions = { access: 'private', token: privateToken };

  function requirePrivate() {
    if (!directory && !privateToken) throw new HttpError(503, 'Private portfolio storage is not connected.');
  }

  async function readPrivate(path) {
    requirePrivate();
    if (directory) {
      const raw = await readLocal(join(directory, path));
      return raw ? { value: JSON.parse(raw.toString()), version: createHash('sha256').update(raw).digest('hex') } : null;
    }
    const blob = await get(path, { ...privateOptions, useCache: false });
    if (!blob?.stream) return null;
    return { value: await new Response(blob.stream).json(), version: blob.blob.etag };
  }

  async function readContent() {
    if (!directory && !privateToken) return null;
    return readPrivate(contentPath);
  }

  async function saveContent(content, version) {
    requirePrivate();
    const raw = JSON.stringify(content);
    const conflict = () => new HttpError(409, 'The portfolio changed in another session. Reload before saving.');
    if (directory) {
      const task = localContentWrites.then(async () => {
        const existing = await readContent();
        if ((existing?.version ?? null) !== version) throw conflict();
        await atomicWrite(join(directory, contentPath), raw);
        return createHash('sha256').update(raw).digest('hex');
      });
      localContentWrites = task.catch(() => {});
      return task;
    }
    try {
      const blob = await put(contentPath, raw, {
        ...privateOptions,
        contentType: 'application/json',
        allowOverwrite: version !== null,
        ...(version !== null ? { ifMatch: version } : {}),
      });
      return blob.etag;
    } catch (error) {
      if (error instanceof BlobPreconditionFailedError || (version === null && await readContent())) throw conflict();
      throw error;
    }
  }

  async function saveMessage(id, message) {
    requirePrivate();
    const pathname = `${inboxPrefix}${id}.json`;
    const raw = JSON.stringify(message);
    if (directory) {
      const local = join(directory, pathname);
      await mkdir(dirname(local), { recursive: true });
      try {
        await writeFile(local, raw, { flag: 'wx' });
      } catch (error) {
        if (error.code !== 'EEXIST') throw error;
      }
      return;
    }
    try {
      await put(pathname, raw, { ...privateOptions, contentType: 'application/json' });
    } catch (error) {
      if (!(await readPrivate(pathname))) throw error;
    }
  }

  async function inbox(cursor) {
    requirePrivate();
    const pageSize = 20;
    let keys;
    let next = null;
    if (directory) {
      const files = (await listLocal(join(directory, inboxPrefix))).filter(file => file.endsWith('.json')).sort();
      const start = cursor ? files.findIndex(file => file > cursor) : 0;
      if (start < 0) return { messages: [], cursor: null };
      const visible = files.slice(start, start + pageSize);
      keys = visible.map(file => inboxPrefix + file);
      if (start + visible.length < files.length) next = visible.at(-1);
    } else {
      const page = await list({ token: privateToken, prefix: inboxPrefix, limit: pageSize, cursor: cursor || undefined });
      keys = page.blobs.map(blob => blob.pathname);
      next = page.hasMore ? page.cursor : null;
    }
    const messages = await Promise.all(keys.map(async key => (await readPrivate(key))?.value));
    return { messages: messages.filter(Boolean), cursor: next };
  }

  async function saveMedia(pathname, data, contentType) {
    if (directory) {
      await atomicWrite(join(directory, 'public', pathname), data);
      return mediaUrl(pathname);
    }
    if (!publicToken) throw new HttpError(503, 'The public image and CV store is not connected.');
    const blob = await put(pathname, data, { token: publicToken, access: 'public', contentType });
    return blob.url;
  }

  return { readContent, saveContent, saveMessage, inbox, saveMedia };
}
