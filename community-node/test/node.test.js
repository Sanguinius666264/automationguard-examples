'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const { audit, duplicates, reconcile }=require('../nodes/AutomationGuard/reconcile');
const {AutomationGuard}=require('../nodes/AutomationGuard/AutomationGuard.node');
const fixtures=[
  {
    "fn": "audit",
    "input": {
      "expectedIds": [
        "ORDER-100",
        "ORDER-101",
        "ORDER-102"
      ],
      "destinationIds": [
        "CONTROL-ORDER",
        "ORDER-100",
        "ORDER-102"
      ],
      "controlId": "CONTROL-ORDER",
      "complete": true
    },
    "file": "missing-orders.json"
  },
  {
    "fn": "duplicates",
    "input": {
      "destinationIds": [
        "INV-101",
        "INV-102",
        "INV-101",
        "INV-103",
        "INV-102",
        "INV-102"
      ],
      "complete": true
    },
    "file": "duplicate-invoices.json"
  },
  {
    "fn": "reconcile",
    "input": {
      "asOf": "2026-01-06T09:15:00.000Z",
      "slaMinutes": 5,
      "graceMinutes": 1,
      "controlId": "CONTROL-CRM",
      "expected": [
        {
          "id": "LEAD-101",
          "acceptedAt": "2026-01-06T09:00:00.000Z"
        },
        {
          "id": "LEAD-102",
          "acceptedAt": "2026-01-06T09:00:00.000Z"
        },
        {
          "id": "LEAD-103",
          "acceptedAt": "2026-01-06T09:00:00.000Z"
        }
      ],
      "snapshots": [
        {
          "readAt": "2026-01-06T09:03:00.000Z",
          "complete": true,
          "ids": [
            "CONTROL-CRM",
            "LEAD-101"
          ]
        },
        {
          "readAt": "2026-01-06T09:06:00.000Z",
          "complete": true,
          "ids": [
            "CONTROL-CRM",
            "LEAD-101"
          ]
        },
        {
          "readAt": "2026-01-06T09:08:00.000Z",
          "complete": true,
          "ids": [
            "CONTROL-CRM",
            "LEAD-101",
            "LEAD-102"
          ]
        }
      ]
    },
    "file": "late-crm-leads.json"
  }
];
const expected=[['matched','missing','matched'],['INV-101','INV-102'],['confirmed_on_time','recovered','missing']];
test('snapshot audit detects absence with a control, incomplete data fails closed',()=>{
 const x=fixtures[0].input; assert.deepEqual(audit(x).outcomes.map(o=>o.status),expected[0]);
 assert.equal(audit({...x,complete:false}).counts.missing,0);
 assert.equal(audit({...x,destinationIds:['ORDER-100']}).counts.unverified,3);
 assert.equal(audit({...x,destinationIds:['CONTROL-ORDER','ORDER-100','ORDER-100']}).counts.duplicateObserved,1);
 assert.throws(()=>audit({...x,expectedIds:['ORDER-100','ORDER-100']}));
});
test('duplicate counts and incomplete evidence',()=>{
 const x=fixtures[1].input; assert.deepEqual(duplicates(x).duplicates.map(o=>o.id),expected[1]);
 assert.equal(duplicates(x).extraOccurrences,3);
 assert.equal(duplicates({destinationIds:['A'],complete:false}).result,'unverified');
 assert.throws(()=>duplicates({destinationIds:[''],complete:true}));
});
test('deadline replay preserves incident and resolution',()=>{
 const x=fixtures[2].input, r=reconcile(x); assert.deepEqual(r.outcomes.map(o=>o.state),expected[2]);
 assert.equal(r.openIncidents,1); assert.equal(r.outcomes[1].incidentResolvedAt,'2026-01-06T09:08:00.000Z');
 assert.throws(()=>reconcile({...x,snapshots:x.snapshots.toReversed()}));
 assert.equal(reconcile({...x,snapshots:[]}).counts.unverified,3);
});
test('node returns paired reports per input for all operations',async()=>{
 for(const f of fixtures){
 const ctx={getInputData:()=>[{json:f.input},{json:f.input}],getNodeParameter:()=>f.fn,continueOnFail:()=>false};
 const [out]=await new AutomationGuard().execute.call(ctx);
 assert.equal(out.length,2); assert.deepEqual(out[1].pairedItem,{item:1});
 assert.deepEqual(out[0].json,({audit,duplicates,reconcile})[f.fn](f.input));
 }
});
test('node fails closed and continueOnFail emits unverified',async()=>{
 const ctx={getInputData:()=>[{json:{}}],getNodeParameter:()=>'audit',continueOnFail:()=>false};
 await assert.rejects(new AutomationGuard().execute.call(ctx));
 ctx.continueOnFail=()=>true; const [out]=await new AutomationGuard().execute.call(ctx);
 assert.equal(out[0].json.state,'unverified');
});
test('workflow templates execute embedded code with the same result as the node',()=>{
 for(const f of fixtures){
 const workflow=require('../../templates/'+f.file);
 assert.equal(workflow.active,false);
 const config=JSON.parse(workflow.nodes.find(n=>n.type==='n8n-nodes-base.set').parameters.jsonOutput);
 const script=workflow.nodes.find(n=>n.type==='n8n-nodes-base.code').parameters.jsCode;
 const result=new Function('$input',script)({all:()=>[{json:config}]});
 assert.deepEqual(result[0].json,({audit,duplicates,reconcile})[f.fn](f.input));
 }
});
