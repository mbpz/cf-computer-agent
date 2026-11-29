export interface UnkernelSessionOptions {
  onOutput(text: string): void;
  onClosed(): void;
}
export interface UnkernelSession {
  readonly ready: Promise<void>;
  write(text: string): Promise<void>;
  close(): Promise<void>;
}
export function createUnkernelSession(options: UnkernelSessionOptions): UnkernelSession;
