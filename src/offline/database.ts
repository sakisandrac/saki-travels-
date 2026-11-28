import Dexie, { type Table } from 'dexie';
import type { LocalRecord, Mutation, Scope } from '../../shared/types/sync';

export type StoredRecord = Scope & { entity: string; recordId: string; record: LocalRecord };
export class OfflineDatabase extends Dexie {
  records!: Table<StoredRecord, [string,string,string,string]>;
  mutations!: Table<Mutation, string>;
  constructor(name = 'saki-travels-offline') {
    super(name);
    this.version(1).stores({
      records: '[accountId+tripId+entity+recordId], [accountId+tripId], accountId',
      mutations: 'id, [accountId+tripId], accountId',
    });
  }
}
export const offlineDb = new OfflineDatabase();
