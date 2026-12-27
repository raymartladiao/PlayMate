// Phone <-> TV links over WebRTC (PeerJS). The TV is the hub.
const PREFIX='playroom-v1-';
function open(code,setup,isHost){return new Promise((res,rej)=>{
 const handlers={},conns=new Map();let meta=null,link=null,taken=false,up=false,closed=false,done=false;
 const peer=isHost?new Peer(PREFIX+code):new Peer();
 const emit=(e,p)=>handlers[e]?.({payload:p});
 const ch={
  on(type,{event},cb){if(type=='broadcast')handlers[event]=cb;return ch},
  put(m){meta=m;if(!isHost&&link?.open)link.send({meta});ch.onsync?.()},
  presenceState(){const s={};
   if(isHost){if(meta)s[meta.id]=[meta];if(taken)s.other=[{role:'host',id:'other'}];conns.forEach((v,id)=>s[id]=[v.meta])}
   else if(up)s.host=[{role:'host',id:'host'}];
   return s},
  send({event,payload}){const d={event,payload};(isHost?[...conns.values()].map(v=>v.c):[link]).forEach(c=>c?.open&&c.send(d))},
  close(){closed=true;clearInterval(timer);peer.destroy()}};
 setup(ch);
 const finish=()=>{if(!done){done=true;clearTimeout(limit);res(ch)}};
 const limit=setTimeout(()=>{ch.close();rej(Error('Could not reach the room. Try putting both devices on the same Wi-Fi.'))},12000);
 const drop=(id,c)=>{if(conns.get(id)?.c===c){conns.delete(id);ch.onsync?.()}};
 function dial(){link=peer.connect(PREFIX+code);
  link.on('open',()=>{up=true;if(meta)link.send({meta});finish()});
  link.on('data',d=>emit(d.event,d.payload));}
 // Phones ping and redial; the TV drops phones that go silent
 const timer=setInterval(()=>{if(closed)return;
  if(peer.disconnected&&!peer.destroyed)peer.reconnect();
  if(isHost)conns.forEach((v,id)=>{if(Date.now()-v.seen>8000)drop(id,v.c)});
  else if(link?.open){if(meta)link.send({meta})}
  else if(done&&!peer.disconnected){link?.close();dial()}},2000);
 peer.on('open',()=>{if(isHost)finish();else if(!link)dial()});
 peer.on('connection',c=>{let id;
  c.on('data',d=>{if(d.meta){id=d.meta.id;const old=conns.get(id),changed=!old||old.c!==c||JSON.stringify(old.meta)!=JSON.stringify(d.meta);
     conns.set(id,{c,meta:d.meta,seen:Date.now()});if(changed)ch.onsync?.()}
    else{const v=conns.get(id);if(v)v.seen=Date.now();emit(d.event,d.payload)}});
  c.on('close',()=>drop(id,c))});
 peer.on('error',e=>{
  if(e.type=='unavailable-id'){taken=true;finish()}
  else if(e.type=='peer-unavailable')finish();
  else if(!done){clearTimeout(limit);ch.close();rej(Error('Connection failed: '+e.type))}});
 addEventListener('pagehide',()=>ch.close());
})}
const sb={removeChannel:ch=>new Promise(r=>setTimeout(()=>{ch.close();r()},300))};
