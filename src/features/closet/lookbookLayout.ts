export type LookLayout='styled'|'editorial'|'classic';
export type LookPiece={id:string;category?:string};
export type LookPlacement={id:string;x:number;y:number;width:number;height:number;rotation:number};
const role=(c='')=>{c=c.toLowerCase();return c.includes('dress')||c.includes('one-piece')?'dress':c==='tops'?'top':c==='bottoms'?'bottom':c==='outerwear'?'outer':c==='shoes'?'shoe':c==='bags'?'bag':'extra';};
// Reserve distinct zones for primary garments, layers, and accessories. Overflow
// uses a separate strip rather than hiding pieces behind the main look.
export function arrangeLook(pieces:LookPiece[],layout:LookLayout):LookPlacement[]{
 const group=(key:string)=>pieces.filter(p=>role(p.category)===key);
 const dresses=group('dress'),tops=group('top'),bottoms=group('bottom'),outer=group('outer'),shoes=group('shoe'),bags=group('bag'),extras=group('extra');
 const primary=dresses[0]||tops[0]||bottoms[0]||outer[0]||pieces[0];
 if(!primary)return [];
 const result:LookPlacement[]=[];const used=new Set<string>();
 const put=(p:LookPiece|undefined,x:number,y:number,width:number,height:number,rotation=0)=>{if(!p||used.has(p.id))return;used.add(p.id);result.push({id:p.id,x,y,width,height,rotation:layout==='editorial'?rotation:0});};
 if(layout==='classic'||pieces.length>8){
  const cols=pieces.length===1?1:pieces.length<=4?2:3,rows=Math.ceil(pieces.length/cols);
  return pieces.map((p,i)=>({id:p.id,x:(i%cols+.5)*100/cols,y:(Math.floor(i/cols)+.5)*100/rows,width:92/cols,height:92/rows,rotation:0}));
 }
 // Preserve the existing one/two-piece arrangement. Larger looks use an
 // intentionally layered, compact composition with the primary garment in front.
 if(pieces.length>=3){
  const full=role(primary.category)==='dress';
  const bottom=full?undefined:bottoms.find(p=>p.id!==primary.id);
  const layer=outer.find(p=>p.id!==primary.id)||tops.find(p=>p.id!==primary.id);
  const shoe=shoes.find(p=>p.id!==primary.id);
  const side=!!(layer||bags.length||extras.length);
  const center=side?40:50;
  // Draw the outer layer first so the main top and bottom remain readable.
  put(layer,69,31,53,52,6);
  put(primary,center,full?44:29,side?61:76,full?72:49,-3);
  put(bottom,center,62,side?64:76,50,2);
  put(shoe,side?69:58,83,side?48:55,30,-4);
  const rest=[...bags,...extras,...dresses,...tops,...bottoms,...outer,...shoes].filter(p=>!used.has(p.id));
  if(rest.length<=2){
   rest.forEach((p,i)=>put(p,79,i===0?(shoe?55:72):83,34,28,i?5:-4));
  }else{
   // Additional items share a small bottom strip rather than covering the core look.
   for(const p of result){p.y=p.y*.76+2;p.height*=.76;}
   rest.forEach((p,i)=>put(p,(i+.5)*100/rest.length,88,92/rest.length,22,i%2?4:-4));
  }
  return result;
 }
 const side=!!(outer.find(p=>p.id!==primary.id)||bags.length||extras.length||dresses.length&&tops.length);
 const center=side?34:50;
 const full=role(primary.category)==='dress';
 put(primary,center,full?40:25,side?54:70,full?68:40,-5);
 if(!full)put(bottoms.find(p=>p.id!==primary.id),center,56,side?53:65,37,3);
 const layer=outer.find(p=>!used.has(p.id))||tops.find(p=>!used.has(p.id));
 put(layer,77,29,40,48,7);
 put(shoes[0],center,85,side?48:59,25,-5);
 const remaining=[...bags,...extras,...dresses,...tops,...bottoms,...outer,...shoes].filter(p=>!used.has(p.id));
 // Extra garments occupy their own small cells. Shrink the principal board if
 // needed so even multiple accessories are visible without overlapping.
 if(remaining.length){
  if(remaining.length<=2&&side){remaining.forEach((p,i)=>put(p,79,66+i*20,34,19,i?5:-5));}
  else{
   for(const p of result){p.y=p.y*.77;p.height*=.77;}
   remaining.forEach((p,i)=>put(p,(i+.5)*100/remaining.length,88,92/remaining.length,21,i%2?5:-5));
  }
 }
 return result;
}
