const $=s=>document.querySelector(s),app=$('#app');
const COLORS=['#00E5FF','#D4AF37','#FF0000','#7CFF6B','#C77DFF','#FF9F1C','#FF6FB5','#F2F7FF'];
const me=sessionStorage.pid||(sessionStorage.pid=Math.random().toString(36).slice(2,10));
let audio;
function beep(f){if(!audio)return;const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=f;g.gain.value=.05;o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+.08)}
addEventListener('pointerdown',()=>audio||(audio=new AudioContext()),{once:true});

const members=ch=>Object.values(ch.presenceState()).map(a=>a[a.length-1]);
const send=(ch,event,payload)=>ch.send({type:'broadcast',event,payload});
const el=(tag,text,parent,cls)=>{const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;parent.append(e);return e};

function home(){
 app.innerHTML='<h1>PLAYROOM</h1><p class="muted">One big screen. Every phone is a controller.</p><div class="row panel"><button id="h">Create room on this screen</button><button id="j">Join room with this phone</button></div>';
 $('#h').onclick=()=>host().catch(e=>alert(e.message));$('#j').onclick=()=>join('');
}

async function host(){
 let code=sessionStorage.room,ch,players=new Map(),game=GAMES[0],state='lobby',winner='',last=Date.now();
 const setup=c=>{
  c.on('broadcast',{event:'input'},({payload:m})=>{const p=players.get(m.id);if(!p)return;last=Date.now();
   if(m.k.start&&!p.input.k.start&&(state=='play'||state=='pause'))pause();p.input=m})
   .on('broadcast',{event:'bye'},({payload:m})=>{players.delete(m.id);lobby();publish()})};
 for(let i=0;;i++){code=code||String(Math.floor(1000+Math.random()*9000));ch=await open(code,setup,true);
  if(!members(ch).some(m=>m.role=='host'&&m.id!=me))break;
  await sb.removeChannel(ch);code='';if(i>9)throw Error('No free room code, try again.')}
 sessionStorage.room=code;await ch.put({role:'host',id:me});
 const link=location.origin+location.pathname+'?room='+code;
 const publish=()=>send(ch,'state',{state,winner,game:game.name,ids:Object.fromEntries([...players].map(([id,p])=>[id,p.color]))});
 ch.onsync=()=>{const on=members(ch).filter(m=>m.role=='player');
  for(const p of players.values())p.online=false;
  for(const m of on){let p=players.get(m.id);
   if(!p){if(players.size>=8)continue;const color=COLORS.find(c=>![...players.values()].some(q=>q.color==c));p={id:m.id,color,wins:0,score:0,input:{x:0,y:0,k:{}}};players.set(m.id,p)}
   Object.assign(p,{name:m.name,ready:m.ready,online:true})}
  for(const p of players.values())if(!p.online)p.input={x:0,y:0,k:{}};
  if(state=='lobby'){for(const[id,p]of players)if(!p.online)players.delete(id);lobby()}
  publish()};
 function lobby(){if(state!='lobby')return;
  app.innerHTML=`<div class="row panel"><div id="qr"></div><div><p>Room code</p><div class="code">${code}</div><button id="cc">Copy code</button><button id="cl">Copy invite link</button><button id="fs">Full screen</button><button id="x">Close room</button></div></div><div class="row" id="games"></div><p id="help" class="muted"></p><div class="row panel" id="list"></div><button id="go">Start game</button>`;
  new QRCode($('#qr'),{text:link,width:200,height:200});
  $('#cc').onclick=()=>navigator.clipboard.writeText(code);$('#cl').onclick=()=>navigator.clipboard.writeText(link);
  $('#fs').onclick=()=>document.documentElement.requestFullscreen();$('#x').onclick=close;
  GAMES.forEach(g=>{const b=el('button',g.name,$('#games'),g==game?'on':'');b.onclick=()=>{game=g;lobby();publish()}});
  $('#help').textContent=`${game.help} ${game.min} to ${game.max} players.`;
  el('b',`Host: this screen. Players ${players.size}/8`,$('#list'));
  for(const p of players.values())el('span',`● ${p.name}: ${p.ready?'ready':'not ready'}, ${p.wins} wins`,$('#list')).style.color=p.color;
  const n=players.size;$('#go').disabled=n<game.min||![...players.values()].every(p=>p.ready);$('#go').onclick=start}
 function start(){
  const ps=[...players.values()].filter(p=>p.online);if(ps.length<game.min)return toLobby();
  ps.forEach(p=>p.score=0);game.init(ps);state='count';winner='';
  app.innerHTML=`<canvas width="${W}" height="${H}"></canvas><div class="row"><button id="p">Pause</button><button id="r">Restart</button><button id="e">End game</button><button id="f">Full screen</button></div>`;
  $('#p').onclick=pause;$('#r').onclick=start;$('#e').onclick=toLobby;$('#f').onclick=()=>document.documentElement.requestFullscreen();
  const c=$('canvas').getContext('2d');let t0=performance.now(),prev=t0,acc=0;const run=Symbol();host.run=run;publish();
  (function frame(now){if(host.run!==run)return;acc+=Math.min(now-prev,100);prev=now;
   while(acc>=1000/60){acc-=1000/60;
    if(state=='count'){const n=3-Math.floor((now-t0)/1000);box(c,0,0,W,H,'#050814');label(c,n>0?n:'GO',W/2,H/2,'#00E5FF',120);if(n<=0)state='play',publish()}
    else if(state=='play'){box(c,0,0,W,H,'#050814');const w=game.step(ps,c);if(w)return over(w,ps)}}
   requestAnimationFrame(frame)})(t0)}
 function pause(){if(state!='play'&&state!='pause')return;state=state=='play'?'pause':'play';if(state=='pause')label($('canvas').getContext('2d'),'Paused',W/2,H/2,'#D4AF37',70);publish()}
 function over(w,ps){state='over';winner=w;ps.filter(p=>w.split(' & ').includes(p.name)).forEach(p=>p.wins++);beep(1200);publish();
  app.innerHTML='<div class="panel"><h1 id="w"></h1><div id="board"></div><button id="r">Rematch</button><button id="l">Back to lobby</button></div>';
  $('#w').textContent=w+' wins!';[...ps].sort((a,b)=>b.wins-a.wins).forEach(p=>el('p',`${p.name}: ${p.score} points, ${p.wins} wins`,$('#board')));
  $('#r').onclick=start;$('#l').onclick=toLobby}
 function toLobby(){host.run=null;state='lobby';ch.onsync();}
 async function close(){await send(ch,'closed',{});await sb.removeChannel(ch);delete sessionStorage.room;location.reload()}
 setInterval(()=>{publish();if(Date.now()-last>18e5)close()},3000);
 lobby();
}

