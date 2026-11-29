import type { Checkpoint, CheckpointIdentity } from './checkpoints.mjs';
export const UNKERNEL_CHECKPOINT_IDENTITY: CheckpointIdentity;
export function sha256Hex(bytes: ArrayBuffer | Uint8Array): Promise<string>;
export function encodeKernelCheckpoint(vm: { snapshot(options: { commit: () => Promise<void>; hold: () => Promise<'continue'> }): Promise<unknown> }, workspace?: { readdir(path: string): { name: string; type: string }[]; readFile(path: string): Uint8Array }): Promise<Checkpoint>;
export function decodeKernelCheckpoint(checkpoint: Checkpoint): { snapshot: unknown; files: { path: string; data: Uint8Array }[] };
