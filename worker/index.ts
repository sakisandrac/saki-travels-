import {closetWear} from './routes/closetWear';
import {listTrips} from './db/trips';
import {closetOutfits} from './routes/closetOutfits';
import {closetRoutes,type ClosetBucket} from './routes/closet';
import {libraryRoutes} from './routes/library';
import {financeExport} from './routes/financeExport';
import {financeAccountRoutes} from './routes/financeAccounts';
import {incomeRoutes} from './routes/income';
import {billRoutes} from './routes/bills';
import {bagRoutes} from './routes/bags';
import {lifecycleRoutes} from './routes/lifecycle';
import {memberRoutes} from './routes/members';
import {expenseRoutes} from './routes/expenses';
import {documentRoutes,type DocumentBucket} from './routes/documents';
import {bookingRoutes} from './routes/bookings';
import {placeSearch} from './routes/placeSearch';
import {placeRoutes} from './routes/places';
import {itineraryRoutes} from './routes/itinerary';
import { accountRoutes } from './routes/account';
import { checklistRoutes } from './routes/checklists';
import { authenticate, type AccessConfig, type Authenticate } from './auth/access';
import { json } from './http';
import type { Database } from './db/types';
import { tripRoutes } from './routes/trips';
type Env = AccessConfig & { PLANNER_OWNER_EMAIL?: string; HOUSEHOLD_CLOSET_EMAILS?: string; DB?: Database; FINANCE_DB?: Database; LIBRARY_DB?: Database; CLOSET_DB?: Database; CLOSET_IMAGES?: ClosetBucket; DOCUMENTS?: DocumentBucket; GEOAPIFY_API_KEY?: string; ASSETS: { fetch(request: Request): Promise<Response> } };

export function createHandler(verify: Authenticate = authenticate) {
  return async (request: Request, env: Env): Promise<Response> => {
    const path = new URL(request.url).pathname;
    if (path !== '/api' && !path.startsWith('/api/')) return env.ASSETS.fetch(request);
    if (!env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD) return json({ error: 'Authentication not configured' }, 503);
    const identity = await verify(request, env);
    if (!identity) return json({ error: 'Unauthorized' }, 401);
    const owner = env.PLANNER_OWNER_EMAIL?.trim().toLowerCase();
    const isOwner = !!owner && identity.email === owner;
    const closetAllowed = !!owner && (isOwner || (env.HOUSEHOLD_CLOSET_EMAILS ?? '').split(',').map(email=>email.trim().toLowerCase()).filter(Boolean).includes(identity.email));
    if (path === '/api/planner/access') {
      if (request.method !== 'GET') return json({ error: 'Method not allowed' }, 405);
      return closetAllowed ? json({ allowed: true, financeAllowed: isOwner }) : json({ error: 'Not found' }, 404);
    }
    if (path.startsWith('/api/closet/')) {
      if (!closetAllowed || !owner) return json({error:'Not found'},404);
      if (!env.CLOSET_DB) return json({error:'Closet database unavailable'},503);
      try { if(path.startsWith('/api/closet/wear')){if(!env.DB)return json({error:'Travel database unavailable'},503);return await closetWear(request,env.CLOSET_DB,owner,await listTrips(env.DB,identity.subject));} const trip=new URL(request.url).searchParams.get('trip'); if(trip&&path.startsWith('/api/closet/outfits')){if(!env.DB)return json({error:'Database unavailable'},503);const member=await env.DB.prepare("SELECT m.role FROM trip_members m JOIN users u ON u.id=m.user_id JOIN trips t ON t.id=m.trip_id WHERE m.trip_id=? AND u.access_subject=? AND t.deleted_at IS NULL").bind(trip,identity.subject).all<{role:string}>();if(!member.results.length)return json({error:'Not found'},404);if(request.method!=='GET'&&member.results[0].role==='viewer')return json({error:'Forbidden'},403);return await closetOutfits(request,env.CLOSET_DB,owner,trip,env.CLOSET_IMAGES);} return await closetRoutes(request,env.CLOSET_DB,owner,env.CLOSET_IMAGES); } catch { return json({error:'Closet database unavailable'},503); }
    }
    if (path.startsWith('/api/library/')) {
      if (!env.PLANNER_OWNER_EMAIL?.trim() || identity.email !== env.PLANNER_OWNER_EMAIL.trim().toLowerCase()) return json({error:'Not found'},404);
      if (path !== '/api/library/overview') { if (!env.LIBRARY_DB) return json({error:'Library database unavailable'},503); try { return await libraryRoutes(request,env.LIBRARY_DB,identity.subject); } catch { return json({error:'Library database unavailable'},503); } }
      if (request.method !== 'GET') return json({error:'Method not allowed'},405);
      if (!env.LIBRARY_DB) return json({error:'Library database unavailable'},503);
      try {
        const {results}=await env.LIBRARY_DB.prepare('SELECT status, COUNT(*) AS count FROM library_books WHERE owner_subject = ? GROUP BY status').bind(identity.subject).all<{status:string;count:number}>();
        return json({counts:results});
      } catch { return json({error:'Library database unavailable'},503); }
    }
    if (path.startsWith('/api/finance/')) {
      if (!env.PLANNER_OWNER_EMAIL?.trim() || identity.email !== env.PLANNER_OWNER_EMAIL.trim().toLowerCase()) return json({error:'Not found'},404);
      if (!env.FINANCE_DB) return json({error:'Finance database unavailable'},503);
      try { return await (path==='/api/finance/export'?financeExport:path==='/api/finance/income'||path.startsWith('/api/finance/income/')?incomeRoutes:path==='/api/finance/accounts'||path.startsWith('/api/finance/accounts/')?financeAccountRoutes:billRoutes)(request,env.FINANCE_DB,identity.subject); }
      catch { return json({error:'Finance database unavailable'},503); }
    }
    if (path === '/api/me') {
      if (request.method !== 'GET') return json({ error: 'Method not allowed' }, 405);
      return json({ email: identity.email, subject: identity.subject });
    }
    try {
      return await lifecycleRoutes(request,env.DB,identity.subject) ?? await accountRoutes(request, env.DB, identity) ?? await memberRoutes(request,env.DB,identity.subject) ?? await expenseRoutes(request,env.DB,identity.subject) ?? await documentRoutes(request,env.DB,env.DOCUMENTS,identity.subject) ?? await bookingRoutes(request,env.DB,identity.subject) ?? await bagRoutes(request,env.DB,identity.subject) ?? await checklistRoutes(request, env.DB, identity.subject) ?? await placeSearch(request,env.DB,identity.subject,env.GEOAPIFY_API_KEY) ?? await placeRoutes(request, env.DB, identity.subject) ?? await itineraryRoutes(request, env.DB, identity.subject) ?? await tripRoutes(request, env.DB, identity.subject) ?? json({ error: 'Not found' }, 404);
    } catch {
      return json({ error: 'Internal server error' }, 500);
    }
  };
}
export default { fetch: createHandler() };
