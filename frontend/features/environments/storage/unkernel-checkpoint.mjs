// unkernel checkpoint codec. Kept in a deferred VM chunk; never imported by the
// eager shell.
import { decodeSnapshot, encodeSnapshot } from 'unkernel';

export const UNKERNEL_CHECKPOINT_IDENTITY = Object.freeze({
  engineVersion: 'unkernel-0.2.0-261128-df6d726',
  imageVersion: 'alpine-3.24.4-9d6c94d4',
  memoryBytes: 256 * 1024 * 1024,
  filesystem: 'unkernel-alpine-erofs+memory-disk',
});

export async function sha256Hex(bytes) {
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function encodeKernelCheckpoint(vm) {
  // Keep the guest running: `commit` saves at the consistent point and then
  // releases it, so saving does not race the session's onClosed handler.
  const snapshot = await vm.snapshot({ commit: async () => {}, hold: async () => 'continue' });
  const encoded = encodeSnapshot(snapshot);
  const state = encoded.buffer.slice(encoded.byteOffset, encoded.byteOffset + encoded.byteLength);
  return {
    schemaVersion: 1,
    identity: UNKERNEL_CHECKPOINT_IDENTITY,
    state,
    bytes: state.byteLength,
    sha256: await sha256Hex(state),
  };
}

export function decodeKernelCheckpoint(checkpoint) {
  if (checkpoint?.schemaVersion !== 1 || checkpoint.bytes !== checkpoint.state?.byteLength
    || JSON.stringify(checkpoint.identity) !== JSON.stringify(UNKERNEL_CHECKPOINT_IDENTITY)) {
    throw new Error('CHECKPOINT_INCOMPATIBLE');
  }
  return decodeSnapshot(new Uint8Array(checkpoint.state));
}
