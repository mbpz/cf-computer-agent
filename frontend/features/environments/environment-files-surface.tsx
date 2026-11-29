import { lazy, Suspense, useState, useSyncExternalStore } from 'react';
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
  const vm = useEnvironmentVm();
  const memberId = useAccountNetworkOwner().scope.memberId;
  const submission = { memberId };
  const [input, setInput] = useState('');
  const [error, setError] = useState<string>();
  const t = (key: string) => frontendText(locale, key);
  if (vm.status !== 'ready') return <section data-environment-files data-environment-files-state={vm.status} aria-busy={vm.status === 'preparing'} role={vm.status === 'unavailable' ? 'alert' : undefined} className="rounded-md border p-4"><p>{t(vm.status === 'preparing' ? 'ENV_RUNTIME_PREPARING' : 'ENV_RUNTIME_UNAVAILABLE')}</p></section>;
  const runtime = vm.runtime;
  const snapshot = useSyncExternalStore(runtime.subscribe, runtime.getSnapshot);
  const busy = snapshot.status !== 'idle' && snapshot.status !== 'running' && snapshot.status !== 'failed';
  const start = async () => { setError(undefined); try { await runtime.start(environment); } catch (cause) { setError(cause instanceof Error ? cause.message : 'VM_START_FAILED'); } };
  const stop = async () => { setError(undefined); try { await runtime.stop(); } catch (cause) { setError(cause instanceof Error ? cause.message : 'VM_STOP_FAILED'); } };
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
        <Button type="button" data-vm-start disabled={busy || snapshot.status === 'running'} aria-disabled={busy || snapshot.status === 'running'} onClick={() => void start()}>{t('ENV_START_VM')}</Button>
        <Button type="button" variant="outline" data-vm-stop disabled={snapshot.status !== 'running'} onClick={() => void stop()}>{t('ENV_STOP_VM')}</Button>
        <Button type="button" variant="outline" data-vm-save disabled={snapshot.status !== 'running' || busy || environment.type !== 'personal'} onClick={() => void save()}>{t('ENV_SAVE_VM')}</Button>
        <Button type="button" variant="outline" data-vm-restore disabled={busy || snapshot.status === 'running' || environment.type !== 'personal'} onClick={() => void restore()}>{t('ENV_RESTORE_VM')}</Button>
      </div>
      {snapshot.savedAt && <p data-vm-saved-at className="text-xs text-muted-foreground">{t('ENV_SAVED_AT')}: {snapshot.savedAt}</p>}
      {error && <p role="alert" data-vm-error className="text-sm text-destructive">{error}</p>}
      {snapshot.status === 'failed' && snapshot.reason && <p role="alert" className="text-sm text-destructive">{snapshot.reason}</p>}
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
