import {describe,it,expect} from 'vitest';
import {validateBook} from './bookModel';
describe('library book validation',()=>{const b={title:'Example',status:'reading',favorite:0,rating:null};it('accepts minimal book',()=>expect(validateBook(b)).not.toBeNull());it('rejects invalid status, rating and cover',()=>{expect(validateBook({...b,status:'bad'})).toBeNull();expect(validateBook({...b,rating:6})).toBeNull();expect(validateBook({...b,cover_url:'javascript:alert(1)'})).toBeNull();});});
