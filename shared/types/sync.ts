export type LocalRecord = { id: string; version: number; deletedAt: string | null };
export type Scope = { accountId: string; tripId: string };
export type Mutation = Scope & {
  id: string; entity: string; recordId: string; baseVersion: number;
  record: LocalRecord; createdAt: string;
};
export type SyncResult = { mutationId: string; status: 'applied' | 'conflict' | 'rejected'; record?: LocalRecord };
