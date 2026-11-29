export const MAX_DOCUMENT_BYTES=5*1024*1024;
export const documentTypes=['application/pdf','image/jpeg','image/png'] as const;
export type TravelDocument={id:string;name:string;type:string;size:number;bookingId:string|null;createdAt:string};
export function validDocument(bytes:Uint8Array,type:string){if(!bytes.length||bytes.length>MAX_DOCUMENT_BYTES)return false;const starts=(signature:number[])=>signature.every((v,i)=>bytes[i]===v);return type==='application/pdf'?starts([37,80,68,70,45]):type==='image/jpeg'?starts([255,216,255]):type==='image/png'?starts([137,80,78,71,13,10,26,10]):false;}
