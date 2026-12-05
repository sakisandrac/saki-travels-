export const statuses=['tbr','reading','finished','paused','dnf'] as const;
export const formats=['novel','manga','manhwa','webtoon','audiobook','other'] as const;
export type Book={id:string;title:string;author:string|null;format:string|null;status:string;description:string|null;cover_url:string|null;isbn:string|null;series:string|null;volume:string|null;favorite:number;rating:number|null;review:string|null;progress_json:string|null;personal_json:string|null};
export function validateBook(value:unknown){
 if(!value||typeof value!=='object'||Array.isArray(value))return null;
 const b=value as Record<string,unknown>;
 const limits={title:300,author:300,format:30,status:30,description:10000,cover_url:2000,isbn:40,series:300,volume:40,review:20000,progress_json:1000,personal_json:8000};
 const out:Record<string,string>={};
 for(const [k,max] of Object.entries(limits)){const v=b[k];if(v!=null&&(typeof v!=='string'||v.length>max))return null;out[k]=typeof v==='string'?v.trim():'';}
 if(!out.title||!statuses.some(s=>s===out.status)||out.format&&!formats.some(f=>f===out.format))return null;
 if(out.cover_url){try{if(new URL(out.cover_url).protocol!=='https:')return null;}catch{return null;}}
 if(b.favorite!==0&&b.favorite!==1)return null;
 if(b.rating!=null&&(typeof b.rating!=='number'||!Number.isFinite(b.rating)||b.rating<0||b.rating>5))return null;
 for(const k of ['progress_json','personal_json'])if(out[k]){try{const v=JSON.parse(out[k]);if(!v||typeof v!=='object'||Array.isArray(v))return null;}catch{return null;}}
 return {...out,favorite:String(b.favorite),rating:b.rating==null?'':String(b.rating)};
}
