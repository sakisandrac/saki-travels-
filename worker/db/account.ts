import type {Database} from './types';
import type {Identity} from '../auth/access';
export async function registerAccount(db:Database,identity:Identity):Promise<string|null>{
 // Never attach an existing account by email alone.
 const {results}=await db.prepare('INSERT INTO users(id,access_subject,email) VALUES(?,?,?) ON CONFLICT DO NOTHING RETURNING id').bind(crypto.randomUUID(),identity.subject,identity.email).all<{id:string}>();
 if(results.length)return results[0].id;
 const existing=await db.prepare('SELECT id FROM users WHERE access_subject=?').bind(identity.subject).all<{id:string}>();
 return existing.results[0]?.id??null;
}
