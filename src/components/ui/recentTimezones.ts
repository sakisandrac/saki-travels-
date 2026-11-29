const key='saki-recent-timezones';
let fallback:string[]=[];
export function recentZones():string[]{try{const raw=localStorage.getItem(key);if(raw===null)return fallback;const v:unknown=JSON.parse(raw);return Array.isArray(v)?v.filter((x):x is string=>typeof x==='string'&&!!x):[];}catch{return fallback;}}
export function promoteZone(recent:string[],zone:string){return zone?[zone,...recent.filter(v=>v!==zone)].slice(0,10):recent;}
export function rememberZone(zone:string){if(!zone)return;fallback=promoteZone(recentZones(),zone);try{localStorage.setItem(key,JSON.stringify(fallback));}catch{/* Keep in-memory history if storage is unavailable. */}window.dispatchEvent(new Event('travel-timezones-changed'));}
export function zoneGroups(zones:string[],recent:string[],current=''){const first=[...new Set(recent.filter(Boolean))].slice(0,10);const rest=[...new Set([...zones,...(current?[current]:[])])].filter(v=>!first.includes(v)).sort((a,b)=>a.localeCompare(b,'en'));return {first,rest};}
