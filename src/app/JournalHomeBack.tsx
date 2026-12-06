import {Link} from 'react-router-dom';
import {ArrowLeft} from 'lucide-react';
export function JournalHomeBack({color}:{color:string}){
 return <Link to="/planner" style={{display:'flex',alignItems:'center',gap:8,width:'fit-content',minHeight:36,margin:'0 0 8px',padding:'0 4px',fontFamily:'inherit',fontSize:'14px',fontWeight:600,lineHeight:1.2,color,textDecoration:'none',background:'none',border:0}}><ArrowLeft size={18} aria-hidden="true"/>My journals</Link>;
}
