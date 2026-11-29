import {ChevronLeft} from 'lucide-react';
import {Link} from 'react-router-dom';
export function BackControl({label,to,onClick}:{label:string;to?:string;onClick?:()=>void}){
 const content=<><ChevronLeft size={18} aria-hidden="true"/>{label}</>;
 return to!==undefined?<Link className="back-control" to={to}>{content}</Link>:<button type="button" className="back-control" onClick={onClick}>{content}</button>;
}
