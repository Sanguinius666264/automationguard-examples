'use strict';
function reconcile(input) {
  const fail = reason => { throw new Error('Reconciliation input: '+reason); };
  const keys = (value, fields) => value && typeof value==='object' && !Array.isArray(value) &&
    Object.keys(value).length===fields.length && fields.every(k=>Object.hasOwn(value,k));
  const safeId = id => typeof id==='string' && /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(id);
  const timestamp = value => {
    if(typeof value!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value))fail('use UTC ISO timestamps, including milliseconds');
    const ms=Date.parse(value);
    if(!Number.isSafeInteger(ms)||new Date(ms).toISOString()!==value)fail('invalid timestamp');
    return ms;
  };
  const iso = ms => ms===null?null:new Date(ms).toISOString();
  if(!keys(input,['asOf','slaMinutes','graceMinutes','controlId','expected','snapshots']))fail('exact configuration fields required');
  const asOf=timestamp(input.asOf), sla=input.slaMinutes, grace=input.graceMinutes;
  if(!Number.isInteger(sla)||sla<1||sla>10080||!Number.isInteger(grace)||grace<0||grace>1440)fail('SLA or grace outside bounds');
  if(!safeId(input.controlId))fail('invalid control ID');
  if(!Array.isArray(input.expected)||input.expected.length<1||input.expected.length>100)fail('expect 1–100 deliveries');
  const ids=new Set();
  const expected=input.expected.map(row=>{
    if(!keys(row,['id','acceptedAt'])||!safeId(row.id)||row.id===input.controlId||ids.has(row.id))fail('invalid or duplicate obligation ID');
    ids.add(row.id);
    const accepted=timestamp(row.acceptedAt);
    if(accepted>asOf)fail('obligation starts after report cut-off');
    const deadline=accepted+sla*60000, graceEnd=deadline+grace*60000;
    if(new Date(graceEnd).getUTCFullYear()>9999)fail('deadline out of range');
    return {id:row.id,accepted,deadline,graceEnd};
  });
  if(!Array.isArray(input.snapshots)||input.snapshots.length>30)fail('maximum 30 snapshots');
  let previous=-Infinity;
  const snapshots=input.snapshots.map(row=>{
    if(!keys(row,['readAt','complete','ids'])||typeof row.complete!=='boolean'||
       !Array.isArray(row.ids)||row.ids.length>500||!row.ids.every(safeId))fail('invalid destination snapshot');
    const at=timestamp(row.readAt);
    if(at<=previous||at>asOf)fail('snapshots must be strictly ordered and no later than report cut-off');
    previous=at;
    const counts=new Map();
    for(const id of row.ids)counts.set(id,(counts.get(id)||0)+1);
    return {at,complete:row.complete,counts};
  });
  const outcomes=expected.map(e=>{
    let proof=null,opened=null,resolved=null,lastRead=null,coverage='unverified',reason='no-post-acceptance-read';
    for(const s of snapshots){
      if(s.at<e.accepted)continue;
      lastRead=s.at;
      if(!s.complete){coverage='unverified';reason='incomplete-read';continue;}
      const count=s.counts.get(e.id)||0, control=s.counts.get(input.controlId)||0;
      if(count>1){coverage='unverified';reason='duplicate-destination-id';continue;}
      if(count===1){
        coverage='verified';reason='exact-match';
        if(proof===null){proof=s.at;if(opened!==null)resolved=s.at;}
        continue;
      }
      if(control!==1){coverage='unverified';reason='control-not-unique';continue;}
      coverage='verified';reason='complete-negative';
      if(proof===null&&opened===null&&s.at>=e.graceEnd)opened=s.at;
    }
    const state=proof!==null?(proof<=e.deadline?'confirmed_on_time':opened!==null?'recovered':'confirmed_after_deadline'):
      opened!==null?'missing':coverage==='verified'&&asOf<e.graceEnd?'pending':'unverified';
    // Historical proof is retained even if a later read is unavailable or the
    // record disappears; this is not a guarantee of the record's current state.
    return {id:e.id,acceptedAt:iso(e.accepted),deadline:iso(e.deadline),graceEnd:iso(e.graceEnd),
      state,proofObservedAt:iso(proof),incidentOpenedAt:iso(opened),incidentResolvedAt:iso(resolved),
      lastSnapshotAt:iso(lastRead),latestCoverage:coverage,latestReason:reason};
  });
  const counts=Object.fromEntries(['confirmed_on_time','confirmed_after_deadline','recovered','missing','pending','unverified'].map(s=>[s,0]));
  for(const outcome of outcomes)counts[outcome.state]++;
  return {schema:'automationguard-reconciliation-v1',mode:'supplied-snapshot-replay',asOf:input.asOf,
    expectedCount:expected.length,snapshotCount:snapshots.length,counts,
    openIncidents:outcomes.filter(o=>o.incidentOpenedAt!==null&&o.incidentResolvedAt===null).length,
    latestCoverageUnverified:outcomes.filter(o=>o.latestCoverage==='unverified').length,
    outcomes};
}