function join(code){
 app.innerHTML='<div class="panel"><h1>Join</h1><input id="c" inputmode="numeric" maxlength="4" placeholder="Room code"><input id="n" maxlength="12" placeholder="Nickname"><br><button id="g">Join game</button><button id="s">Scan QR code</button><p id="m"></p><div id="scan"></div></div>';
 $('#c').value=code;$('#n').value=localStorage.nick||'';
 let scanner;
 $('#s').onclick=()=>{scanner=new Html5Qrcode('scan');scanner.start({facingMode:'environment'},{fps:10},t=>{const c=new URL(t).searchParams.get('room');if(c){$('#c').value=c;scanner.stop()}}).catch(()=>$('#m').textContent='Camera unavailable. Type the code.')};
 $('#g').onclick=async()=>{const c=$('#c').value,name=$('#n').value.trim();
  if(!/^\d{4}$/.test(c)||!name)return $('#m').textContent='Enter a 4-digit code and a nickname.';
  if(scanner?.isScanning)await scanner.stop();
  $('#g').disabled=true;
  try{await controller(c,name)}catch(e){$('#m').textContent=e.message;$('#g').disabled=false}};
}

async function controller(code,name){
 let ready=false,seen=false;
 const ch=await open(code,c=>c.on('broadcast',{event:'state'},({payload:s})=>{
   const color=s.ids[me];if(!$('#st'))return;
   if(color)seen=true;
   $('#st').textContent=color?`Connected as ${name}. ${s.game}: ${s.state=='over'?s.winner+' wins':s.state}`:'Waiting for a free spot…';$('#st').style.color=color||'';
   $('#rd').hidden=s.state!='lobby'}).on('broadcast',{event:'closed'},leave));
 if(!members(ch).some(m=>m.role=='host')){await sb.removeChannel(ch);throw Error('That room does not exist or has closed.')}
 localStorage.nick=name;sessionStorage.join=code;
 const meta=()=>ch.put({role:'player',id:me,name,ready});
 const btn=(k,t=k)=>`<button data-k="${k}">${t}</button>`;
 app.innerHTML=`<div class="pad"><header><div id="st">Joining…</div><button id="rd">Ready up</button>${btn('start','Start / pause')}<button id="lv">Leave room</button></header><section><div id="stick"><div id="knob"></div></div><div class="cross">${btn('u','▲')}${btn('l','◀')}${btn('r','▶')}${btn('d','▼')}</div></section><section><div class="cross abxy">${btn('Y')}${btn('X')}${btn('B')}${btn('A')}</div></section></div>`;
 const k={};let sx=0,sy=0,timer,sent=0;
 function push(){clearTimeout(timer);const wait=50-(Date.now()-sent);if(wait>0)return timer=setTimeout(push,wait);sent=Date.now();
  send(ch,'input',{id:me,k,x:clamp(sx+(k.r?1:0)-(k.l?1:0),-1,1),y:clamp(sy+(k.d?1:0)-(k.u?1:0),-1,1)})}
 document.querySelectorAll('[data-k]').forEach(b=>{const set=v=>e=>{e.preventDefault();k[b.dataset.k]=v;if(v)navigator.vibrate?.(20);push()};
  b.onpointerdown=set(1);b.onpointerup=b.onpointercancel=b.onpointerleave=set(0)});
 const stick=$('#stick'),move=e=>{if(!stick.hasPointerCapture(e.pointerId))return;const r=stick.getBoundingClientRect();
  let x=(e.clientX-r.x-r.width/2)/50,y=(e.clientY-r.y-r.height/2)/50,m=Math.max(1,Math.hypot(x,y));sx=x/m;sy=y/m;$('#knob').style.transform=`translate(${sx*40}px,${sy*40}px)`;push()};
 stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);move(e)};stick.onpointermove=move;
 stick.onpointerup=stick.onpointercancel=()=>{sx=sy=0;$('#knob').style.transform='';push()};
 // Resend so a lost release does not leave a button stuck
 setInterval(()=>{if(seen&&(sx||sy||Object.values(k).some(Boolean)))push()},250);
 $('#rd').onclick=()=>{ready=!ready;$('#rd').className=ready?'on':'';$('#rd').textContent=ready?'Ready':'Ready up';meta()};
 $('#lv').onclick=async()=>{await send(ch,'bye',{id:me});leave()};
 await meta();
}
function leave(){delete sessionStorage.join;location.href=location.pathname}

const room=new URLSearchParams(location.search).get('room');
if(room){if(sessionStorage.join==room&&localStorage.nick){join(room);$('#g').click()}else join(room)}
else if(sessionStorage.room)host();else home();
