import type {Database} from '../db/types';
import type {Identity} from '../auth/access';
import {registerAccount} from '../db/account';
import {json} from '../http';
export async function accountRoutes(request:Request,db:Database|undefined,identity:Identity):Promise<Response|null>{
 if(new URL(request.url).pathname!=='/api/account')return null;
 if(request.method!=='POST')return json({error:'Method not allowed'},405);
 if(request.headers.get('content-type')!=='application/json')return json({error:'Expected JSON'},415);
 if(!db)return json({error:'Database not configured'},503);
 const id=await registerAccount(db,identity);
 return id?json({id,subject:identity.subject}):json({error:'Account requires administrator review'},409);
}