function audit(input) {
  const fail = message => { throw new Error('Snapshot audit: ' + message); };
  const validId = id => typeof id === 'string' && /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(id);
  if (!input || typeof input !== 'object' || Array.isArray(input)) fail('provide an object');
  const { expectedIds, destinationIds, controlId, complete } = input;
  if (!Array.isArray(expectedIds) || expectedIds.length < 1 || expectedIds.length > 100 || !expectedIds.every(validId) || new Set(expectedIds).size !== expectedIds.length) fail('provide 1–100 unique expected IDs');
  if (!Array.isArray(destinationIds) || destinationIds.length > 500 || !destinationIds.every(validId)) fail('provide at most 500 destination IDs');
  if (!validId(controlId) || expectedIds.includes(controlId) || typeof complete !== 'boolean') fail('provide a separate control ID and a boolean complete flag');
  const counts = new Map();
  for (const id of destinationIds) counts.set(id, (counts.get(id) || 0) + 1);
  const trusted = complete && counts.get(controlId) === 1;
  const outcomes = expectedIds.map(id => {
    const observedCount = counts.get(id) || 0;
    const status = observedCount > 1 ? 'duplicate-observed' : !trusted ? 'unverified' : observedCount === 1 ? 'matched' : 'missing';
    return {id, observedCount, status};
  });
  const expected = new Set(expectedIds);
  const unexpected = [...counts].filter(([id]) => id !== controlId && !expected.has(id)).map(([id, observedCount]) => ({id, observedCount}));
  return {schema:'automationguard-snapshot-audit-v1', coverage:trusted?'verified-snapshot':'unverified', reason:!complete?'incomplete-read':counts.get(controlId)!==1?'control-not-unique':'complete-read-with-control', outcomes, unexpected,
    observedDuplicates:[...counts].filter(([id,count])=>id!==controlId&&count>1).map(([id,observedCount])=>({id,observedCount})),
    counts:{matched:outcomes.filter(x=>x.status==='matched').length,missing:outcomes.filter(x=>x.status==='missing').length,duplicateObserved:outcomes.filter(x=>x.status==='duplicate-observed').length,unverified:outcomes.filter(x=>x.status==='unverified').length}};
}

function duplicates(input) {
  const fail = message => { throw new Error('Duplicate audit: ' + message); };
  const valid = id => typeof id === 'string' && /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(id);
  if (!input || typeof input !== 'object' || !Array.isArray(input.destinationIds) || input.destinationIds.length > 500 || !input.destinationIds.every(valid) || typeof input.complete !== 'boolean') fail('provide up to 500 destination IDs and a boolean complete flag');
  const counts = new Map();
  for (const id of input.destinationIds) counts.set(id, (counts.get(id) || 0) + 1);
  const duplicates = [...counts].filter(([,count])=>count>1).map(([id,observedCount])=>({id,observedCount,extraOccurrences:observedCount-1}));
  return {schema:'automationguard-duplicate-audit-v1',complete:input.complete,observedRows:input.destinationIds.length,uniqueIds:counts.size,duplicates,extraOccurrences:duplicates.reduce((n,d)=>n+d.extraOccurrences,0),result:duplicates.length?'duplicates-observed':input.complete?'no-duplicates-in-supplied-snapshot':'unverified'};
}

module.exports = { reconcile, audit, duplicates };
