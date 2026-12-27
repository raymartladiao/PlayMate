const W=960,H=540;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rnd=n=>Math.random()*n;
function box(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function label(c,t,x,y,col='#F2F7FF',s=16){c.fillStyle=col;c.font=`700 ${s}px Chakra Petch,sans-serif`;c.textAlign='center';c.fillText(t,x,y)}
const leader=ps=>[...ps].sort((a,b)=>b.score-a.score)[0].name;

// Space Shooter and Battle Arena share movement and bullets
function shooter(arena){return{
 name:arena?'Mini Battle Arena':'Space Shooter',min:arena?2:1,max:8,
 help:arena?'Stick moves, A fires where you face. 3 hits and you are out.':'Stick moves, A fires upward. Most asteroids in 60 seconds wins.',
 init(ps){this.t=0;this.shots=[];this.rocks=[];ps.forEach((p,i)=>Object.assign(p,{x:100+i*110,y:arena?80+i%2*380:480,dx:arena?1:0,dy:arena?0:-1,hp:3,cool:0,stun:0}))},
 step(ps,c){this.t++;
  for(const p of ps){if(p.hp<=0)continue;const{x,y,k}=p.input;
   if(p.stun>0)p.stun--;else{p.x=clamp(p.x+x*5,15,W-15);p.y=clamp(p.y+y*5,15,H-15)}
   if(arena&&(x||y)){const m=Math.hypot(x,y);p.dx=x/m;p.dy=y/m}
   if(k.A&&p.cool<=0){this.shots.push({x:p.x,y:p.y,dx:p.dx*11,dy:p.dy*11,p});p.cool=18;beep(600)}p.cool--;
   box(c,p.x-13,p.y-13,26,26,p.color);box(c,p.x+p.dx*18-3,p.y+p.dy*18-3,6,6,'#fff');
   label(c,p.name+(arena?' '+'♥'.repeat(p.hp):' '+p.score),p.x,p.y-20)}
  if(!arena&&this.t%25==0)this.rocks.push({x:rnd(W),y:-20,v:2+rnd(3)});
  for(const r of this.rocks){r.y+=r.v;box(c,r.x-16,r.y-16,32,32,'#8994A8');
   for(const p of ps)if(Math.hypot(p.x-r.x,p.y-r.y)<28){p.stun=60;r.dead=1}}
  for(const s of this.shots){s.x+=s.dx;s.y+=s.dy;box(c,s.x-4,s.y-4,8,8,s.p.color);
   for(const r of this.rocks)if(!r.dead&&Math.hypot(s.x-r.x,s.y-r.y)<22){r.dead=s.dead=1;s.p.score++;beep(200)}
   if(arena)for(const p of ps)if(p!=s.p&&p.hp>0&&!s.dead&&Math.hypot(s.x-p.x,s.y-p.y)<17){p.hp--;s.dead=1;beep(120)}}
  this.shots=this.shots.filter(s=>!s.dead&&s.x>0&&s.x<W&&s.y>0&&s.y<H);
  this.rocks=this.rocks.filter(r=>!r.dead&&r.y<H+20);
  if(arena){const a=ps.filter(p=>p.hp>0);if(a.length<2)return a[0]?.name||'Nobody'}
  else{label(c,Math.ceil(60-this.t/60)+'s',W/2,30,'#D4AF37',26);if(this.t>=3600)return leader(ps)}
 }}}

const GAMES=[
{name:'Pixel Party',min:2,max:8,help:'Stick moves, A jumps. First to 10 gold pixels wins.',
 init(ps){this.plat=[[0,520,960],[120,410,220],[620,410,220],[370,300,220],[80,190,220],[660,190,220]];this.coin={x:480,y:270};ps.forEach((p,i)=>Object.assign(p,{x:60+i*115,y:480,vy:0,on:false}))},
 step(ps,c){this.plat.forEach(([x,y,w])=>box(c,x,y,w,14,'#1d4f7a'));box(c,this.coin.x-10,this.coin.y-10,20,20,'#D4AF37');
  for(const p of ps){if(p.input.k.A&&p.on){p.vy=-13;beep(400)}
   const old=p.y;p.vy+=.55;p.y+=p.vy;p.x=clamp(p.x+p.input.x*5,12,W-12);p.on=false;
   for(const[x,y,w]of this.plat)if(p.vy>0&&old+12<=y&&p.y+12>=y&&p.x>x-10&&p.x<x+w+10){p.y=y-12;p.vy=0;p.on=true}
   if(Math.hypot(p.x-this.coin.x,p.y-this.coin.y)<24){p.score++;beep(900);const[x,y,w]=this.plat[rnd(6)|0];this.coin={x:x+20+rnd(w-40),y:y-30}}
   box(c,p.x-12,p.y-12,24,24,p.color);label(c,p.name+' '+p.score,p.x,p.y-18);if(p.score>=10)return p.name}
 }},
{name:'Snake Battle',min:2,max:8,help:'Stick or arrows steer. Last snake alive wins.',
 init(ps){this.t=0;this.food=[24,13];ps.forEach((p,i)=>{const left=i%2==0,x=left?5:42,y=4+Math.floor(i/2)*6;p.dir=[left?1:-1,0];p.body=[[x,y]];p.grow=3;p.alive=true})},
 step(ps,c){for(const p of ps){const{x,y}=p.input;let d=Math.abs(x)>Math.abs(y)?[Math.sign(x),0]:[0,Math.sign(y)];
    if((d[0]||d[1])&&!(p.body[1]&&p.body[0][0]+d[0]==p.body[1][0]&&p.body[0][1]+d[1]==p.body[1][1]))p.dir=d}
  if(++this.t%8==0){for(const p of ps.filter(p=>p.alive)){const h=[p.body[0][0]+p.dir[0],p.body[0][1]+p.dir[1]];
     if(h[0]<0||h[0]>47||h[1]<0||h[1]>26||ps.some(q=>q.alive&&q.body.some(s=>s[0]==h[0]&&s[1]==h[1]))){p.alive=false;beep(100);continue}
     p.body.unshift(h);if(h[0]==this.food[0]&&h[1]==this.food[1]){p.grow+=3;p.score++;this.food=[rnd(48)|0,rnd(27)|0];beep(800)}
     if(p.grow>0)p.grow--;else p.body.pop()}}
  box(c,this.food[0]*20+3,this.food[1]*20+3,14,14,'#FF0000');
  for(const p of ps)if(p.alive){p.body.forEach(([x,y])=>box(c,x*20+1,y*20+1,18,18,p.color));label(c,p.name,p.body[0][0]*20+10,p.body[0][1]*20-4)}
  const a=ps.filter(p=>p.alive);if(a.length<2)return a[0]?.name||leader(ps)}},
{name:'Racing Rush',min:2,max:8,help:'Hold A to accelerate, stick up and down to steer. Dodge the red oil.',
 init(ps){this.oil=Array.from({length:45},()=>({d:400+rnd(5500),y:30+rnd(480)}));ps.forEach((p,i)=>Object.assign(p,{d:0,v:0,y:50+i*62}))},
 step(ps,c){const lead=Math.max(...ps.map(p=>p.d)),cam=lead-700;
  for(let x=-(cam%80);x<W;x+=80)box(c,x,H/2,40,4,'#ffffff33');
  box(c,6000-cam,0,12,H,'#D4AF37');this.oil.forEach(o=>box(c,o.d-cam-14,o.y-10,28,20,'#FF000099'));
  for(const p of ps){p.v=clamp(p.v+(p.input.k.A?.15:-.12),0,9);p.y=clamp(p.y+p.input.y*4,20,H-20);
   if(this.oil.some(o=>Math.abs(o.d-p.d)<20&&Math.abs(o.y-p.y)<18))p.v=Math.min(p.v,2);p.d+=p.v;
   const x=Math.max(p.d-cam,20);box(c,x-20,p.y-11,40,22,p.color);label(c,p.name,x,p.y-15);if(p.d>=6000)return p.name}}},
shooter(false),shooter(true),
{name:'Pong Masters',min:2,max:8,help:'Two teams, left and right. Stick up and down. First to 7.',
 init(ps){this.s=[0,0];this.b={x:480,y:270,vx:6,vy:3};ps.forEach((p,i)=>Object.assign(p,{side:i%2,x:i%2?920-(i>>1)*60:40+(i>>1)*60,y:270}))},
 step(ps,c){const b=this.b;b.x+=b.vx;b.y+=b.vy;if(b.y<8||b.y>H-8){b.vy*=-1;b.y=clamp(b.y,8,H-8)}
  for(const p of ps){p.y=clamp(p.y+p.input.y*8,45,H-45);box(c,p.x-6,p.y-45,12,90,p.color);label(c,p.name,p.x,p.y-52);
   if(Math.abs(b.x-p.x)<14&&Math.abs(b.y-p.y)<52&&(p.side?b.vx>0:b.vx<0)){b.vx*=-1.05;b.vx=clamp(b.vx,-13,13);b.vy=(b.y-p.y)/7;beep(500)}}
  if(b.x<0||b.x>W){const w=b.x<0?1:0;this.s[w]++;beep(150);Object.assign(b,{x:480,y:270,vx:w?-6:6,vy:rnd(6)-3});
   if(this.s[w]>=7)return ps.filter(p=>p.side==w).map(p=>p.name).join(' & ')}
  box(c,b.x-8,b.y-8,16,16,'#00E5FF');label(c,this.s.join('  :  '),W/2,45,'#D4AF37',34)}}
];
