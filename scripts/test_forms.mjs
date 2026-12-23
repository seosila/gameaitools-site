import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import {handleForms} from '../cloudflare/forms-worker.mjs';
function setup() {
 const db=new DatabaseSync(':memory:');
 db.exec(fs.readFileSync(new URL('../cloudflare/forms-schema.sql',import.meta.url),'utf8'));
 const sent=[];
 const stmt=(sql,args=[])=>({sql,args,bind:(...v)=>stmt(sql,v),first:async()=>db.prepare(sql).get(...args),run:async()=>db.prepare(sql).run(...args)});
 const env={FORMS_DB:{prepare:stmt,batch:async items=>{db.exec('BEGIN');try{for(const x of items)db.prepare(x.sql).run(...x.args);db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}}},EMAIL:{send:async m=>sent.push(m)},FORM_RATE_SECRET:'test-only',FORM_EMAIL_TO:'owner@example.invalid'};
 const send=(lang,kind,fields)=>handleForms(new Request('https://preview.example.invalid/api/forms/'+lang+'/'+kind,{method:'POST',body:new URLSearchParams(fields)}),env);
 return {db,env,sent,send};
}
const common={name:'Test',email:'preview@example.invalid',message:'Example synthetic test only, do not publish'};
const submit={...common,package:'basic',tool_name:'Example',tool_url:'https://example.invalid',category:'AI game coding',pricing_model:'Free / open source',submission_acknowledgement:'Confirmed'};
test('both forms save separate contacts and simulated emails',async()=>{
 const {db,send,sent}=setup();
 for(const lang of ['en']){
   for(const kind of ['submit','contact']){
     const fields=kind==='submit'?{...submit,order_reference:'GAT-'+crypto.randomUUID().toUpperCase()}:{...common,topic:'General feedback'};
     const result=await send(lang,kind,fields);assert.equal(result.status,200);assert.equal((await result.json()).ok,true);
   }
 }
 assert.equal(db.prepare('SELECT count(*) n FROM submissions').get().n,2);
 assert.equal(db.prepare('SELECT count(*) n FROM submission_contacts').get().n,2);
 assert.equal(sent.length,2);
 assert.equal(db.prepare("SELECT count(*) n FROM submissions WHERE email_status='sent'").get().n,2);
});
test('paid amount derived server-side, paid consent enforced, retries idempotent',async()=>{
 const {db,send,sent}=setup();const data={...submit,package:'premium',amount_eur:'1',order_reference:'GAT-123'};
 assert.equal((await send('en','submit',data)).status,400);
 data.business_purchase='Confirmed';
 assert.equal((await send('en','submit',data)).status,200);
 assert.equal((await send('en','submit',data)).status,200);
 assert.equal(sent.length,1);
 assert.equal(JSON.parse(db.prepare('SELECT details_json FROM submissions').get().details_json).amount_eur,'29');
});
test('email failure still saves data and marks failure; invalid request rejected',async()=>{
 const {db,env,send}=setup();env.EMAIL.send=async()=>{throw Error('offline');};
 assert.equal((await send('en','submit',submit)).status,200);
 assert.equal(db.prepare('SELECT email_status FROM submissions').get().email_status,'failed');
 assert.equal((await send('en','submit',{...submit,tool_url:'javascript:alert(1)'})).status,400);
 assert.equal((await send('en','contact',{email:'wrong'})).status,400);
});
test('suspected bot and duplicate accepted and classified, not silently discarded',async()=>{
 const {db,send}=setup();assert.equal((await send('en','submit',submit)).status,200);
 assert.equal((await send('en','submit',submit)).status,200);
 assert.equal((await send('en','submit',{...submit,_gotcha:'filled'})).status,200);
 assert.deepEqual(db.prepare('SELECT review_status FROM submissions ORDER BY rowid').all().map(r=>r.review_status),['new','duplicate','suspected']);
});
