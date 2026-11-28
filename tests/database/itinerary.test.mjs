import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
test('itinerary days are unique and activities cannot reference another destination day',()=>{
 const db=new DatabaseSync(':memory:');
 try{
 db.exec('PRAGMA foreign_keys=ON');
 for(const m of ['0001_core','0004_itinerary'])db.exec(readFileSync(new URL('../../migrations/'+m+'.sql',import.meta.url),'utf8'));
 db.exec("INSERT INTO users(id,access_subject,email) VALUES('u','s','demo@example.test')");
 db.exec("INSERT INTO trips(id,name,start_date,end_date,created_by,updated_by) VALUES('t','Demo','2027-04-01','2027-04-05','u','u')");
 for(const id of ['d1','d2'])db.prepare("INSERT INTO destinations(id,trip_id,city,country,timezone,arrival_date,departure_date,currency,created_by,updated_by) VALUES(?,'t','Kyoto','Japan','Asia/Tokyo','2027-04-01','2027-04-05','JPY','u','u')").run(id);
 db.exec("INSERT INTO itinerary_days(id,destination_id,date) VALUES('day','d1','2027-04-01')");
 assert.throws(()=>db.exec("INSERT INTO itinerary_days(id,destination_id,date) VALUES('duplicate','d1','2027-04-01')"));
 const insert=db.prepare("INSERT INTO activities(id,destination_id,itinerary_day_id,title,currency,created_by,updated_by) VALUES(?,?,?,'Shopping','JPY','u','u')");
 assert.throws(()=>insert.run('bad','d2','day'));
 insert.run('flexible','d2',null);
 insert.run('scheduled','d1','day');
 assert.equal(db.prepare('SELECT count(*) AS n FROM activities').get().n,2);
 }finally{db.close();}
});
