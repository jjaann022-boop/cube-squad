// حل آلي لكل مرحلة بلاعبَين. 0=الوردي 1=الفيروزي
const {Game,LEVELS}=require('../game');
const dt=1/120;let g;
const clear=()=>g.input.forEach(i=>i.l=i.r=i.j=0);
const run=s=>{for(let i=0;i<s/dt;i++)g.step(dt)};
const to=(p,x)=>{const d=x>g.ps[p].x?1:-1;for(let i=0;i<900&&!g.ps[p].done&&(x-g.ps[p].x)*d>0;i++){g.input[p][d>0?'r':'l']=1;g.step(dt)}g.input[p].l=g.input[p].r=0;run(.05)};
const hop=(p,dir,t=.7,delay=0)=>{g.input[p].j=1;run(delay||dt);if(dir)g.input[p][dir]=1;run(t);clear();run(.2)};
// p يقفز فوق q ويوقف عليه
const climb=(p,q)=>{to(p,g.ps[q].x-40);g.input[p].j=1;run(.12);g.input[p].r=1;run(.2);clear();to(p,g.ps[q].x);run(.4)};
const finish=()=>{for(let k=0;k<2;k++){to(1,600);to(0,600)}run(.5)};
const over=x=>{for(const p of[1,0]){to(p,x-35);hop(p,'r',.7,.05)}};
const T=t=>{if(process.env.T)console.log(t,JSON.stringify(g.snapshot().ps),g.tOn,g.gOpen)};
const S=[
 ()=>{for(const p of[1,0]){to(p,205);hop(p,'r',.4);to(p,280);hop(p,'r',.5);if(p){to(p,375);hop(p)}to(p,600);run(.8)}},
 ()=>{to(1,352);climb(0,1);hop(0,'r',.6,.2);to(0,430);to(1,300);run(.3);hop(1,'r',.25,.12);hop(1,'r',.5,.1);to(1,510);hop(1);finish()},
 ()=>{to(1,200);to(0,165);hop(0,'r',.5,.1);to(0,420);to(1,360);finish()},
 ()=>{to(1,142);to(0,108);g.input[0].r=g.input[1].r=1;run(4);clear();const bx=g.box.x;for(const p of[1,0]){to(p,bx-45);hop(p,'r',.4);to(p,bx+20);hop(p,'r',.5);to(p,600);run(.5)}to(0,600)},
 ()=>{to(1,170);to(0,135);hop(0,'r',.5,.1);to(0,440);to(1,440-40);to(1,470);to(0,506);const u=0;to(u,506);climb(1,0);hop(1);finish()},
 ()=>{over(220);to(1,320);hop(1);over(380);finish()},
 // بوابتين: الأول يمسك الزر، التاني يقفز فوقه ويمرق
 ()=>{to(1,150);to(0,115);hop(0,'r',.5,.1);T('a');to(0,285);T('b');to(1,260);T('c');to(1,350);T('d');to(0,320);to(1,355);to(0,320);hop(0,'r',.5,.1);T('e');to(0,365);to(1,325);hop(1,'r',.5,.1);T('f');to(1,490);to(0,600);to(1,600);finish();T('h')},
 ()=>{to(1,100);T('a');to(0,65);hop(0,'r',.5,.1);T('b');to(0,318);T('c');to(1,291);T('d');hop(1,'r',.5,.1);T('e');to(1,540);T('f');to(0,505);hop(0,'r',.5,.1);T('g');finish()},
 ()=>{over(200);T('a');to(1,326);to(0,270);T('b');climb(0,1);T('c');hop(0);T('d');to(0,360);to(0,405);hop(0,'r',.7,.05);to(1,405);hop(1,'r',.7,.05);T('e');finish()},
 ()=>{to(1,130);to(0,95);hop(0,'r',.5,.1);to(0,270);to(1,240);to(1,372);T('a');to(0,412);climb(1,0);T('b');hop(1,'r',.6,.2);to(1,480);T('c');to(0,360);run(.3);T('d');hop(0,'r',.25,.12);T('e');hop(0,'r',.5,.1);T('f');finish()}
];
let bad=0;
S.forEach((solve,i)=>{g=new Game(2);g.load(i);solve();run(.5);if(!g.won)bad++;
 console.log(i+1,LEVELS[i].name,g.won?'OK':'FAIL key='+g.hasKey+' '+JSON.stringify(g.snapshot().ps))});
process.exit(bad?1:0);
