import { House, Map, Ticket, ListChecks, Folder } from 'lucide-react';
export const navigation = [
  { path: '/', label: 'Home', icon: House },
  { path: '/explore', label: 'Explore', icon: Map },
  { path: '/bookings', label: 'Bookings', icon: Ticket },
  { path: '/lists', label: 'Lists', icon: ListChecks },
  { path: '/documents', label: 'Docs', icon: Folder },
] as const;
