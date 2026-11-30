import { lazy, Suspense, useEffect, useState, useSyncExternalStore } from 'react';
import type { EnvironmentMetadata } from '../../../shared/environments';
import { Button } from '../../components/ui/button';
import { useAccountNetworkOwner } from './account-network-boundary';

const FilesPanel = lazy(async () => ({ default: (await import('./files/files-panel')).FilesPanel }));
import { Input } from '../../components/motion/input';
import { frontendText, type LocaleRuntime } from '../../lib/i18n';
import { useEnvironmentVm } from './environment-vm-provider';
import { VM_SESSION_UNAVAILABLE } from './environment-vm-composition';

/** The file surface for one selected environment. It renders only when the
 * account's runtime object exists; start is offered disabled with the reason that
 * this version deliberately ships no VM engine or guest images, so it can never
 * look like a control that merely failed this once. */
export function EnvironmentFiles({ environment, locale, onClose }: {
  environment: EnvironmentMetadata; locale: LocaleRuntime; onClose: () => void;
}) {
  const owner = useAccountNetworkOwner();
  const memberId = owner.scope.memberId;
  const configKey = `memory-garden-connector-v1:${owner.scope.origin}:${memberId}`;
  const [connectorPort, setConnectorPort] = useState('');
  const [connectorId, setConnectorId] = useState('');
  const [pairingCode, setPairingCode] = useState('');
  const [networkState, setNetworkState] = useState('');
  useEffect(() => { try { const saved = JSON.parse(localStorage.getItem(configKey) || 'null'); if (saved?.port) setConnectorPort(String(saved.port)); if (saved?.connectorId) setConnectorId(saved.connectorId); } catch { /* optional local config */ } }, [configKey]);
  useEffect(() => { try { localStorage.setItem(configKey, JSON.stringify({ port: connectorPort, connectorId })); } catch { /* optional local config */ } }, [configKey, connectorPort, connectorId]);
  const vm = useEnvironmentVm();
  const submission = { memberId };
  const [input, setInput] = useState('');
  const [error, setError] = useState<string>();
  const t = (key: string) => frontendText(locale, key);
  if (vm.status !== 'ready') return <section data-environment-files data-environment-files-state={vm.status} aria-busy={vm.status === 'preparing'} role={vm.status === 'unavailable' ? 'alert' : undefined} className="rounded-md border p-4"><p>{t(vm.status === 'preparing' ? 'ENV_RUNTIME_PREPARING' : 'ENV_RUNTIME_UNAVAILABLE')}</p>{vm.status === 'unavailable' && <p data-vm-unavailable-reason className="text-xs text-muted-foreground">{vm.reason}</p>}</section>;
  const runtime = vm.runtime;
  const snapshot = useSyncExternalStore(runtime.subscribe, runtime.getSnapshot);
  const busy = snapshot.status !== 'idle' && snapshot.status !== 'running' && snapshot.status !== 'failed';
  const start = async (restore = false) => {
    setError(undefined); setNetworkState('');
    try {
      let net;
      const wantsNetwork = connectorPort.trim() !== '' && connectorId.trim() !== '' && pairingCode.trim() !== '';
      if (wantsNetwork && !restore) {
        const port = Number(connectorPort);
        if (!Number.isSafeInteger(port) || port < 1 || port > 65535) throw new Error('CONNECTOR_PORT_INVALID');
        const handle = owner.network(environment.id);
        setNetworkState('connecting');
        await handle.connect({ port, connectorId: connectorId.trim(), pairingCode: pairingCode.trim() });
        net = handle.backend();
        setPairingCode(''); setNetworkState('online');
      } else if (restore) setNetworkState('offline-restored');
      await runtime.start(environment, { ...(restore ? { restore: true } : {}), ...(net ? { net } : {}) });
    } catch (cause) { setNetworkState('failed'); setError(cause instanceof Error ? cause.message : (restore ? 'VM_RESTORE_FAILED' : 'VM_START_FAILED')); }
  };
  const stop = async () => { setError(undefined); try { await runtime.stop(); setNetworkState(''); } catch (cause) { setError(cause instanceof Error ? cause.message : 'VM_STOP_FAILED'); } };
  const save = async () => { setError(undefined); try { await runtime.save(); } catch (cause) { setError(cause instanceof Error ? cause.message : 'VM_SAVE_FAILED'); } };
  const restore = async () => { setError(undefined); try { await runtime.start(environment, { restore: true }); } catch (cause) { setError(cause instanceof Error ? cause.message : 'VM_RESTORE_FAILED'); } };
  const send = async () => { if (!input || snapshot.status !== 'running') return; try { await runtime.write(input.endsWith('\n') ? input : `${input}\n`); setInput(''); } catch (cause) { setError(cause instanceof Error ? cause.message : 'VM_INPUT_FAILED'); } };
  return <section data-environment-files data-environment-files-for={environment.id} className="space-y-4 rounded-md border p-4">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="font-medium">{t('ENV_FILES')} · {environment.name}</h2>
      <Button type="button" variant="outline" data-environment-files-close onClick={onClose}>{t('ENV_FILES_CLOSE')}</Button>
    </header>
    <div className="space-y-2" data-environment-files-runtime={snapshot.status}>
      <p>{t(snapshot.status === 'running' ? 'ENV_RUNTIME_RUNNING' : snapshot.status === 'booting' ? 'ENV_VM_BOOTING' : 'ENV_RUNTIME_READY')}</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" data-vm-start disabled={busy || snapshot.status === 'running'} aria-disabled={busy || snapshot.status === 'running'} onClick={() => void start(false)}>{t('ENV_START_VM')}</Button>
        <Button type="button" variant="outline" data-vm-stop disabled={snapshot.status !== 'running'} onClick={() => void stop()}>{t('ENV_STOP_VM')}</Button>
        <Button type="button" variant="outline" data-vm-save disabled={snapshot.status !== 'running' || busy || environment.type !== 'personal'} onClick={() => void save()}>{t('ENV_SAVE_VM')}</Button>
        <Button type="button" variant="outline" data-vm-restore disabled={busy || snapshot.status === 'running' || environment.type !== 'personal'} onClick={() => void start(true)}>{t('ENV_RESTORE_VM')}</Button>
      </div>
      {snapshot.savedAt && <p data-vm-saved-at className="text-xs text-muted-foreground">{t('ENV_SAVED_AT')}: {snapshot.savedAt}</p>}
      {error && <p role="alert" data-vm-error className="text-sm text-destructive">{error === 'NETWORK_CANCELLED' ? t('ENV_NETWORK_LOCAL_ACCESS') : error}</p>}
      {snapshot.status === 'failed' && snapshot.reason && <p role="alert" className="text-sm text-destructive">{snapshot.reason}</p>}
    </div>
    <div className="space-y-2 rounded-md border p-3" data-vm-network>
      <p className="text-sm font-medium">{t('ENV_NETWORK_TITLE')}</p>
      <p className="text-xs text-muted-foreground">{t('ENV_NETWORK_OPTIONAL')}</p>
      <div className="grid gap-2 sm:grid-cols-3">
        <Input data-connector-port aria-label={t('ENV_CONNECTOR_PORT')} label={t('ENV_CONNECTOR_PORT')} value={connectorPort} disabled={busy || snapshot.status === 'running'} onChange={setConnectorPort} inputMode="numeric" />
        <Input data-connector-id aria-label={t('ENV_CONNECTOR_ID')} label={t('ENV_CONNECTOR_ID')} value={connectorId} disabled={busy || snapshot.status === 'running'} onChange={setConnectorId} />
        <Input data-pairing-code aria-label={t('ENV_PAIRING_CODE')} label={t('ENV_PAIRING_CODE')} value={pairingCode} disabled={busy || snapshot.status === 'running'} onChange={setPairingCode} type="password" autoComplete="off" />
      </div>
      {networkState && <p data-vm-network-state className="text-xs text-muted-foreground">{t(networkState === 'online' ? 'ENV_NETWORK_ONLINE' : networkState === 'connecting' ? 'ENV_NETWORK_CONNECTING' : networkState === 'offline-restored' ? 'ENV_NETWORK_RESTORE_OFFLINE' : 'ENV_NETWORK_FAILED')}</p>}
    </div>
    <div className="space-y-2" data-vm-terminal aria-busy={snapshot.status === 'booting'}>
      <pre data-vm-output className="max-h-72 overflow-auto whitespace-pre-wrap rounded-md bg-muted p-3 text-xs">{snapshot.output || t('ENV_TERMINAL_EMPTY')}</pre>
      <div className="flex gap-2">
        <Input data-vm-input aria-label={t('ENV_TERMINAL_INPUT')} value={input} disabled={snapshot.status !== 'running'} onChange={setInput} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); void send(); } }} className="min-w-0 flex-1 font-mono text-sm" />
        <Button type="button" data-vm-send disabled={snapshot.status !== 'running' || !input} onClick={() => void send()}>{t('ENV_TERMINAL_SEND')}</Button>
      </div>
      <p className="text-sm text-muted-foreground">{t('ENV_TERMINAL_NETWORK_PENDING')}</p>
    </div>
    <Suspense fallback={<p data-environment-files-loading aria-busy="true">{t('ENV_RUNTIME_PREPARING')}</p>}>
      <FilesPanel runtime={runtime} submission={submission} locale={locale.locale} />
    </Suspense>
  </section>;
}
