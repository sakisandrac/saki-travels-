import {useEffect,useRef,useState} from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type {MapPin} from './mapPins';
import {mapLink} from './location';
export function PlacesMap({pins}:{pins:MapPin[]}){
 const container=useRef<HTMLDivElement>(null),[selected,setSelected]=useState<string|null>(null),[failed,setFailed]=useState(false);
 const key=import.meta.env.VITE_GEOAPIFY_MAP_KEY as string|undefined;
 useEffect(()=>{
 if(!container.current||!pins.length||!key)return;
 const map=L.map(container.current,{scrollWheelZoom:false});
 const tiles=L.tileLayer('https://maps.geoapify.com/v1/tile/osm-bright/{z}/{x}/{y}.png?apiKey='+encodeURIComponent(key),{maxZoom:19,attribution:'<a href="https://www.geoapify.com/">Geoapify</a> | <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'}).addTo(map);
 tiles.on('tileerror',()=>setFailed(true));
 const bounds:L.LatLngTuple[]= [];
 for(const pin of pins){const point:L.LatLngTuple=[pin.latitude,pin.longitude];bounds.push(point);const marker=L.circleMarker(point,{radius:9,color:'#fff',weight:2,fillColor:pin.scheduled?'#a3446c':'#78899a',fillOpacity:1}).addTo(map);const label=document.createElement('span');label.textContent=pin.place.name;marker.bindTooltip(label);marker.on('click',()=>setSelected(pin.place.id));}
 map.fitBounds(bounds,{padding:[24,24],maxZoom:15});
 const observer=new ResizeObserver(()=>{map.invalidateSize();});observer.observe(container.current);
 return()=>{observer.disconnect();map.remove();};
 },[pins,key]);
 const place=pins.find(p=>p.place.id===selected)?.place;
 return <section><p>● Planned places · ○ Other saved places</p>{!pins.length?<p>No places with coordinates in this view.</p>:!key?<p>Map tiles are not configured. Use the location links below.</p>:<div ref={container} aria-label="Interactive location map" style={{height:320,borderRadius:16,overflow:'hidden',isolation:'isolate'}}/>}{failed&&<p role="status">Some map tiles could not load. Location links still work.</p>}{place&&<p><strong>{place.name}</strong> · <a href={mapLink(place)} target="_blank" rel="noreferrer">Open in Google Maps</a></p>}<ul>{pins.map(p=><li key={p.place.id}><a href={mapLink(p.place)} target="_blank" rel="noreferrer">{p.place.name}</a>{p.scheduled?' · Planned':''}</li>)}</ul></section>;
}
