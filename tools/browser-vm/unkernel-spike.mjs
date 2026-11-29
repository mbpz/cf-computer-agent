#!/usr/bin/env node
// Phase-0 acceptance for replacing the v86 G0 engine with unkernel.
// This is a Node boot probe, not the browser/product VM integration.
import assert from "node:assert/strict";
import { checkSupport, createKernel } from "unkernel";

const support = await checkSupport();
assert.equal(support.ok, true, `unkernel unsupported: ${support.problems.join("; ")}`);
assert.equal(support.jspi, true, "JSPI is required");
assert.equal(support.wasm, true);

const vm = await createKernel({ net: false });
try {
  const uname = await vm.exec("uname", ["-a"]);
  assert.equal(uname.exitCode, 0);
  assert.match(uname.stdout.toString(), /Linux unkernel .* aarch64/);

  const shell = await vm.exec("sh", ["-c", "printf 'unkernel-ok\\n'; cat /proc/version"]);
  assert.equal(shell.exitCode, 0);
  assert.match(shell.stdout.toString(), /^unkernel-ok/m);
  assert.match(shell.stdout.toString(), /Linux version/);

  const pty = await vm.spawn();
  const chunks = [];
  pty.output.pipeTo(new WritableStream({ write(bytes) { chunks.push(Buffer.from(bytes)); } })).catch(() => {});
  await pty.write("printf 'pty-ok\\n'; exit\n");
  await pty.ended;
  assert.match(Buffer.concat(chunks).toString(), /pty-ok/);

  const stats = vm.stats();
  assert.ok(stats.uptimeMs >= 0);
  console.log(JSON.stringify({ ok: true, version: uname.stdout.toString().trim(), uptimeMs: Math.round(stats.uptimeMs), stats: { cpus: stats.cpus, switches: stats.switches } }));
} finally {
  await vm.sync().catch(() => {});
  vm.stop();
}
