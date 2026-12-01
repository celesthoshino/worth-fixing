/**
 * Downloads the pinned Open Repair Data CSVs into data/raw/ and verifies their SHA-256 hashes.
 * Usage: npm run data:fetch
 */
import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream, existsSync, mkdirSync, renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { ReadableStream as WebReadableStream } from 'node:stream/web';
import { RAW_DIR, SOURCE_FILES, mediaUrl, type SourceFileSpec } from './source.ts';

async function sha256Of(path: string): Promise<string> {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(path)) hash.update(chunk as Buffer);
  return hash.digest('hex');
}

async function ensureFile(spec: SourceFileSpec): Promise<void> {
  const target = join(RAW_DIR, spec.name);
  if (existsSync(target) && (await sha256Of(target)) === spec.sha256) {
    console.log(`✓ ${spec.name} already present and verified`);
    return;
  }

  const url = mediaUrl(spec.name);
  console.log(`↓ ${spec.name} (${(spec.bytes / 1e6).toFixed(1)} MB) from ${url}`);
  const response = await fetch(url);
  if (!response.ok || !response.body) {
    throw new Error(`Download failed for ${spec.name}: HTTP ${response.status}`);
  }

  const partial = `${target}.part`;
  await pipeline(Readable.fromWeb(response.body as unknown as WebReadableStream<Uint8Array>), createWriteStream(partial));
  const actual = await sha256Of(partial);
  if (actual !== spec.sha256) {
    rmSync(partial, { force: true });
    throw new Error(`Checksum mismatch for ${spec.name}: expected ${spec.sha256}, got ${actual}`);
  }
  renameSync(partial, target);
  console.log(`✓ ${spec.name} verified`);
}

mkdirSync(RAW_DIR, { recursive: true });
for (const spec of SOURCE_FILES) await ensureFile(spec);
