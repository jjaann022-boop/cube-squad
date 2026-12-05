// فيزياء اللعبة والمراحل. السيرفر هو اللي بيشغّلها.
const W=640,H=360,S=28,G=1500,JV=480,SP=170;
const R=(x,y,w,h,ch=0)=>({x,y,w,h,ch});
const floor=R(0,320,640,60);
const LEVELS=[
{name:'المفتاح',hint:'خذوا المفتاح، وبعدها ادخلوا كلكم من الباب.',solid:[floor,R(240,276,70,44),R(340,232,80,14)],key:[380,205],door:[580,272]},
{name:'السلّم البشري',hint:'اطلعوا فوق بعض. الزر بيطلّع درجة.',solid:[floor,R(380,224,260,96)],buttons:[[440,224]],toggles:[R(340,272,40,48)],key:[520,195],door:[590,176]},
{name:'البوابة',hint:'واحد يكبس الزر والباقي يمرق، وبعدين بالعكس.',solid:[floor,R(310,0,24,240)],buttons:[[210,320],[420,320]],gates:[R(310,240,24,80)],key:[500,295],door:[580,272]},
{name:'الصندوق التقيل',hint:'ادفشوا الصندوق سوا، واحد ورا التاني.',solid:[floor,R(440,196,200,124)],box:R(170,264,56,56),key:[520,168],door:[590,148]},
{name:'الجسر',hint:'الزر بيطلّع الجسر. والمفتاح بدو تنين فوق بعض.',solid:[R(0,320,240,60),R(400,320,240,60)],buttons:[[170,320],[440,320]],toggles:[R(240,320,160,12)],key:[520,196],door:[590,272]},
{name:'الأشواك',hint:'إذا حدا لمس الأشواك بترجعوا كلكم.',solid:[floor],spikes:[R(220,310,40,10),R(380,310,40,10)],key:[320,260],door:[580,272]},
{name:'بوابتين',hint:'كل لون أزرار بيفتح بوابته.',solid:[floor,R(220,0,20,240),R(420,0,20,240)],buttons:[[160,320,0],[290,320,0],[360,320,1],[490,320,1]],gates:[R(220,240,20,80,0),R(420,240,20,80,1)],key:[540,295],door:[590,272]},
{name:'جسرين',hint:'جسرين وأزرار بلونين. لا تتركوا حدا ورا.',solid:[R(0,320,160,60),R(300,320,80,60),R(520,320,120,60)],buttons:[[110,320,0],[318,320,0],[362,320,1],[550,320,1]],toggles:[R(160,320,140,12,0),R(380,320,140,12,1)],key:[580,295],door:[596,272]},
{name:'فوق الأشواك',hint:'المفتاح عالي، والأشواك حواليكم.',solid:[floor],spikes:[R(200,310,40,10),R(440,310,40,10)],key:[340,196],door:[580,272]},
{name:'النهائي',hint:'بوابة وبعدها حافة عالية. كل اللي تعلمتوه.',solid:[floor,R(200,0,20,240),R(440,224,200,96)],buttons:[[130,320,0],[270,320,0],[490,224,1]],gates:[R(200,240,20,80,0)],toggles:[R(400,272,40,48,1)],key:[550,195],door:[594,176]}
];
const hit=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;

