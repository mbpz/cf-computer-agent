export interface ConnectorNetClient {
  send(frame: Uint8Array): boolean;
  resolve(name: string): Promise<{ address?: string }>;
  acknowledge(id: number): boolean;
  close(): void;
}
export interface ConnectorNetEvents {
  onConnect(): void;
  onData(data: Uint8Array): void;
  onEnd(): void;
  onDrain(): void;
  onClose(error: Error | null): void;
}
export interface ConnectorNetConnection {
  readonly buffered: number;
  write(data: Uint8Array): void;
  end(): void;
  destroy(): void;
  pause(): void;
  resume(): void;
}
export function createUnkernelConnectorNet(options: { client: ConnectorNetClient; maxStreams?: number }): {
  backend: {
    send(frame: Uint8Array): void;
    attach(host: unknown): void;
    connect(address: { host: string; port: number }, events: ConnectorNetEvents): ConnectorNetConnection;
    lookup(name: string): Promise<string[]>;
    close(): void;
  };
  receive(frame: ArrayBuffer | Uint8Array): void;
  close(): void;
};
