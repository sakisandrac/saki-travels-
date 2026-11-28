import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { beforeEach, afterEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';

let db;
beforeEach(() => {
  db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON');
  db.exec(readFileSync(new URL('../../migrations/0001_core.sql', import.meta.url), 'utf8'));
  db.exec("INSERT INTO users(id,access_subject,email) VALUES ('u1','s1','one@example.test'),('u2','s2','two@example.test')");
  db.exec("INSERT INTO trips(id,name,start_date,end_date,created_by,updated_by) VALUES ('t1','Demo','2027-01-01','2027-01-03','u1','u1')");
  db.exec("INSERT INTO trip_members(trip_id,user_id,role) VALUES ('t1','u1','admin')");
});
afterEach(() => db.close());
describe('core migration', () => {
  it('defaults version and currency', () => {
    const row = db.prepare('SELECT version,base_currency FROM trips').get();
    assert.equal(row.version, 1);
    assert.equal(row.base_currency, 'USD');
  });
  it('rejects duplicate membership', () => assert.throws(() => db.exec("INSERT INTO trip_members VALUES ('t1','u1','viewer','now')")));
  it('rejects invalid roles', () => assert.throws(() => db.exec("INSERT INTO trip_members(trip_id,user_id,role) VALUES ('t1','u2','owner')")));
  it('rejects missing trip references', () => assert.throws(() => db.exec("INSERT INTO trip_members(trip_id,user_id,role) VALUES ('missing','u2','viewer')")));
  it('rejects duplicate emails ignoring case', () => assert.throws(() => db.exec("INSERT INTO users(id,access_subject,email) VALUES ('u3','s3','ONE@example.test')")));
  it('rejects reversed trip dates', () => assert.throws(() => db.exec("UPDATE trips SET end_date='2026-12-31' WHERE id='t1'")));
  it('allows a family profile without login', () => {
    db.exec("INSERT INTO family_profiles(id,trip_id,name,created_by,updated_by) VALUES ('p1','t1','Demo child','u1','u1')");
    assert.equal(db.prepare('SELECT user_id FROM family_profiles').get().user_id,null);
  });
  it('rejects linking a profile to a nonmember', () => assert.throws(() => db.exec("INSERT INTO family_profiles(id,trip_id,user_id,name,created_by,updated_by) VALUES ('p1','t1','u2','Demo','u1','u1')")));
  it('rejects reversed destination dates', () => assert.throws(() => db.exec("INSERT INTO destinations(id,trip_id,city,country,timezone,arrival_date,departure_date,currency,created_by,updated_by) VALUES ('d1','t1','Demo','JP','Asia/Tokyo','2027-01-03','2027-01-01','JPY','u1','u1')")));
});
