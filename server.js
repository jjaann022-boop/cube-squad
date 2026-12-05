// سيرفر بدون أي مكتبات خارجية: صفحات + WebSocket + غرف
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const {Game,LEVELS}=require('./game');
const PORT=process.env.PORT||3000,rooms=new Map();
const page=()=>fs.readFileSync(path.join(__dirname,'public','index.html'));

const server=http.createServer((req,res)=>{
 if(req.url.split('?')[0]!=='/'){res.writeHead(404);return res.end()}
 res.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-cache'});res.end(page());
});

function frame(op,data){
 const len=data.length;
 const head=len<126?Buffer.from([0x80|op,len]):Buffer.from([0x80|op,126,len>>8,len&255]);
 return Buffer.concat([head,data]);
}
const send=(c,msg)=>{if(!c.socket.destroyed&&c.socket.writableLength<65536)c.socket.write(frame(1,Buffer.from(JSON.stringify(msg))))};
const lobby=r=>r.clients.forEach((c,i)=>c&&send(c,{type:'lobby',code:r.code,you:i,players:r.clients.map(Boolean),levels:LEVELS}));

function leave(c){
 const r=c.room;if(!r)return;c.room=null;
 const i=r.clients.indexOf(c);if(i<0)return;
 r.clients[i]=null;
 if(r.game)r.game.leave(i);
 if(!r.clients.some(Boolean))rooms.delete(r.code);
 else if(!r.game)lobby(r);
}
function join(c,r){
 let i=r.clients.indexOf(null);if(i<0)i=r.clients.length;
 if(i>=4)return send(c,{type:'error',text:'الغرفة مليانة'});
 r.clients[i]=c;c.room=r;lobby(r);
}
function onMessage(c,m){
 const r=c.room;
 if(m.type==='create'&&!r){
  if(rooms.size>=500)return send(c,{type:'error',text:'السيرفر مليان، جربوا بعد شوي'});
  let code;do code=String(crypto.randomInt(1000,10000));while(rooms.has(code));
  const room={code,clients:[],game:null};rooms.set(code,room);join(c,room);
 }else if(m.type==='join'&&!r){
  const room=rooms.get(String(m.code));
  if(!room)return send(c,{type:'error',text:'ما في غرفة بهالرمز'});
  if(room.game)return send(c,{type:'error',text:'اللعبة بلشت بهالغرفة'});
  join(c,room);
 }else if(!r)return;
 else if(m.type==='start'&&!r.game){
  const here=r.clients.filter(Boolean);
  if(here.length<2)return send(c,{type:'error',text:'لازم لاعبين على الأقل'});
  r.clients=here;lobby(r);r.game=new Game(here.length);
 }else if(r.game){
  const i=r.clients.indexOf(c);
  if(m.type==='input')r.game.input[i]={l:m.l?1:0,r:m.r?1:0,j:m.j?1:0};
  if(m.type==='restart')r.game.load(r.game.n);
  if(m.type==='next'&&r.game.won)r.game.load((r.game.n+1)%LEVELS.length);
 }
}

server.on('upgrade',(req,socket)=>{
 const key=req.headers['sec-websocket-key'];
 if(!key)return socket.destroy();
 const accept=crypto.createHash('sha1').update(key+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
 socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+accept+'\r\n\r\n');
 socket.setNoDelay(true);socket.setTimeout(30000,()=>socket.destroy());
 const c={socket,room:null};let buf=Buffer.alloc(0);
 socket.on('data',d=>{
  buf=Buffer.concat([buf,d]);
  while(buf.length>=6){
   const op=buf[0]&15;let len=buf[1]&127,off=2;
   if(len===127||!(buf[1]&128))return socket.destroy();
   if(len===126){len=buf.readUInt16BE(2);off=4}
   if(len>2048)return socket.destroy();
   if(buf.length<off+4+len)return;
   const mask=buf.subarray(off,off+4),data=Buffer.from(buf.subarray(off+4,off+4+len));
   for(let i=0;i<len;i++)data[i]^=mask[i%4];
   buf=buf.subarray(off+4+len);
   if(op===8)return socket.end();
   if(op===9)socket.write(frame(10,data));
   if(op===1){try{const m=JSON.parse(data);if(m&&typeof m==='object')onMessage(c,m)}catch{}}
  }
 });
 socket.on('error',()=>{});
 socket.on('close',()=>leave(c));
});

let tick=0;
setInterval(()=>{
 tick++;
 for(const r of rooms.values()){
  if(!r.game)continue;
  r.game.step(1/120);r.game.step(1/120);r.game.step(1/120);r.game.step(1/120);
  const s={type:'state',...r.game.snapshot()};
  r.clients.forEach(c=>c&&send(c,s));
 }
},1000/30);
server.listen(PORT,()=>console.log('http://localhost:'+PORT));
