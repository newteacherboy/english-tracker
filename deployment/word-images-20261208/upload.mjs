import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const project = 'nxfqlutulxqzqgwewssd';
const base = `https://${project}.supabase.co/storage/v1/object`;
if (!process.env.SUPABASE_ACCESS_TOKEN) throw new Error('Supabase deployment credential unavailable');
const keys = JSON.parse(execFileSync('supabase', ['projects', 'api-keys', '--project-ref', project, '--output', 'json'], {
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'ignore'],
}));
const key = keys.find(entry => entry.name === 'service_role')?.api_key;
if (!key) throw new Error('Supabase credential cannot upload to Storage');

const catalog = JSON.parse(readFileSync(new URL('batch.json', import.meta.url), 'utf8'));
const files = catalog.flatMap(({id}) => [256, 512].map(size => {
  if (!/^6[012]\d{2}$/.test(id)) throw new Error('Unexpected word image ID');
  const path = `${size}/${id}.webp`;
  const bytes = readFileSync(new URL(path, import.meta.url));
  if (bytes.length > (size === 256 ? 24000 : 55000) || bytes.toString('ascii', 8, 12) !== 'WEBP') {
    throw new Error(`Invalid WebP file ${path}`);
  }
  return {path, bytes, checksum: createHash('sha256').update(bytes).digest('hex')};
}));
if (new Set(files.map(file => file.path)).size !== files.length) throw new Error('Duplicate object paths');

async function check(url, bytes) {
  const response = await fetch(url, {signal: AbortSignal.timeout(30000)});
  if (!response.ok) return response.status;
  if (response.headers.get('content-type')?.split(';')[0] !== 'image/webp' ||
      !Buffer.from(await response.arrayBuffer()).equals(bytes)) throw new Error('Public object differs from the approved image');
  return 200;
}

async function publish({path, bytes, checksum}, attempt) {
  const publicUrl = `${base}/public/word-images/${path}?verify=${checksum.slice(0, 16)}&pass=${attempt}`;
  const status = await check(publicUrl, bytes);
  if (![400, 404, 200].includes(status)) throw new Error(`Unexpected read status ${status} for ${path}`);
  if (status !== 200) {
    const response = await fetch(`${base}/word-images/${path}`, {
      method: 'POST',
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        'Content-Type': 'image/webp',
        'Cache-Control': 'max-age=31536000, immutable',
        'x-upsert': 'false',
      },
      body: bytes,
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) throw new Error(`Object upload returned HTTP ${response.status} for ${path}`);
    // Use a fresh query string in case the CDN cached the earlier 404.
    if (await check(publicUrl + '&uploaded=1', bytes) !== 200) throw new Error(`Object verification failed for ${path}`);
  }
}
async function publishWithRetry(file) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      await publish(file, attempt);
      return;
    } catch (error) {
      const transient = error.name === 'TimeoutError' || error.name === 'AbortError' || error.message === 'fetch failed';
      if (!transient || attempt === 3) throw error;
      console.log(`Retrying Storage read for ${file.path}`);
      await new Promise(resolve => setTimeout(resolve, 500 * attempt));
    }
  }
}
for (let offset = 0; offset < files.length; offset += 3) {
  await Promise.all(files.slice(offset, offset + 3).map(publishWithRetry));
}
console.log(`Verified ${files.length} public WebP files in word-images.`);
