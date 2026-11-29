#!/usr/bin/env node
// Fetch the pinned Alpine EROFS used by the in-browser unkernel runtime.
// The binary is a distribution image (its own package licenses), not source.
import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const version = '0.2.0-261128-df6d726';
const url = `https://github.com/pithings/unkernel/releases/download/v${version}/alpine.erofs`;
const expectedBytes = 4_046_848;
const expectedSha = '9d6c94d4bede21d514c1648d82a148b9033445de5e9cf2016ac1ba272b8ce961';
const target = resolve('frontend/public/unkernel/alpine.erofs');

async function valid(path) {
  try {
    const bytes = await readFile(path);
    return bytes.length === expectedBytes && createHash('sha256').update(bytes).digest('hex') === expectedSha;
  } catch { return false; }
}

if (!(await valid(target))) {
  await mkdir(dirname(target), { recursive: true });
  const response = await fetch(url, { redirect: 'follow' });
  if (!response.ok) throw new Error(`UNKERNEL_DISTRO_DOWNLOAD_FAILED:${response.status}`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.length !== expectedBytes) throw new Error(`UNKERNEL_DISTRO_SIZE_MISMATCH:${bytes.length}`);
  if (createHash('sha256').update(bytes).digest('hex') !== expectedSha) throw new Error('UNKERNEL_DISTRO_SHA_MISMATCH');
  const temporary = `${target}.tmp-${process.pid}`;
  await writeFile(temporary, bytes);
  await rename(temporary, target);
  await rm(`${target}.tmp-${process.pid}`, { force: true }).catch(() => {});
  console.log(`[pass] unkernel distro ${expectedSha.slice(0, 12)} (${bytes.length} bytes)`);
} else {
  console.log(`[pass] unkernel distro cached ${expectedSha.slice(0, 12)}`);
}
