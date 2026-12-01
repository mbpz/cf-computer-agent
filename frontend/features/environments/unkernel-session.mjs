// Phase 1 unkernel session: base shell only. Product network/files/checkpoints
// remain fail-closed until their own phases land.
let outputDecoder = new TextDecoder();

export function createUnkernelSession({ onOutput, onClosed, checkpoint, net } = {}) {
  if (typeof onOutput !== 'function' || typeof onClosed !== 'function') throw new Error('INVALID_SESSION');
  let vm = null;
  let workspace = null;
  let pty = null;
  let closed = false;
  let booting = null;
  let exitReported = false;
  const emit = (text) => { if (!closed && text) onOutput(text); };
  const ready = (async () => {
    const [{ createKernel, MemoryFs, NetStack }, wasm, codec] = await Promise.all([
      import('unkernel'),
      import('unkernel/unkernel.wasm?url'),
      import('./storage/unkernel-checkpoint.mjs'),
    ]);
    workspace = new MemoryFs();
    let restore;
    if (checkpoint) {
      const decoded = codec.decodeKernelCheckpoint(checkpoint);
      restore = decoded.snapshot;
      for (const file of decoded.files) workspace.writeFile(file.path, file.data);
    }
    if (closed) throw new Error('VM_NOT_RUNNING');
    const netDevice = net ? new NetStack({ backend: net }) : false;
    vm = await createKernel({ kernel: wasm.default, distro: '/unkernel/alpine.erofs', worker: false, net: netDevice, memoryMiB: 256, ...(net ? {} : { mounts: { '/mnt/work': workspace } }), ...(restore ? { restore } : {}) });
    if (closed) { vm.stop(); throw new Error('VM_NOT_RUNNING'); }
    if (net) {
      // Alpine's init leaves resolv.conf pointing at 127.0.0.1 when DHCP has not
      // written it yet; the unkernel NetStack DNS proxy is always 10.0.2.3.
      try {
        await vm.exec('/bin/sh', ['-c', 'printf \'nameserver 10.0.2.3\\n\' > /etc/resolv.conf']);
      } catch { /* the image may not have started /bin/sh yet; DNS is still testable */ }
    }
    vm.exited.then((result) => emit(`\n[unkernel exit] ${JSON.stringify(result)}\n`), (error) => emit(`\n[unkernel exit] ${error instanceof Error ? error.message : String(error)}\n`));
    // The distro boots a real init rather than a console shell; use a PTY for
    // the interactive session while keeping kernel boot output visible.
    const stopConsole = vm.onOutput((bytes) => emit(outputDecoder.decode(bytes, { stream: true })));
    pty = await vm.spawn();
    stopConsole();
    pty.output.pipeTo(new WritableStream({ write(bytes) { emit(outputDecoder.decode(bytes, { stream: true })); } })).catch(() => {});
    vm.exited.then(() => {
      if (closed || exitReported) return;
      exitReported = true;
      emit(outputDecoder.decode());
      onClosed();
    }, (error) => {
      if (closed || exitReported) return;
      exitReported = true;
      emit(`\n[unkernel exited] ${error instanceof Error ? error.message : String(error)}\n`);
      onClosed();
    });
    return vm;
  })();
  booting = ready.catch((error) => {
    console.error('[unkernel boot failed]', error);
    if (!closed) emit(`\n[unkernel boot failed] ${error instanceof Error ? error.message : String(error)}\n`);
    if (!closed) onClosed();
    throw error;
  });
  return Object.freeze({
    ready: booting,
    async write(text) {
      if (closed) throw new Error('VM_NOT_RUNNING');
      if (typeof text !== 'string') throw new Error('INVALID_INPUT');
      await booting;
      if (closed || !pty) throw new Error('VM_NOT_RUNNING');
      await pty.write(text);
    },
    async file(input) {
      if (closed || !workspace || !vm) throw new Error('VM_NOT_RUNNING');
      const { copyFileRequest, validFileResult, TEXT_LIMIT, UPLOAD_LIMIT } = await import('../../../tools/browser-vm/file-protocol.mjs');
      const request = copyFileRequest(input);
      const normal = (value) => {
        if (typeof value !== 'string' || value.length > 4096 || !value.startsWith('/') || /[\u0000-\u001f\u007f]/u.test(value)
          || value.split('/').some((part) => part === '..')) throw new Error('INVALID_PATH');
        return value.replace(/\/{2,}/gu, '/').replace(/\/$/u, '') || '/';
      };
      const path = normal(request.path);
      const stat = workspace.stat(path);
      const typeOf = (value) => value === 'dir' ? 'directory' : value === 'symlink' ? 'symlink' : value === 'file' ? 'file' : 'unsupported';
      const ensure = (type) => { if (!stat) throw new Error('FILE_NOT_FOUND'); const expected = type === 'directory' ? 'dir' : type; if (stat.type !== expected) throw new Error(type === 'directory' ? 'NOT_DIRECTORY' : 'NOT_FILE'); };
      const { sha256Hex } = await import('./storage/unkernel-checkpoint.mjs');
      let result;
      switch (request.op) {
        case 'list': {
          ensure('directory');
          const entries = workspace.readdir(path).map((entry) => {
            const child = workspace.stat(path === '/' ? `/${entry.name}` : `${path}/${entry.name}`);
            return { name: entry.name, type: typeOf(entry.type), bytes: child?.size ?? 0 };
          }).sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'directory' ? -1 : 1));
          const pageSize = request.pageSize; const pages = Math.max(1, Math.ceil(entries.length / pageSize));
          const page = Math.min(Math.max(request.page, 1), pages);
          result = { path, page, pageSize, total: entries.length, pages, entries: entries.slice((page - 1) * pageSize, page * pageSize) };
          break;
        }
        case 'readText': {
          ensure('file');
          if ((stat.size ?? 0) > TEXT_LIMIT) throw new Error('FILE_TOO_LARGE');
          const bytes = workspace.readFile(path);
          let text; try { text = new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { throw new Error('NOT_UTF8'); }
          result = { text, version: await sha256Hex(bytes) };
          break;
        }
        case 'readSubmissionText':
        case 'readSubmissionAsset':
          throw new Error('UNSUPPORTED_FILESYSTEM');
        case 'saveText': {
          ensure('file');
          const bytes = new TextEncoder().encode(request.text);
          if (bytes.byteLength > TEXT_LIMIT) throw new Error('FILE_TOO_LARGE');
          if (await sha256Hex(workspace.readFile(path)) !== request.version) throw new Error('FILE_CONFLICT');
          workspace.writeFile(path, bytes); result = { ok: true }; break;
        }
        case 'mkdir': {
          if (stat) throw new Error('FILE_EXISTS');
          workspace.mkdirp(path); result = { ok: true }; break;
        }
        case 'remove': {
          if (!stat) throw new Error('FILE_NOT_FOUND');
          workspace.rm(path); result = { ok: true }; break;
        }
        case 'rename': {
          if (!stat) throw new Error('FILE_NOT_FOUND');
          workspace.move(path, normal(request.destination)); result = { ok: true }; break;
        }
        case 'upload': {
          if (stat) throw new Error('FILE_EXISTS');
          if (request.bytes.byteLength > UPLOAD_LIMIT) throw new Error('FILE_TOO_LARGE');
          workspace.writeFile(path, request.bytes); result = { ok: true }; break;
        }
        case 'download': {
          ensure('file');
          if ((stat.size ?? 0) > UPLOAD_LIMIT) throw new Error('FILE_TOO_LARGE');
          result = { bytes: workspace.readFile(path) }; break;
        }
        default: throw new Error('UNSUPPORTED_FILESYSTEM');
      }
      if (!validFileResult(request, result)) throw new Error('FILE_OPERATION_FAILED');
      return result;
    },
    async checkpoint() {
      if (closed || !vm) throw new Error('VM_NOT_RUNNING');
      const codec = await import('./storage/unkernel-checkpoint.mjs');
      return codec.encodeKernelCheckpoint(vm, workspace);
    },
    async close() {
      if (closed) return;
      closed = true;
      pty?.close();
      pty = null;
      if (vm) vm.stop();
    },
  });
}
