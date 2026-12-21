import { env } from 'node:process';
import { list } from '@vercel/blob';
import { latestLocalCv } from '../server/storage.js';

const driveFileId = '1i8uLvk5DfKQxbzwNmyj5HCAWZ8d4Q989';

async function latestResume(token) {
  let newest;
  let cursor;

  do {
    const page = await list({ token, cursor });

    for (const blob of page.blobs) {
      if (!/^[^/]+\.pdf$/i.test(blob.pathname)) continue;
      if (!newest || blob.uploadedAt > newest.uploadedAt) newest = blob;
    }

    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);

  return newest;
}

export default async function resume(request, response, options = {}) {
  response.setHeader('Cache-Control', 'no-store');

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }

  const download = new URL(request.url, 'http://localhost').searchParams.get('download') === '1';
  const token = options.directory ? undefined : env.BLOB_READ_WRITE_TOKEN;
  let location = download
    ? `https://drive.google.com/uc?export=download&id=${driveFileId}`
    : `https://drive.google.com/file/d/${driveFileId}/view`;

  if (options.directory) {
    location = await latestLocalCv(options.directory, download) ?? location;
  } else if (token) {
    try {
      const blob = await latestResume(token);

      if (blob) {
        location = download ? blob.downloadUrl : blob.url;
        response.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=30');
      }
    } catch (error) {
      console.warn('CV storage lookup failed:', error.name);
    }
  }

  response.writeHead(302, { Location: location }).end();
}
