import { Heart } from 'lucide-react';
import { Card } from '../Card';
export function EmptyState({ title, description }: { title: string; description: string }) {
  return <Card className="empty-state"><Heart aria-hidden="true"/><h1>{title}</h1><p>{description}</p></Card>;
}
