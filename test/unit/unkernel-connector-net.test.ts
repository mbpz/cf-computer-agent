// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { createUnkernelConnectorNet } from "../../frontend/features/environments/unkernel-connector-net.mjs";

function fakeClient() {
  const sent: Uint8Array[] = [];
  return {
    sent,
    send: vi.fn((frame: Uint8Array) => { sent.push(frame); return true; }),
    resolve: vi.fn(async () => ({ address: "140.82.113.4" })),
    acknowledge: vi.fn(() => true),
    close: vi.fn(),
  };
}
function frame(type: number, id: number, data: Uint8Array) {
  const bytes = new Uint8Array(5 + data.length); bytes[0] = type;
  new DataView(bytes.buffer).setUint32(1, id, true); bytes.set(data, 5); return bytes;
}

describe("unkernel connector net", () => {
  it("maps WISP open/data/close to a NetConnection", () => {
    const client = fakeClient();
    const { backend, receive } = createUnkernelConnectorNet({ client });
    const events = { onConnect: vi.fn(), onData: vi.fn(), onEnd: vi.fn(), onDrain: vi.fn(), onClose: vi.fn() };
    const connection = backend.connect({ host: "github.com", port: 443 }, events);
    expect(events.onConnect).toHaveBeenCalledOnce();
    expect(client.send.mock.calls[0][0][0]).toBe(1);
    connection.write(new Uint8Array([1, 2, 3]));
    expect(client.sent.at(-1)![0]).toBe(2);
    receive(frame(2, 1, new Uint8Array([9])));
    expect(events.onData).toHaveBeenCalledWith(new Uint8Array([9]));
    receive(frame(4, 1, new Uint8Array([2])));
    expect(events.onEnd).toHaveBeenCalledOnce();
    expect(events.onClose).toHaveBeenCalledWith(null);
  });

  it("returns only a real IPv4 DNS answer and closes the transport", async () => {
    const client = fakeClient();
    const { backend, close } = createUnkernelConnectorNet({ client });
    await expect(backend.lookup("github.com")).resolves.toEqual(["140.82.113.4"]);
    client.resolve.mockResolvedValueOnce({ address: "not-an-ip" });
    await expect(backend.lookup("github.com")).rejects.toMatchObject({ code: "ENOTFOUND" });
    close();
    expect(client.close).toHaveBeenCalledOnce();
  });
});
