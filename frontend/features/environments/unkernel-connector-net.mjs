// Map the product connector's WISP-v1 stream frames onto unkernel's NetBackend.
// Authorization, DNS policy, destination allow-list and lease renewal stay in the
// connector client; this adapter only owns stream ids, credit and unkernel events.
const encoder = new TextEncoder();

function frame(type, id, data) {
  const bytes = new Uint8Array(5 + data.length);
  bytes[0] = type;
  new DataView(bytes.buffer).setUint32(1, id, true);
  bytes.set(data, 5);
  return bytes;
}
function validIpv4(value) {
  return typeof value === 'string' && /^(0|[1-9][0-9]{0,2})(\.(0|[1-9][0-9]{0,2})){3}$/u.test(value)
    && value.split('.').every((octet) => Number(octet) <= 255);
}

/**
 * @param {{ send(frame: Uint8Array): boolean, resolve(name: string): Promise<{address?: string}>, acknowledge(id: number): boolean, close(): void }} client
 */
export function createUnkernelConnectorNet({ client, maxStreams = 8 }) {
  if (!client || typeof client.send !== 'function' || typeof client.resolve !== 'function'
    || typeof client.acknowledge !== 'function' || typeof client.close !== 'function'
    || !Number.isSafeInteger(maxStreams) || maxStreams < 1 || maxStreams > 8) throw new Error('INVALID_CONNECTOR_NET');
  let closed = false, nextId = 0;
  const streams = new Map();
  const live = () => !closed;
  function fail(error) {
    for (const record of [...streams.values()]) record.events.onClose(error);
    streams.clear();
    close();
  }
  function close() {
    if (closed) return;
    closed = true;
    for (const record of streams.values()) record.events.onClose(null);
    streams.clear();
    client.close();
  }
  function receive(buffer) {
    if (!live()) return;
    const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
    if (bytes.byteLength < 6) return fail(new Error('CONNECTOR_FRAME_INVALID'));
    const id = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(1, true);
    const record = streams.get(id);
    if (!record) return;
    if (bytes[0] === 2) record.events.onData(bytes.slice(5));
    else if (bytes[0] === 3) record.events.onDrain();
    else if (bytes[0] === 4) {
      streams.delete(id);
      record.events.onEnd();
      record.events.onClose(bytes[5] === 2 ? null : new Error('CONNECTOR_STREAM_CLOSED'));
    }
  }
  const backend = {
    // unkernel's browser WASI host probes a net object with send(); the kernel
    // itself uses connect/lookup/close. Keep a bounded no-op so a host helper
    // cannot panic the guest when it is offered the same backend object.
    send() {},
    attach() {},
    connect({ host, port }, events) {
      if (!live() || streams.size >= maxStreams || typeof host !== 'string' || !host || host.length > 253
        || !Number.isSafeInteger(port) || port < 1 || port > 65535) throw new Error('CONNECTOR_CONNECT_INVALID');
      const id = ++nextId;
      if (id > 0xffffffff) throw new Error('CONNECTOR_CONNECT_INVALID');
      const hostname = encoder.encode(host);
      const target = new Uint8Array(3 + hostname.length);
      target[0] = 1;
      new DataView(target.buffer).setUint16(1, port, true);
      target.set(hostname, 3);
      const record = { id, events };
      streams.set(id, record);
      if (!client.send(frame(1, id, target))) { streams.delete(id); events.onClose(new Error('CONNECTOR_SEND_FAILED')); throw new Error('CONNECTOR_SEND_FAILED'); }
      events.onConnect();
      return {
        get buffered() { return 0; },
        write(bytes) {
          if (!live() || !streams.has(id)) throw new Error('CONNECTOR_STREAM_CLOSED');
          if (!(bytes instanceof Uint8Array)) throw new Error('CONNECTOR_WRITE_INVALID');
          if (!client.send(frame(2, id, bytes))) fail(new Error('CONNECTOR_SEND_FAILED'));
        },
        end() {
          if (!live() || !streams.has(id)) return;
          client.send(frame(4, id, new Uint8Array([2])));
        },
        destroy() {
          if (!streams.delete(id)) return;
          client.send(frame(4, id, new Uint8Array([2])));
        },
        pause() {},
        resume() {},
      };
    },
    async lookup(name) {
      if (!live()) throw Object.assign(new Error('CONNECTOR_CLOSED'), { code: 'ENOTFOUND' });
      try {
        const result = await client.resolve(name);
        console.info('[connector lookup]', name, result);
        if (!validIpv4(result?.address)) throw new Error('ENOTFOUND');
        return [result.address];
      } catch (cause) {
        console.error('[connector lookup failed]', name, cause);
        throw Object.assign(new Error('ENOTFOUND'), { code: 'ENOTFOUND' });
      }
    },
    close,
  };
  return { backend, receive, close };
}
