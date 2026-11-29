// unkernel checkpoint codec. Kept in a deferred VM chunk; never imported by the
// eager shell.
import { decodeSnapshot, encodeSnapshot } from 'unkernel';

export const UNKERNEL_CHECKPOINT_IDENTITY = Object.freeze({
  engineVersion: 'unkernel-0.2.0-261128-df6d726',
  imageVersion: 'alpine-3.24.4-9d6c94d4',
  memoryBytes: 256 * 1024 * 1024,
  filesystem: 'unkernel-alpine-erofs+memory-disk',
});

const MAGIC = new Uint8Array([0x4d, 0x55, 0x4b, 0x31]); // MUK1
const encoder = new TextEncoder();
const decoder = new TextDecoder();

export async function sha256Hex(bytes) {
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

function walkWorkspace(workspace, path = '/') {
  const out = [];
  for (const entry of workspace.readdir(path)) {
    const child = path === '/' ? `/${entry.name}` : `${path}/${entry.name}`;
    if (entry.type === 'dir') out.push(...walkWorkspace(workspace, child));
    else if (entry.type === 'file') out.push({ path: child, data: workspace.readFile(child) });
  }
  return out;
}

function bytesToBase64(bytes) {
  let binary = '';
  for (let index = 0; index < bytes.length; index += 0x8000) binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  return btoa(binary);
}

function base64ToBytes(value) {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

function packCheckpoint(snapshotBytes, files) {
  const header = encoder.encode(JSON.stringify({
    snapshotLength: snapshotBytes.byteLength,
    files: files.map((file) => ({ path: file.path, data: bytesToBase64(file.data) })),
  }));
  const state = new Uint8Array(MAGIC.byteLength + 4 + header.byteLength + snapshotBytes.byteLength);
  state.set(MAGIC, 0);
  new DataView(state.buffer).setUint32(4, header.byteLength, true);
  state.set(header, 8);
  state.set(snapshotBytes, 8 + header.byteLength);
  return state;
}

function unpackCheckpoint(state) {
  if (state.byteLength < 8 || MAGIC.some((byte, index) => state[index] !== byte)) throw new Error('CHECKPOINT_CORRUPT');
  const headerLength = new DataView(state.buffer, state.byteOffset).getUint32(4, true);
  if (headerLength < 1 || 8 + headerLength > state.byteLength) throw new Error('CHECKPOINT_CORRUPT');
  let header;
  try { header = JSON.parse(decoder.decode(state.subarray(8, 8 + headerLength))); } catch { throw new Error('CHECKPOINT_CORRUPT'); }
  const snapshotLength = header?.snapshotLength;
  if (!Number.isSafeInteger(snapshotLength) || snapshotLength < 1 || 8 + headerLength + snapshotLength > state.byteLength || !Array.isArray(header.files)) throw new Error('CHECKPOINT_CORRUPT');
  const snapshot = state.slice(8 + headerLength, 8 + headerLength + snapshotLength);
  const files = header.files.map((file) => {
    if (typeof file?.path !== 'string' || !file.path.startsWith('/') || typeof file.data !== 'string') throw new Error('CHECKPOINT_CORRUPT');
    return { path: file.path, data: base64ToBytes(file.data) };
  });
  return { snapshot, files };
}

export async function encodeKernelCheckpoint(vm, workspace) {
  // Keep the guest running: commit holds at the consistent point, then releases
  // it once the caller has encoded the snapshot.
  const snapshot = await vm.snapshot({ commit: async () => {}, hold: async () => 'continue' });
  const encoded = encodeSnapshot(snapshot);
  const state = packCheckpoint(encoded.slice(), workspace ? walkWorkspace(workspace) : []);
  return {
    schemaVersion: 1,
    identity: UNKERNEL_CHECKPOINT_IDENTITY,
    state: state.buffer.slice(state.byteOffset, state.byteOffset + state.byteLength),
    bytes: state.byteLength,
    sha256: await sha256Hex(state),
  };
}

export function decodeKernelCheckpoint(checkpoint) {
  if (checkpoint?.schemaVersion !== 1 || checkpoint.bytes !== checkpoint.state?.byteLength
    || JSON.stringify(checkpoint.identity) !== JSON.stringify(UNKERNEL_CHECKPOINT_IDENTITY)) {
    throw new Error('CHECKPOINT_INCOMPATIBLE');
  }
  const unpacked = unpackCheckpoint(new Uint8Array(checkpoint.state));
  return { snapshot: decodeSnapshot(unpacked.snapshot), files: unpacked.files };
}
