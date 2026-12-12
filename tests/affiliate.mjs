import {test} from "node:test";
import assert from "node:assert/strict";
import {reconcile} from "../scripts/affiliate-ledger.mjs";

const event={id:"testA",day:"2026-03-31",partner:"prusa",type:"commission",cents:400};
const entries=(...rows)=>rows.map(x=>JSON.stringify(x)).join("\n");
test("referrals and later commission reversals reconcile in separate quarters",()=>{
  const totals=reconcile(entries({...event,type:"referral",id:"r",cents:0},event,
    {...event,type:"refund",day:"2026-04-01",id:"adjust",ref:event.id,cents:250}));
  assert.deepEqual(totals.map(x=>[x.quarter,x.referrals,x.netCents]),[["2026-Q1",1,400],["2026-Q2",0,-250]]);
  assert.deepEqual(reconcile(""),[]);
});
test("rejects advertising, duplicate IDs, extra personal fields and invalid refunds",()=>{
  const refund={...event,id:"b",type:"refund",ref:event.id};
  for(const record of [event,{...refund,cents:401},{...refund,partner:"pcbway"},{...event,id:"c",type:"ad"},
    {...refund,day:"2026-02-30"},{...refund,email:"example.invalid"}]){
    assert.throws(()=>reconcile(entries(event,record)),/line 2/);
  }
  assert.throws(()=>reconcile(entries(event,refund,{...refund,id:"c"})),/line 3/);
});
