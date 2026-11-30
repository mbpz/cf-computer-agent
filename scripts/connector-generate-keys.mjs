#!/usr/bin/env node
// Generate the Ed25519 pair used by the Cloudflare Worker (private, secret) and
// the local formal connector (public only). Never commit the worker secret.
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const origin = process.argv[2] ?? 'https://memory.crgmhrc.asia';
const policyVersion = process.argv[3] ?? 'connector-policy-1';
const keyId = process.argv[4] ?? 'connector-1';
if (new URL(origin).origin !== origin || !origin.startsWith('https://')) throw new Error('origin must be an exact HTTPS origin');
const pair = await crypto.subtle.generateKey('Ed25519', true, ['sign', 'verify']);
const privateJwk = await crypto.subtle.exportKey('jwk', pair.privateKey);
const publicJwk = await crypto.subtle.exportKey('jwk', pair.publicKey);
const worker = { origin, policyVersion, signingKey: { keyId, privateJwk }, verificationKeys: [{ keyId, publicJwk }] };
const local = { allowedOrigin: origin, policyVersion, keyId, publicJwk };
const directory = resolve('.connector');
await mkdir(directory, { recursive: true });
await writeFile(resolve(directory, 'worker-secret.json'), `${JSON.stringify(worker, null, 2)}\n`, { mode: 0o600 });
await writeFile(resolve(directory, 'local-public.json'), `${JSON.stringify(local, null, 2)}\n`, { mode: 0o644 });
console.log(JSON.stringify({ directory, origin, policyVersion, keyId, workerSecret: 'worker-secret.json', localPublic: 'local-public.json' }));
