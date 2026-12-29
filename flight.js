// 画面坐标固定为 480 × 640。每秒模拟 120 次，时间轴只用整数步。
const Flight = (() => {
  const HZ=120, END=90*HZ, W=480, H=640
  const routes=[
    ['第一程','人间之里','灯市细雨'],
    ['第二程','雾之湖','湖心涟漪'],
    ['第三程','博丽神社','鸟居晚照']
  ]
  function create(){
    return {tick:0,stage:0,x:240,y:500,life:3,wing:1,ink:0,safe:0,
            pellets:[],status:'flying',grazes:0,slow:false}
  }
  function contact(d2,used,safe){
    if(safe) return 'skip'
    if(d2 <= 10**2) return 'hit'
    if(!used && d2 <= 24**2) return 'ink'
    return 'skip'
  }
  function emit(s,local){
    const add=(x,y,vx,vy,color)=>s.pellets.push({x,y,vx,vy,color,used:false})
    // 第一程：两扇珠帘。最近两颗弹芯间隔 132，扣掉直径后剩 120。
    if(s.stage===0 && local%240===0){
      const n=local/240, mid=240+Math.round(106*Math.sin(n*.68))
      for(let side of [-1,1])for(let j=0;j<12;j++){
        const x=mid+side*(66+j*34)
        if(x>=0 && x<=W) add(x,-8,0,130+n*3,n%2)
      }
    }
    // 第二程：以花心为圆心，逐圈偏转留白。每隔两圈加一道稀疏短波。
    if(s.stage===1 && local%180===0){
      const n=local/180, axis=.29*Math.sin(n*.67)
      for(let side of [-1,1]) for(let j=0;j<28;j++){
        const a=axis+side*(.152+j*.108)
        add(240,48,149*Math.sin(a),149*Math.cos(a),n%2)
      }
      if(n%2===1) for(let x=8;x<=472;x+=34){
        if(Math.abs(x-240)>156) add(x,-42+30*Math.cos(.029*x+n),0,136,1-n%2)
      }
    }
    // 第三程：左右向内收拢的斜列，最近两弹间留 80 像素净宽。
    if(s.stage===2 && local<25*HZ && local%132===0){
      const n=local/132, mid=240+Math.round(101*Math.sin(n*.76))
      for(let side of [-1,1])for(let j=0;j<13;j++){
        const x=mid+side*(46+29*j)
        if(x>=-4 && x<=484) add(x,-8-10*j,0,183,side>0?1:0)
      }
    }
  }
  function step(s,keys={},notify=()=>{}){
    if(s.status!=='flying') return
    const dx=Number(!!keys.right)-Number(!!keys.left),dy=Number(!!keys.down)-Number(!!keys.up)
    s.slow=!!keys.slow
    const v=(s.slow?104:270)/HZ/(dx&&dy?Math.SQRT2:1)
    s.x=Math.min(W-9,Math.max(9,s.x+dx*v))
    s.y=Math.min(H-9,Math.max(9,s.y+dy*v))
    emit(s,s.tick%(30*HZ))
    if(keys.burst && s.wing){
      s.wing=0
      notify('burst',s.pellets)
      s.pellets=[]
    }
    let hit=false,near=[]
    const alive=[]
    for(const b of s.pellets){
      b.x+=b.vx/HZ; b.y+=b.vy/HZ
      if(b.x < -12 || b.x>492 || b.y>652 || (b.y < -12 && b.vy<=0))continue
      const action=contact((b.x-s.x)**2+(b.y-s.y)**2,b.used,s.safe>0)
      if(action==='hit')hit=true
      else {
        alive.push(b)
        if(action==='ink')near.push(b)
      }
    }
    s.pellets=alive
    if(s.safe>0)s.safe--
    if(hit){
      s.life--;s.safe=180
      notify('hit')
    }else if(near.length){
      near.forEach(b=>b.used=true)
      s.grazes+=near.length
      const old=s.ink
      s.ink=Math.min(18,s.ink+near.length)
      notify('graze',near)
      if(Math.floor(s.ink/6)>Math.floor(old/6))notify('reveal',Math.floor(s.ink/6))
    }
    s.tick++
    if(!s.life || s.tick===END){
      s.status=!s.life?'lost':s.ink===18?'perfect':'delivered'
      notify('done')
    }else if(s.tick%(30*HZ)===0){
      s.stage++; s.pellets=[]
      notify('stage')
    }
  }
  return {HZ,END,W,H,routes,create,step,contact}
})()
if(typeof module!=='undefined')module.exports=Flight

