import type {ReactNode} from 'react';
import {Link,useLocation} from 'react-router-dom';
import {Settings} from 'lucide-react';
import type {LucideIcon} from 'lucide-react';

export function PageHeading({title,icon:Icon,nested=false,actions}:{actions?:ReactNode;title:string;icon:LucideIcon;nested?:boolean}){
 const {pathname}=useLocation();
 const tripBase=pathname.match(/^\/trips\/[^/]+/)?.[0];
 const manage=!nested&&tripBase&&pathname!==tripBase+'/manage'&&pathname!==tripBase+'/lists';
 const Tag=nested?"h2":"h1";
 const heading=<Tag className={"page-heading"+(nested?" page-heading-nested":"")}><Icon size={22} aria-hidden="true"/><span>{title} ♡</span></Tag>;
 return manage||actions?<div style={{display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:6}}>{heading}<div className="editor-actions journal-heading-actions" style={{display:'flex',alignItems:'center',flexWrap:'wrap',gap:8,margin:0,marginLeft:'auto'}}>{manage&&<Link className="journal-icon-action" aria-label="Manage trip" title="Manage trip" to={tripBase+'/manage'}><Settings size={20} aria-hidden="true"/></Link>}{actions}</div></div>:heading;
}
