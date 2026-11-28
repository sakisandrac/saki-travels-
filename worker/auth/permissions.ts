export type Role = 'admin' | 'editor' | 'viewer';
export type Permission = 'read' | 'edit' | 'manage';
export function can(role: Role | null, permission: Permission): boolean {
  if (role === 'admin') return true;
  if (role === 'editor') return permission !== 'manage';
  return role === 'viewer' && permission === 'read';
}
