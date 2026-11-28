import type { Owner,Kind,TemplateItem,Item } from './types/checklists';
function group(owner:Owner,category:string,names:string,kind:Kind='packing'):TemplateItem[]{
  return names.split('|').map(name=>({name,category,owner,quantity:1,location:'Not assigned',notes:'',kind}));
}
export const familyTemplate=[
  ...group('Me','Travel essentials','Passport|Wallet|Credit & debit cards|House keys|Glasses|Contact lenses|Sunglasses|Hand sanitizer|Water bottle|Wet wipes'),
  ...group('Me','Electronics','Phone|Tablet|Wireless earbuds|Smartwatch|Watch charger|Charging cables|Wall chargers|Portable charger|Travel adapter'),
  ...group('Me','Hair & styling','Hairbrush|Hair curler|Flat iron|Bobby pins|Hair ties|Dry shampoo|Hair spray|Shower cap'),
  ...group('Me','Skincare & toiletries','Toothbrush|Toothpaste|Deodorant|Facial cleanser|Moisturizer|Sunscreen|Body lotion|Makeup remover|Cotton swabs|Perfume|Eye cream|Contact lens solution|Contact lens case|Face towel'),
  ...group('Me','Makeup','Primer|Foundation / cushion|Concealer|Setting powder|Blush|Contour / bronzer|Highlighter|Eyeshadow|Eyeliner|Mascara|False lashes & lash glue|Eyebrow products|Lip products|Makeup brushes & sponges|Compact mirror|Oil blotting sheets|Setting spray'),
  ...group('Me','Clothing & shoes','Airport outfit|Casual outfits|Going-out outfits|Pajamas|Underwear|Bras|Socks|Sneakers|Boots'),
  ...group('Me','Accessories','Jewelry|Hat|Handbags|Clothing steamer|Lint roller'),
  ...group('Child','Clothing & shoes','Daily outfits|Pajamas|Underwear|Socks|Shoes|Hat'),
  ...group('Child','Personal care',"Diapers|Toothbrush|Toothpaste|Children's sunscreen"),
  ...group('Child','Entertainment & comfort','Bluetooth headphones|Tablet|Books|Toys|Favorite stuffed animal|Portable fan'),
  ...group('Child','Food & drinks','Snacks|Water bottle'),
  ...group('Partner','Clothing & shoes','Airport outfit|T-shirts|Button-up shirts|Jeans|Joggers|Hoodie|Pajamas|Underwear|Socks|Sneakers'),
  ...group('Partner','Personal care','Hair gel|Deodorant|Cologne|Hair comb|Toothbrush|Toothpaste'),
  ...group('Partner','Accessories & essentials','Sunglasses|Watch|Belt|Ring|Wallet|Passport|Phone|Phone charger|Headphones'),
  ...group('Shared','Medicine & first aid',"Pain reliever|Upset stomach medication|Acid reflux medication|Personal medications|Children's medications|Bandages|Antiseptic wipes|Thermometer"),
  ...group('Shared','Travel essentials','Travel documents|Luggage tags|Luggage trackers|Extra wet wipes|Tissues|Laundry bag|Reusable shopping bag'),
];
export const taskTemplate=group('Shared','Before departure','Check passport validity|Confirm flights and hotels|Check entry requirements|Arrange airport transportation|Download offline maps|Check travel insurance|Charge devices','tasks');
export function seasonalTemplate(owner:Owner,season:'warm'|'cold'){
  return group(owner,'Clothing & shoes',season==='warm'?'Swimwear|Cover-up|Sandals|Shorts|Lightweight outfits|Insect repellent|Beach bag':'Winter coat|Thermal tops|Thermal bottoms|Tights|Gloves|Scarf|Warm hat|Warm socks|Hand warmers');
}
const key=(i:TemplateItem)=>JSON.stringify([i.kind,i.owner,i.name.trim().toLowerCase()]);
export function applyTemplate(items:Item[],template:TemplateItem[]):Item[]{
  const seen=new Set(items.map(key));
  const added:Item[]=[];
  for(const item of template){const k=key(item);if(seen.has(k))continue;seen.add(k);added.push({...item,id:crypto.randomUUID(),done:false});}
  return [...items,...added];
}
export function defaultItems(){return applyTemplate([], [...familyTemplate,...taskTemplate]);}
