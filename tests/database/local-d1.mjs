import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
const state = mkdtempSync(join(tmpdir(),'saki-d1-'));
const run = (...args) => execFileSync(process.execPath, ['node_modules/wrangler/bin/wrangler.js','d1',...args,'--config','wrangler.production.jsonc','--local','--persist-to',state], {encoding:'utf8'});
try {
  run('migrations','apply','DB');
  const result = JSON.parse(run('execute','DB','--command',"SELECT name FROM sqlite_master WHERE type='table' ORDER BY name",'--json'));
  const names = result.flatMap(r => r.results.map(row => row.name));
  for (const name of ['users','trips','trip_members','destinations','family_profiles','checklist_items','checklist_receipts','itinerary_days','activities','saved_places','bookings','documents','expenses']) assert.ok(names.includes(name),name);
  console.log('Local D1 migration smoke test passed');
} finally {
  rmSync(state,{recursive:true,force:true});
}
