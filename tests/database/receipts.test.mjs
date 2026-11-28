import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
test('receipts survive later writes and duplicate IDs roll back atomically',()=>{
 const db=new DatabaseSync(':memory:');
 try{
 for(const migration of ['0001_core','0002_checklists','0003_checklist_receipts'])db.exec(readFileSync(new URL('../../migrations/'+migration+'.sql',import.meta.url),'utf8'));
 db.exec("INSERT INTO users(id,access_subject,email) VALUES('u','s','demo@example.test')");
 db.exec("INSERT INTO trips(id,name,start_date,end_date,created_by,updated_by) VALUES('t','Demo','2027-01-01','2027-01-02','u','u')");
 db.exec("INSERT INTO checklist_items(trip_id,id,kind,name,category,owner,quantity,location,mutation_subject,mutation_id,mutation_hash) VALUES('t','i','packing','Passport','Essentials','Me',1,'Purse','s','m1','h1')");
 db.exec("UPDATE checklist_items SET version=2,done=1,mutation_id='m2',mutation_hash='h2' WHERE id='i'");
 assert.equal(db.prepare("SELECT version FROM checklist_receipts WHERE mutation_id='m1'").get().version,1);
 assert.equal(db.prepare("SELECT version FROM checklist_receipts WHERE mutation_id='m2'").get().version,2);
 assert.throws(()=>db.exec("UPDATE checklist_items SET version=3,done=0,mutation_id='m1' WHERE id='i'"));
 assert.equal(db.prepare("SELECT version FROM checklist_items WHERE id='i'").get().version,2);
 }finally{db.close();}
});
