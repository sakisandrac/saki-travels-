import { describe, expect, it } from 'vitest';
import { navigation } from './navigation';
describe('navigation',()=>{it('has five unique routes including home',()=>{expect(navigation).toHaveLength(5);expect(new Set(navigation.map(x=>x.path)).size).toBe(5);expect(navigation[0].path).toBe('/');});});
