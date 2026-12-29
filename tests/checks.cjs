const f=require('../flight.js'),assert=require('node:assert/strict'),simulate=require('./route.cjs')
for(const [d,used,safe,expect] of [
  [10,false,false,'hit'],[11,false,false,'ink'],[24,false,false,'ink'],
  [25,false,false,'skip'],[20,true,false,'skip'],[8,true,false,'hit'],
  [7,false,true,'skip'],[16,false,true,'skip']
]) assert.equal(f.contact(d*d,used,safe),expect)
function bullet(dist){return {x:240+dist,y:500,vx:0,vy:0,used:false}}
const test=(...ds)=>({...f.create(),tick:1,pellets:ds.map(bullet)})
let a=test(18)
f.step(a);f.step(a);assert.equal(a.ink,1)
a.pellets[0].x=240;f.step(a);assert.equal(a.life,2)
a=test(5,8,20);f.step(a)
assert.deepEqual([a.life,a.ink,a.safe],[2,0,180])
for(let i=0;i<180;i++)f.step(a)
assert.deepEqual([a.life,a.ink,a.safe],[2,0,0])
f.step(a);assert.equal(a.ink,1)
a=test(4,22)
f.step(a,{burst:true})
assert.deepEqual([a.wing,a.life,a.ink,a.pellets.length],[0,3,0,0])
a.pellets=[bullet(0)];f.step(a,{burst:true});assert.equal(a.life,2)
a=test(0);a.life=1;a.tick=f.END-1;a.stage=2;f.step(a)
assert.equal(a.status,'lost')
a=test(11,12);a.ink=17;f.step(a);assert.equal(a.ink,18)
a=f.create();for(let i=0;i<10800;i++) f.step(a)
assert.equal(a.status,'lost')
for(const mode of [true,false]){
  const {s}=simulate(mode)
  assert.deepEqual([s.status,s.tick,s.life,s.ink,s.wing],[mode?'perfect':'delivered',10800,3,mode?18:0,1])
}
console.log('PASS: boundary, priority, immunity, duplicate, burst, finish, AFK, both routes')

