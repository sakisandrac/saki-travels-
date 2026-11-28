// Minimal structural subset of the D1 binding used by read queries.
export interface Database {
  prepare(sql: string): {
    bind(...values: string[]): {
      all<T>(): Promise<{ results: T[] }>;
    };
  };
}
