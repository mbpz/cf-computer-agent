export interface UnkernelSessionOptions {
  onOutput(text: string): void;
  onClosed(): void;
  checkpoint?: import('./storage/checkpoints.mjs').Checkpoint;
}
export interface UnkernelSession {
  readonly ready: Promise<void>;
  write(text: string): Promise<void>;
  checkpoint(): Promise<import('./storage/checkpoints.mjs').Checkpoint>;
  close(): Promise<void>;
}
export function createUnkernelSession(options: UnkernelSessionOptions): UnkernelSession;
