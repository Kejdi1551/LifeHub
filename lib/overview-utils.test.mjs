import test from "node:test";
import assert from "node:assert/strict";
import { buildOverviewActivity } from "./overview-utils.mjs";
test("combines events from the personal modules and sorts newest first",()=>{
 const events=buildOverviewActivity({
  tasks:[{id:"t1",title:"Plan trip",dueDate:"2026-12-10",done:false,createdAt:1796860800000}],
  financeRecords:[{id:"f1",type:"expense",category:"Food",date:"2026-12-09",createdAt:1796947200000}],
  shoppingItems:[{id:"s1",name:"Milk",addedAt:"2026-12-08",purchased:true}],
  habits:[{id:"h1",name:"Read",checkIns:["2026-12-10"]}]
 });
 assert.deepEqual(events.map(x=>x.kind),["finance","habit","task","shopping"]);
});
test("ignores malformed events and caps the requested feed length",()=>{
 const events=buildOverviewActivity({tasks:[{id:"bad",title:"bad",createdAt:NaN}],financeRecords:[{id:"x",date:"2026-02-31",createdAt:1}],habits:[{id:"h",name:"read",checkIns:["nope"]}],limit:2});
 assert.deepEqual(events,[]);
});
test("limits the feed to a safe maximum",()=>{
 const tasks=Array.from({length:40},(_,i)=>({id:String(i),title:"Task",dueDate:"2026-12-10",createdAt:i}));
 assert.equal(buildOverviewActivity({tasks,limit:100}).length,30);
});
