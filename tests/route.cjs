const f=require('../flight.js')
function route(s,aim){
  const t=s.tick/120-s.stage*30
  let n=0,x=240
  if(s.stage===0){
    while(n<14 && t>n*2+508/(130+3*n)+.24)n++
    x+=Math.round(106*Math.sin(n*.68))+(aim?48:0)
  }else if(s.stage===1){
    while(n<19 && t>n*1.5+3.44)n++
    const a=.29*Math.sin(n*.67)
    x+=452*Math.tan(a+(aim?(a>=0?-.112:.112):0))
  }else{
    while(n<22 && t>n*1.1+3.07)n++
    x+=Math.round(101*Math.sin(n*.76))+(aim?28:0)
  }
  return {left:s.x>x+3,right:s.x<x-3,slow:Math.abs(x-s.x)<35}
}
function simulate(aim,log=false){
  const s=f.create(),path=[]
  while(s.status==='flying'){
    const k=route(s,aim)
    path.push(k)
    for(let i=0;i<6;i++)f.step(s,k,(e)=>{if(log&&e!=='graze')console.log(e,s.tick/120,s.x,s.ink,s.life)})
  }
  if(log)console.log(s.status,s.grazes,s.life)
  return {s,path}
}
if(require.main===module){simulate(true,true);simulate(false,true)}
module.exports=simulate

