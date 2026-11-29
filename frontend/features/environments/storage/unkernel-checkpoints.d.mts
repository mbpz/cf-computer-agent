import type { AccountNetworkOwner } from '../account-network-owner.mjs';
import type { CheckpointIdentity, CheckpointStore } from './checkpoints.mjs';
export const UNKERNEL_CHECKPOINT_DATABASE: string;
export function createUnkernelCheckpointStore(options: {
  owner: AccountNetworkOwner;
  identity: CheckpointIdentity;
  indexedDB?: IDBFactory;
  estimate?: () => Promise<StorageEstimate>;
  openTimeoutMs?: number;
}): CheckpointStore;
