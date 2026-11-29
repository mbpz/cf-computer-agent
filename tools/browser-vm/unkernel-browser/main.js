import { checkSupport } from 'unkernel';
import wasmUrl from 'unkernel/unkernel.wasm?url';

const status = document.querySelector('#status');
const out = document.querySelector('#out');
const cmd = document.querySelector('#cmd');
const startButton = document.querySelector('#start');
const stopButton = document.querySelector('#stop');
const sendButton = document.querySelector('#send');
let vm = null;
const append = (text) => { out.textContent = (out.textContent + text).slice(-64000); };

const support = await checkSupport();
if (!support.ok) { status.textContent = `unsupported: ${support.problems.join('; ')}`; startButton.disabled = true; }
else status.textContent = 'JSPI ready. Start boots Linux in this browser tab.';

startButton.onclick = async () => {
  startButton.disabled = true; out.textContent = ''; status.textContent = 'booting…';
  try {
    const { createKernel } = await import('unkernel');
    vm = await createKernel({ kernel: wasmUrl, net: false, memoryMiB: 256 });
    vm.onOutput((bytes) => append(new TextDecoder().decode(bytes, { stream: true })));
    vm.exited.then(() => { status.textContent = 'kernel exited'; cmd.disabled = true; sendButton.disabled = true; stopButton.disabled = true; });
    const uname = await vm.exec('uname', ['-a']);
    append(uname.stdout.toString());
    status.textContent = 'running'; cmd.disabled = false; sendButton.disabled = false; stopButton.disabled = false;
    cmd.focus();
  } catch (error) { status.textContent = `boot failed: ${error?.message ?? error}`; startButton.disabled = false; }
};
const send = async () => { if (!vm || !cmd.value.trim()) return; const text = `${cmd.value}\n`; cmd.value = ''; append(`$ ${text}`); await vm.write(text); };
sendButton.onclick = () => void send();
cmd.onkeydown = (event) => { if (event.key === 'Enter') { event.preventDefault(); void send(); } };
stopButton.onclick = () => { vm?.stop(); vm = null; status.textContent = 'stopped'; startButton.disabled = false; stopButton.disabled = true; cmd.disabled = true; sendButton.disabled = true; };
