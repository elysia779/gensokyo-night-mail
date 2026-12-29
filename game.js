'use strict'
;(()=>{
const $=q=>document.querySelector(q), $$=q=>Array.from(document.querySelectorAll(q))
const world=$('#world'), board=$('#sky'), ctx=board.getContext('2d'), air=$('#wind').getContext('2d')
const sentences=['烟火散了再回来。','后门没闩。','锅里给你留了栗子饭。']
const tips=['按住 Shift 慢行，贴近光弹添墨。','看准圆环缺口，跟着它横移。','守住中间的缝隙，留心下一排。']
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
function resize(){world.style.setProperty('--ratio',Math.min(innerWidth/1280,innerHeight/720))}
resize();window.addEventListener('resize',resize)
const night=$('#night')
const pad=x=>String(x).padStart(2,'0')
const time=t=>pad(Math.floor(t/60))+':'+pad(t%60)
const read=k=>{try{return localStorage.getItem('nightmail.'+k)}catch{return null}}
const save=(k,v)=>{try{localStorage.setItem('nightmail.'+k,v)}catch{}}
let best=read('best')===null?-1:Number(read('best')),sound=read('mute')!=='1',audio
function audioOn(){
  try{
    if(!sound)return
    if(!audio)audio=new AudioContext()
    if(audio.state==='suspended')audio.resume().catch(()=>{})
  }catch{}
}
function fx(freq,end,duration,volume=.06,type='sine'){
  if(!sound||!audio||audio.state!=='running')return
  const o=audio.createOscillator(),g=audio.createGain(),now=audio.currentTime
  o.type=type
  o.frequency.setValueAtTime(freq,now);o.frequency.exponentialRampToValueAtTime(end,now+duration)
  g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(volume,now+.008)
  g.gain.exponentialRampToValueAtTime(.0001,now+duration)
  o.connect(g).connect(audio.destination);o.start();o.stop(now+duration+.01)
}
function setSound(){
  $('#sound').classList.toggle('muted',!sound)
  $('#sound').title=sound?'关闭音效':'开启音效'
  $('#sound').setAttribute('aria-label',$('#sound').title)
}
setSound()
$('#sound').onclick=()=>{sound=!sound;save('mute',sound?'0':'1');setSound();audioOn();fx(680,900,.17)}
if(!document.fullscreenEnabled)$('#full').hidden=true
$('#full').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
  catch{$('#full').title='请按 F11 切换全屏'}
}
let state='home',s,keys={},last=0,delta=0,particles=[],flash=0,shock=null,popup=null,inkShown=-1
const hearts=$$('#hearts i'), lines=$$('#lines p')
$('#meter').innerHTML='<i></i>'.repeat(18)
const bars=$$('#meter i')
function home(){
  state='home';keys={};s=null;hideDialog()
  world.classList.add('home')
  $('#title').hidden=false;$('#flight').hidden=true;$('#pause').hidden=true
  $('#best').textContent=best<0?'':'最佳送达　墨迹 '+best+' / 18'
}
function start(){
  audioOn();fx(380,960,.42)
  s=Flight.create();state='flying';keys={};inkShown=-1;delta=0;last=performance.now()
  particles=[];flash=0;shock=null;popup=null
  hideDialog()
  world.classList.remove('home');$('#title').hidden=true;$('#flight').hidden=false;$('#pause').hidden=false
  showStage();hud();render()
}
function hideDialog(){
  $('#veil').hidden=true
  $('nav').inert=false;$('#title').inert=false
  document.activeElement?.blur()
}
function dialog(kicker,title,body,label,action,cancel,back){
  keys={};$('#pause').hidden=true
  $('#announce').classList.remove('show')
  $('#heading').textContent=title;$('#kicker').textContent=kicker;$('#content').innerHTML=body
  $('#go').textContent=label;$('#go').onclick=action;$('#backBtn').textContent=cancel;$('#backBtn').onclick=back
  $('nav').inert=true;$('#title').inert=true;$('#veil').hidden=false;$('#go').focus({preventScroll:true})
}
function help(){
  state='help'
  dialog('送信须知','玩法说明',`<div class="rules">
  <p>夜雾洇花了信上的字。护送纸鹤飞过三段航程，<b>坚持 90 秒</b> 即可送达。</p>
  <p><b>方向键</b> 移动，按住 <b>Shift</b> 慢行。只有胸前红点会受伤，翅膀可以穿过光弹。</p>
  <p><b>擦弹添墨</b>　让光弹进入虚线圈，避开红点。每颗弹只添一次墨，每 6 点显出一句家书，集满 18 点即可读完整封信。</p>
  <p><b>空格键</b> 展翅清场，全程限一次。受击扣一点耐久，随后保护 1.5 秒，保护时无法添墨。</p>
  <p><b>Esc</b> 暂停或继续。离开窗口时自动暂停。</p></div>`,'启程送信',start,'返回标题',home)
}
function pause(){
  if(state!=='flying')return
  state='paused'
  dialog(Flight.routes[s.stage].slice(0,2).join('　'),'飞行暂停',
  `<p>余时 <b>${$('#clock').textContent}</b>　　耐久 ${s.life} / 3　　墨迹 ${s.ink} / 18</p>
  <p>方向键移动，按住 Shift 慢行。<br>${s.wing?'空格键可展翅清场一次。':'这趟的展翅机会已用完。'}</p>`,'继续飞行',resume,'放弃并返回',home)
}
function resume(){
  hideDialog();$('#pause').hidden=false;keys={};state='flying';last=performance.now();delta=0
}
function finish(){
  state='result'
  const success=s.status!=='lost',perfect=s.status==='perfect'
  if(success&&s.ink>best){best=s.ink;save('best',best)}
  fx(success?540:210,success?1050:60,.8,.08,'triangle')
  const text=perfect?'字迹如初':success?'已送达':'未送达'
  const letter=sentences.map((x,i)=>'<p>'+(s.ink>=6*(i+1)?x:'﹏﹏﹏﹏﹏﹏')+'</p>').join('')
  const end=perfect?'家书完整地送到了神社。':success?'信已送到。再收集 '+(18-s.ink)+' 点墨，就能读完整封信。':'纸鹤落在了'+Flight.routes[s.stage][1]+'。'+(s.wing?'下次遇险时，试试按空格展翅。':'试试按住 Shift，慢慢穿过缺口。')
  dialog(success?'博丽神社':'送信中断',perfect?'字迹如初':success?'家书送达':'纸鹤折翼',
    `<div class="paper">${letter}<span class="post">${text}</span></div>
    <p>飞行 ${time(Math.floor(s.tick/120))}　　耐久 ${s.life} / 3　　墨迹 ${s.ink} / 18</p><p>${end}</p>`,
    '再送一封',start,'返回标题',home)
}
$('#play').onclick=start;$('#guide').onclick=help;$('#pause').onclick=pause
window.addEventListener('blur',pause)
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
const mapping={ArrowLeft:'left',ArrowUp:'up',ArrowDown:'down',ArrowRight:'right',ShiftLeft:'slow',ShiftRight:'slow',Space:'burst'}
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return
  if(e.code==='Escape'){
    e.preventDefault()
    if(e.repeat)return
    if(state==='flying')pause()
    else if(state==='paused')resume()
    else if(state!=='home')home()
  }else if(state==='flying' && mapping[e.code]){
    e.preventDefault()
    if(!e.repeat)keys[mapping[e.code]]=true
  }else if(e.code==='Enter'&&!e.repeat&&state==='home'&&document.activeElement===document.body){start()}
})
window.addEventListener('keyup',e=>{
  if(mapping[e.code]&&e.code!=='Space')keys[mapping[e.code]]=false
  if(e.shiftKey)keys.slow=true
})
function showStage(){
  const [num,place,name]=Flight.routes[s.stage]
  $('#route span').textContent=num;$('#route b').textContent=place
  $('#tip').textContent=tips[s.stage]
  $('#announce small').textContent=num+'　'+place;$('#announce strong').textContent=name
  const label=$('#announce');label.classList.remove('show');void label.offsetWidth;label.classList.add('show')
}
function hud(){
  // 避免航段标题挡住已经飞到上半屏的纸鹤。
  if(s.tick%3600>190 || s.y<315)$('#announce').classList.remove('show')
  const secs=Math.ceil((Flight.END-s.tick)/Flight.HZ)
  if($('#clock').textContent!==time(secs))$('#clock').textContent=time(secs)
  $('.progress em').style.width=(s.tick/Flight.END)*100+'%'
  hearts.forEach((a,i)=>a.classList.toggle('empty',i>=s.life))
  const wing=s.wing?'可用 × 1':'已使用'
  if($('#wing').textContent!==wing)$('#wing').textContent=wing
  if(s.ink===inkShown)return
  inkShown=s.ink
  bars.forEach((b,i)=>b.classList.toggle('lit',i<s.ink))
  lines.forEach((p,i)=>{
    const fog=s.ink<6*(i+1)
    p.textContent=fog?'﹏﹏﹏﹏﹏﹏':sentences[i]
    p.classList.toggle('fog',fog)
  })
  $('#ink').textContent=s.ink+' / 18'
  $('#hint').textContent=s.ink===18?'字迹已复原':'再擦 '+(6-s.ink%6)+' 次显字'
}
function sparks(x,y,color,n){
  if(reduced)return
  for(let i=0;i<n;i++){
    const a=Math.random()*Math.PI*2,r=22+Math.random()*95
    particles.push({x,y,color,vx:r*Math.cos(a),vy:r*Math.sin(a),life:.48})
  }
}
function notify(type,data){
  if(type==='hit'){
    flash=.23;sparks(s.x,s.y,'#ff7d73',23);fx(225,46,.36,.12,'triangle')
    popup={text:'耐久 −1',age:0,color:'#ff9897',x:s.x,y:s.y}
  }else if(type==='burst'){
    shock={x:s.x,y:s.y,age:0}
    data.forEach(b=>sparks(b.x,b.y,'#fff2bd',2));fx(170,1120,.55,.075,'triangle')
  }else if(type==='graze'){
    data.forEach(b=>sparks(b.x,b.y,'#ffe994',5))
    fx(1180,1530,.115,.032)
    popup={text:s.ink===18?'擦弹':'添墨 +'+data.length,age:0,x:s.x,y:s.y,color:'#ffdf95'}
  }else if(type==='reveal'){
    fx(820,840,.55,.07)
    popup.text=data===3?'字迹如初':'显出一行字'
    if(!reduced)$('#lines').children[data-1].animate([{opacity:.05,transform:'translateY(4px)'},{opacity:1,transform:'none'}],700)
  }else if(type==='stage'){showStage();fx(380,960,.45)}
}
function advance(){
  Flight.step(s,keys,notify);keys.burst=false
  const dt=1/120
  flash=Math.max(0,flash-dt)
  if(shock&&(shock.age+=dt)>.6)shock=null
  if(popup&&(popup.age+=dt)>.64)popup=null
  particles=particles.filter(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;return (p.life-=dt)>0})
}

