import {validateBook,type Book} from './bookModel';
export const AI_PROMPT = `Turn our discussion of ONE book into a JSON object for My Library. Ask me which book if unclear. Use only known facts and my actual opinions; never invent ratings, progress, quotes, or cover URLs. Use null for unknown fields, [] for unknown tags. A cover_url must be a known direct HTTPS image URL, otherwise null. Return only JSON, no markdown. Use this exact schema (replace example values):
{
 "schema_version": 1,
 "title": "Book title",
 "author": null,
 "format": null,
 "status": "tbr",
 "description": null,
 "cover_url": null,
 "isbn": null,
 "series": null,
 "volume": null,
 "favorite": false,
 "rating": null,
 "review": null,
 "tags": [],
 "dislikes": [],
 "progress": null
}
format: novel, manga, manhwa, webtoon, audiobook, other, or null.
status: tbr, reading, finished, paused, dnf. If unknown use tbr.
rating: number 0–5 or null. favorite: true only if I said so.
review: summarize my own reactions, not yours. tags: short strings for genres, tropes and character dynamics. dislikes: short strings describing only my explicitly stated reading dislikes, otherwise []. progress: null or {"unit":"chapter","value":12}; unit must be page, chapter, volume or percent. volume and ISBN are strings or null. Keep description spoiler-free unless I request otherwise.`;
export function parseImport(input:string):Book{
 if(input.length>60000)throw Error('Import is too large.');
 let raw:unknown;try{raw=JSON.parse(input.trim().replace(/^\x60\x60\x60(?:json)?\s*/i,'').replace(/\s*\x60\x60\x60$/,''));}catch{throw Error('Paste valid JSON from your AI.');}
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Import one book object at a time.');
 const b=raw as Record<string,unknown>;
 if(b.schema_version!==1)throw Error('Unsupported schema version. Copy the current prompt.');
 if(b.favorite!=null&&typeof b.favorite!=='boolean')throw Error('Favorite must be true or false.');
 const tags=b.tags??[];if(!Array.isArray(tags)||tags.length>100||tags.some(t=>typeof t!=='string'||t.length>100))throw Error('Tags must be short strings.');
 const dislikes=b.dislikes??[];if(!Array.isArray(dislikes)||dislikes.length>100||dislikes.some(t=>typeof t!=='string'||t.length>100))throw Error('Dislikes must be short strings.');
 const p=b.progress;if(p!=null){if(typeof p!=='object'||Array.isArray(p))throw Error('Invalid progress.');const v=p as Record<string,unknown>;if(!['page','chapter','volume','percent'].includes(String(v.unit))||typeof v.value!=='number'||!Number.isFinite(v.value)||v.value<0||(v.unit==='percent'&&v.value>100))throw Error('Invalid progress unit or value.');}
 const book={id:'',title:b.title,author:b.author??null,format:b.format??null,status:b.status??'tbr',description:b.description??null,cover_url:b.cover_url??null,isbn:b.isbn??null,series:b.series??null,volume:b.volume??null,favorite:b.favorite===true?1:0,rating:b.rating??null,review:b.review??null,progress_json:p==null?null:JSON.stringify(p),personal_json:JSON.stringify(b.dislikes==null?{tags}:{tags,dislikes})};
 if(!validateBook(book))throw Error('Invalid book fields. Check title, status, format, rating and cover URL.');
 return book as Book;
}