class Game{
 constructor(count){this.count=count;this.input=Array.from({length:count},()=>({l:0,r:0,j:0}));this.gone=new Set();this.load(0)}
 load(i){
  this.n=i;const L=this.L=LEVELS[i];this.won=false;this.hasKey=false;
  this.ps=this.input.map((_,k)=>({x:10+k*34,y:320-S,w:S,h:S,vy:0,ground:true,done:this.gone.has(k),id:k,face:1,jHeld:false}));
  this.box=L.box?{...L.box,vy:0,isBox:true}:null;
  this.down=(L.buttons||[]).map(()=>false);
  this.tOn=(L.toggles||[]).map(()=>false);
  this.gOpen=(L.gates||[]).map(()=>false);
 }
 leave(k){this.gone.add(k);this.input[k]={l:0,r:0,j:0};if(this.ps[k])this.ps[k].done=true;this.check()}
 bodies(){return this.ps.filter(p=>!p.done).concat(this.box?[this.box]:[])}
 solids(){const L=this.L;return L.solid.concat((L.toggles||[]).filter((_,i)=>this.tOn[i]),(L.gates||[]).filter((_,i)=>!this.gOpen[i]))}
 blocker(e){
  if(e.x<0||e.x+e.w>W)return{x:e.x<0?-50:W,y:-999,w:50,h:2000};
  return this.solids().find(s=>hit(e,s))||this.bodies().find(o=>o!==e&&hit(e,o));
 }
 pushers(e,dir){
  const behind=this.ps.find(o=>o!==e&&!o.done&&Math.abs(dir>0?o.x+o.w-e.x:e.x+e.w-o.x)<4&&o.y<e.y+e.h&&o.y+o.h>e.y&&(this.input[o.id].r-this.input[o.id].l)===dir);
  return behind?2:1;
 }
 moveX(e,dx,dir){
  if(!dx)return;
  const riders=this.bodies().filter(o=>o!==e&&Math.abs(o.y+o.h-e.y)<1&&o.x<e.x+e.w&&o.x+o.w>e.x);
  const old=e.x;e.x+=dx;
  let b=this.blocker(e);
  if(b&&b.isBox&&dir&&this.pushers(e,dir)>=2){e.x=old;this.moveX(b,dx*.6);e.x=old+dx;b=this.blocker(e)}
  if(b)e.x=dx>0?b.x-e.w:b.x+b.w;
  const moved=e.x-old;
  if(moved)riders.forEach(o=>this.moveX(o,moved));
 }
 moveY(e,dt){
  e.vy=Math.min(e.vy+G*dt,700);e.y+=e.vy*dt;e.ground=false;
  const b=this.solids().find(s=>hit(e,s))||this.bodies().find(o=>o!==e&&hit(e,o));
  if(b){if(e.vy>0){e.y=b.y-e.h;e.ground=true}else e.y=b.y+b.h;e.vy=0}
 }
 step(dt){
  if(this.won)return;
  const L=this.L;
  this.down=(L.buttons||[]).map(([x,y])=>this.bodies().some(e=>e.x<x+18&&e.x+e.w>x-18&&Math.abs(e.y+e.h-y)<3));
  const on=ch=>(L.buttons||[]).some((b,i)=>(b[2]||0)===ch&&this.down[i]);
  const free=r=>!this.bodies().some(e=>hit(e,r));
  (L.toggles||[]).forEach((t,i)=>{this.tOn[i]=on(t.ch)&&(this.tOn[i]||free(t))});
  (L.gates||[]).forEach((t,i)=>{this.gOpen[i]=on(t.ch)||(this.gOpen[i]&&!free(t))});
  this.bodies().sort((a,b)=>b.y-a.y).forEach(e=>this.moveY(e,dt));
  const dirOf=p=>this.input[p.id].r-this.input[p.id].l;
  this.ps.filter(p=>!p.done).sort((a,b)=>(b.y-a.y)||((b.x-a.x)*(dirOf(a)||1))).forEach(p=>{
   const i=this.input[p.id],d=dirOf(p);
   if(i.j&&!p.jHeld&&p.ground){p.vy=-JV;p.ground=false}
   p.jHeld=!!i.j;
   if(d){p.face=d;this.moveX(p,d*SP*dt,d)}
  });
  for(const p of this.ps){
   if(p.done)continue;
   if(p.y>H||(L.spikes||[]).some(s=>hit(p,s))){this.load(this.n);return}
   if(!this.hasKey&&hit(p,R(L.key[0]-10,L.key[1]-10,20,20)))this.hasKey=true;
   if(this.hasKey&&hit(p,R(L.door[0]+8,L.door[1]+8,20,40)))p.done=true;
  }
  this.check();
 }
 check(){if(this.ps.every(p=>p.done)&&this.gone.size<this.count)this.won=true}
 snapshot(){
  return{n:this.n,won:this.won,key:this.hasKey,down:this.down,t:this.tOn,g:this.gOpen,
   box:this.box&&[Math.round(this.box.x),Math.round(this.box.y)],
   ps:this.ps.map(p=>[Math.round(p.x),Math.round(p.y),p.face,p.done?1:0])};
 }
}
module.exports={Game,LEVELS};
