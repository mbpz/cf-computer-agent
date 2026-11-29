import type { Checkpoint, CheckpointIdentity } from './checkpoints.mjs';
export const UNKERNEL_CHECKPOINT_IDENTITY: CheckpointIdentity;
export function sha256Hex(bytes: ArrayBuffer | Uint8Array): Promise<string>;
export function encodeKernelCheckpoint(vm: { snapshot(options: { stop: true }): Promise<unknown> }): Promise<Checkpoint>;
export function decodeKernelCheckpoint(checkpoint: Checkpoint): unknown;
