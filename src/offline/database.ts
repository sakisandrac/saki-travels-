import type {Download} from './download';
import Dexie, { type Table } from 'dexie';
import type { LocalRecord, Mutation, Scope } from '../../shared/types/sync';

export type StoredRecord = Scope & { entity: string; recordId: string; record: LocalRecord };
export class OfflineDatabase extends Dexie {
  downloads!: Table<Download,[string,string]>;
  records!: Table<StoredRecord, [string,string,string,string]>;
  mutations!: Table<Mutation, string>;
  constructor(name = 'saki-travels-offline') {
    super(name);
    this.version(1).stores({
      records: '[accountId+tripId+entity+recordId], [accountId+tripId], accountId',
      mutations: 'id, [accountId+tripId], accountId',
    });
    this.version(2).stores({downloads:'[subject+trip.id], subject'});
  }
}
export const offlineDb = new OfflineDatabase();
