import { describe, it, expect } from 'vitest';
import { can } from './permissions';
describe('trip permissions', () => {
  it('denies users without membership', () => expect(can(null, 'read')).toBe(false));
  it('limits viewers to reading', () => { expect(can('viewer','read')).toBe(true); expect(can('viewer','edit')).toBe(false); expect(can('viewer','manage')).toBe(false); });
  it('allows editors to edit but not manage', () => { expect(can('editor','edit')).toBe(true); expect(can('editor','manage')).toBe(false); });
  it('allows admins to manage', () => expect(can('admin','manage')).toBe(true));
});
