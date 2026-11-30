export interface UnkernelSessionOptions {
  onOutput(text: string): void;
  onClosed(): void;
  checkpoint?: import('./storage/checkpoints.mjs').Checkpoint;
  net?: unknown;
}
export interface UnkernelSession {
  readonly ready: Promise<void>;
  write(text: string): Promise<void>;
  checkpoint(): Promise<import('./storage/checkpoints.mjs').Checkpoint>;
  file(input: import('../../../tools/browser-vm/file-protocol.mjs').FileRequest): Promise<import('../../../tools/browser-vm/file-protocol.mjs').FileResult>;
  close(): Promise<void>;
}
export function createUnkernelSession(options: UnkernelSessionOptions): UnkernelSession;