// 光晕预绘到小画布，弹芯和碰撞半径一致。
const tau=Math.PI*2
function disk(g,x,y,r,c){
  g.beginPath();g.arc(x,y,r,0,tau);g.fillStyle=c;g.fill()
}
function ring(x,y,r,c,w=1){
  ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke()
}
function sprite(color){
  const cn=document.createElement('canvas');cn.width=cn.height=72
  const g=cn.getContext('2d');g.scale(2,2)
  const grad=g.createRadialGradient(18,18,3,18,18,17)
  grad.addColorStop(0,color+'aa');grad.addColorStop(.46,color+'38');grad.addColorStop(1,color+'00')
  disk(g,18,18,17,grad);disk(g,18,18,6,color);disk(g,18,18,3.45,'#fffdf4')
  return cn
}
const beads=['#ff576c','#47dfec','#ce9e68'].map(sprite)
const dust=Array.from({length:152},(_,i)=>[Math.random()*1280,Math.random()*720,Math.random()*1.55+.35,i])
function wind(t){
  air.clearRect(0,0,1280,720)
  for(const [x,y,r,i] of dust){
    air.globalAlpha=.43+.35*Math.sin(t*1.4+i)
    const u=(x+Math.sin(t*.48+i)*21+t*3)%1280,v=((y-t*r*6)%720+720)%720
    disk(air,u,v,r,'#ffd787')
    if(i%6===0)disk(air,u,v,r*3,'#ffe09a44')
  }
  air.globalAlpha=1
}
function polygon(color,...pts){
  ctx.beginPath();ctx.moveTo(pts[0],pts[1])
  for(let j=2;j<pts.length;j+=2)ctx.lineTo(pts[j],pts[j+1])
  ctx.closePath();ctx.fillStyle=color;ctx.fill()
}
function crane(t){
  ctx.save();ctx.translate(s.x,s.y)
  if(s.safe>0){
    ring(0,0,28,'#ffe296',1.6);ring(0,0,32,'#ffd08962')
    if(!reduced)ctx.globalAlpha=.55+.4*Math.sin(t*23)
  }
  const wing=31+(reduced?0:2.4*Math.sin(t*7))
  polygon('#c03f43',-3,6,0,28,3,11,8,26,4,3)
  polygon('#fff5d7',-wing,-15,-6,-3,2,-29,9,-22,4,-23,5,-3,wing,-15,8,9,0,19,-8,9)
  polygon('#eba38b',-wing,-15,0,3,-8,9);polygon('#eba38b',wing,-15,0,3,8,9)
  polygon('#d7574c',-wing,-15,-12,0,-9,4);polygon('#d7574c',wing,-15,12,0,9,4)
  polygon('#b66b64',0,1,8,9,0,19);polygon('#db8b75',2,-29,4,-23,0,-8)
  ctx.globalAlpha=1
  if(s.slow){
    ctx.setLineDash([4,3]);ring(0,0,24,s.safe?'#eec68b':'#94fffa',1.6);ctx.setLineDash([])
  }
  disk(ctx,0,0,6.5,'#451b42');disk(ctx,0,0,5.6,'#fff');disk(ctx,0,0,4,'#ff153f')
  ctx.restore()
}
function backdrop(t){
  const palettes=[['#131732','#412039'],['#0e1536','#103653'],['#241637','#492039']]
  const bg=ctx.createLinearGradient(0,0,0,640)
  bg.addColorStop(0,palettes[s.stage][0]);bg.addColorStop(1,palettes[s.stage][1])
  ctx.fillStyle=bg;ctx.fillRect(0,0,480,640)
  ctx.save()
  if(night.naturalWidth){
    ctx.globalAlpha=.19
    ctx.drawImage(night,s.stage===2?0:605,0,708,941,0,0,480,640)
  }
  ctx.globalAlpha=.35
  for(const [x,y,r] of dust)disk(ctx,x%480,(y+t*r*13)%640,r*.58,'#fff1c0')
  ctx.globalAlpha=1
  const h=s.stage===1?48:88
  for(let i=0;i<10;i++)ring(240,h,35+i*56,'#d3b3ff14')
  ctx.translate(240,h);ctx.rotate(t*.225)
  for(let i=0;i<8;i++){
    ctx.rotate(Math.PI/4)
    ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(-13,-17,0,-32);ctx.quadraticCurveTo(13,-17,0,0)
    ctx.fillStyle=['#db636771','#6fddea66','#f6c38077'][s.stage];ctx.fill()
    ctx.strokeStyle='#ffdc9855';ctx.stroke()
  }
  disk(ctx,0,0,6,'#ffdca379')
  ctx.restore()
}
function render(){
  const t=s.tick/120
  ctx.setTransform(2,0,0,2,0,0)
  backdrop(reduced?0:t)
  if(flash){ctx.fillStyle='rgba(230,43,76,'+flash+')';ctx.fillRect(0,0,480,640)}
  if(shock&&!reduced){
    ctx.globalAlpha=1-shock.age/.6
    ring(shock.x,shock.y,15+shock.age*1260,'#ffe4ac',4)
    ring(shock.x,shock.y,5+shock.age*1190,'#fff5dd',1)
  }
  for(const p of particles){ctx.globalAlpha=p.life*1.8;disk(ctx,p.x,p.y,1.5,p.color)}
  ctx.globalAlpha=1
  crane(t)
  // 弹芯盖在翅面上，擦过以后仍可见；中心红点始终位于最上层。
  for(const b of s.pellets)ctx.drawImage(beads[b.used?2:b.color],b.x-18,b.y-18,36,36)
  disk(ctx,s.x,s.y,5.6,'#fff');disk(ctx,s.x,s.y,4,'#ff153f')
  if(popup){
    ctx.globalAlpha=Math.min(1,(.64-popup.age)*4)
    ctx.font='bold 14px "Microsoft YaHei", sans-serif'
    ctx.textAlign='center';ctx.strokeStyle='#121129';ctx.lineWidth=3;ctx.fillStyle=popup.color
    const x=Math.max(46,Math.min(434,popup.x+(popup.x>360?-65:65))),y=popup.y<60?popup.y+44:popup.y-31-popup.age*26
    ctx.strokeText(popup.text,x,y);ctx.fillText(popup.text,x,y);ctx.globalAlpha=1
  }
}
let airTime=-100
function loop(now){
  if(state==='flying'){
    delta+=Math.max(0,Math.min((now-last)/1000,.2))
    while(delta>=1/120 && s.status==='flying'){advance();delta-=1/120}
    render();hud()
    if(s.status!=='flying')finish()
  }
  last=now
  if((!reduced&&now-airTime>45&&state!=='paused')||airTime<0){wind(now/1000);airTime=now}
  requestAnimationFrame(loop)
}
home();requestAnimationFrame(loop)
})()

