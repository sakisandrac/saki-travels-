import {describe,it,expect} from 'vitest';
import {trustedSubject,trustDuration} from './trustedDevice';
describe('offline trust',()=>{it('accepts an unexpired account',()=>expect(trustedSubject(JSON.stringify({subject:'a',expires:2000}),1000)).toBe('a'));it('rejects expired trust',()=>expect(trustedSubject(JSON.stringify({subject:'a',expires:1000}),1000)).toBe(''));it('rejects invalid data',()=>expect(trustedSubject('bad',1000)).toBe(''));it('rejects excessive duration',()=>expect(trustedSubject(JSON.stringify({subject:'a',expires:1001+trustDuration}),1000)).toBe(''));});
