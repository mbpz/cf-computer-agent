// Phase 1 unkernel session: base shell only. Product network/files/checkpoints
// remain fail-closed until their own phases land.
let outputDecoder = new TextDecoder();

export function createUnkernelSession({ onOutput, onClosed, checkpoint } = {}) {
  if (typeof onOutput !== 'function' || typeof onClosed !== 'function') throw new Error('INVALID_SESSION');
  let vm = null;
  let pty = null;
  let closed = false;
  let booting = null;
  let exitReported = false;
  const emit = (text) => { if (!closed && text) onOutput(text); };
  const ready = (async () => {
    const [{ createKernel }, wasm, codec] = await Promise.all([
      import('unkernel'),
      import('unkernel/unkernel.wasm?url'),
      import('./storage/unkernel-checkpoint.mjs'),
    ]);
    if (closed) throw new Error('VM_NOT_RUNNING');
    vm = await createKernel({ kernel: wasm.default, distro: '/unkernel/alpine.erofs', net: false, memoryMiB: 256, ...(checkpoint ? { restore: codec.decodeKernelCheckpoint(checkpoint) } : {}) });
    if (closed) { vm.stop(); throw new Error('VM_NOT_RUNNING'); }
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
    async checkpoint() {
      if (closed || !vm) throw new Error('VM_NOT_RUNNING');
      const codec = await import('./storage/unkernel-checkpoint.mjs');
      return codec.encodeKernelCheckpoint(vm);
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
