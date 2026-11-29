import type {LucideIcon} from 'lucide-react';

export function PageHeading({title,icon:Icon}:{title:string;icon:LucideIcon}){
 return <h1 className="page-heading"><Icon size={22} aria-hidden="true"/><span>{title} ♡</span></h1>;
}
