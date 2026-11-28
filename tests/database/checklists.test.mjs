import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
test('checklist migration enforces trip and item constraints',()=>{
 const db=new DatabaseSync(':memory:');
 try{
 db.exec('PRAGMA foreign_keys=ON');
 for(const name of ['0001_core.sql','0002_checklists.sql'])db.exec(readFileSync(new URL('../../migrations/'+name,import.meta.url),'utf8'));
 db.exec("INSERT INTO users(id,access_subject,email) VALUES('u','subject','demo@example.com')");
 db.exec("INSERT INTO trips(id,name,start_date,end_date,created_by,updated_by) VALUES('t','Demo','2027-01-01','2027-01-02','u','u')");
 const insert=db.prepare("INSERT INTO checklist_items(trip_id,id,kind,name,category,owner,quantity,location) VALUES(?,?,'packing','Passport','Essentials','Me',?,'Purse')");
 insert.run('t','a',1);
 assert.equal(db.prepare("SELECT version FROM checklist_items").get().version,1);
 assert.throws(()=>insert.run('t','a',1));
 assert.throws(()=>insert.run('missing','b',1));
 assert.throws(()=>insert.run('t','b',0));
 }finally{db.close();}
});
