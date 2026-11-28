export interface BoundStatement {all<T>():Promise<{results:T[]}>;}
export interface Database {
 prepare(sql:string):{bind(...values:string[]):BoundStatement};
 batch?(statements:BoundStatement[]):Promise<unknown>;
}
