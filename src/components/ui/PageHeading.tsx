import type {LucideIcon} from 'lucide-react';

export function PageHeading({title,icon:Icon,nested=false}:{title:string;icon:LucideIcon;nested?:boolean}){
 const Tag=nested?"h2":"h1";
 return <Tag className={"page-heading"+(nested?" page-heading-nested":"")}><Icon size={22} aria-hidden="true"/><span>{title} ♡</span></Tag>;
}
