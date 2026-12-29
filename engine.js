// Rules and computer player for Hedge Dash. No DOM, so Node can test it.
// Hedge [x,y,h,p]: centred on the crossing right of column x and below row y; h=1 lies flat, h=0 stands up; p planted it.
// b[cell] holds blocked sides as bits: 1 up, 2 right, 4 down, 8 left.
const HEDGES={7:7,9:10};
const goalRow=(n,p)=>p?n-1:0;
function newState(size,players,first=0){const m=size>>1;return{n:1,size,players,turn:first,first,phase:'play',winner:-1,pos:[(size-1)*size+m,m],hedges:[],last:null}}
const leftFor=(s,p)=>HEDGES[s.size]-s.hedges.filter(h=>h[3]===p).length;
function toPos(s){
  const n=s.size,P={n,b:new Uint8Array(n*n),w:new Uint8Array((n-1)*(n-1)),pos:[...s.pos],left:[leftFor(s,0),leftFor(s,1)],turn:s.turn};
  for(let c=0;c<n;c++){P.b[c]|=1;P.b[(n-1)*n+c]|=4;P.b[c*n]|=8;P.b[c*n+n-1]|=2}
  s.hedges.forEach(([x,y,h])=>flip(P,x,y,h));return P}
// Plant or pull up a hedge. Hedges never share a side, so toggling is safe.
function flip(P,x,y,h){const n=P.n,c=y*n+x;P.w[y*(n-1)+x]^=h?1:2;
  if(h){P.b[c]^=4;P.b[c+1]^=4;P.b[c+n]^=1;P.b[c+n+1]^=1}else{P.b[c]^=2;P.b[c+n]^=2;P.b[c+1]^=8;P.b[c+n+1]^=8}}
function fits(P,x,y,h){const m=P.n-1,w=P.w,i=y*m+x;if(x<0||y<0||x>=m||y>=m||w[i])return false;
  return h?!((x>0&&w[i-1]===1)||(x<m-1&&w[i+1]===1)):!((y>0&&w[i-m]===2)||(y<m-1&&w[i+m]===2))}
const Q=new Uint8Array(100);
function dist(P,p){ // steps to player p's goal from every cell, 255 if walled off
  const n=P.n,b=P.b,d=new Uint8Array(n*n).fill(255);let t=0;const g=goalRow(n,p)*n;
  for(let c=0;c<n;c++){d[g+c]=0;Q[t++]=g+c}
  for(let i=0;i<t;i++){const v=Q[i],k=d[v]+1,x=b[v];
    if(!(x&1)&&d[v-n]===255){d[v-n]=k;Q[t++]=v-n}if(!(x&2)&&d[v+1]===255){d[v+1]=k;Q[t++]=v+1}
    if(!(x&4)&&d[v+n]===255){d[v+n]=k;Q[t++]=v+n}if(!(x&8)&&d[v-1]===255){d[v-1]=k;Q[t++]=v-1}}
  return d}
function steps(P,p){
  const D=[-P.n,1,P.n,-1],b=P.b,o=P.pos[1-p],v=P.pos[p],r=[];
  for(let i=0;i<4;i++){if(b[v]&1<<i)continue;const m=v+D[i];if(m!==o){r.push(m);continue}
    if(!(b[m]&1<<i))r.push(m+D[i]);else for(const j of[(i+1)%4,(i+3)%4])if(!(b[m]&1<<j))r.push(m+D[j])}
  return r}
function hedgeProblem(s,x,y,h){
  if(!leftFor(s,s.turn))return'No hedges left';
  const P=toPos(s);if(!fits(P,x,y,h))return'Another hedge is in the way';
  flip(P,x,y,h);return dist(P,0)[P.pos[0]]===255||dist(P,1)[P.pos[1]]===255?'That would seal off the way through':''}
function doStep(s,to){const p=s.turn,pos=[...s.pos],from=pos[p];pos[p]=to;const win=Math.floor(to/s.size)===goalRow(s.size,p);
  return{...s,n:s.n+1,pos,turn:win?p:1-p,phase:win?'over':'play',winner:win?p:-1,last:{t:'step',p,from}}}
function doHedge(s,x,y,h){return{...s,n:s.n+1,hedges:[...s.hedges,[x,y,h,s.turn]],turn:1-s.turn,last:{t:'hedge',p:s.turn}}}
const play=(s,m)=>m.h===undefined?doStep(s,m.to):doHedge(s,m.x,m.y,m.h);

// ---- Computer player: alpha-beta search on the difference in path lengths ----
function hedgeMoves(P,d,all){ // hedges that cut the rival's shortest route
  const n=P.n,r=[],seen=new Set(),add=(x,y,h)=>{const k=(y*n+x)*2+h;if(!seen.has(k)){seen.add(k);if(fits(P,x,y,h))r.push({x,y,h})}};
  if(!P.left[P.turn])return r;
  if(all)for(let y=0;y<n-1;y++)for(let x=0;x<n-1;x++){add(x,y,0);add(x,y,1)}
  else{const D=[-n,1,n,-1];let v=P.pos[1-P.turn];
    while(d[v]){let i=0;while(P.b[v]&1<<i||d[v+D[i]]!==d[v]-1)i++;const x=v%n,y=(v-x)/n;
      if(i===0){add(x,y-1,1);add(x-1,y-1,1)}else if(i===2){add(x,y,1);add(x-1,y,1)}else if(i===1){add(x,y,0);add(x,y-1,0)}else{add(x-1,y,0);add(x-1,y-1,0)}
      v+=D[i]}}
  return r}
function search(P,depth,a,b,ply,end){
  const t=P.turn,mine=dist(P,t),his=dist(P,1-t),dm=mine[P.pos[t]],dh=his[P.pos[1-t]];
  if(dm===255||dh===255)return null; // the last hedge sealed someone in
  if(!depth)return(dh-dm)*10+5+(P.left[t]-P.left[1-t])*3;
  if(Date.now()>end)throw'time';
  let best=-1e6;const from=P.pos[t],ms=steps(P,t).sort((x,y)=>mine[x]-mine[y]);
  for(const m of ms){let v;if(mine[m]===0)v=1e4-ply;else{P.pos[t]=m;P.turn=1-t;try{v=-search(P,depth-1,-b,-a,ply+1,end)}finally{P.pos[t]=from;P.turn=t}}
    if(v>best)best=v;if(v>a)a=v;if(a>=b)return best}
  for(const m of hedgeMoves(P,his)){const v=tryHedge(P,m,depth,a,b,ply,end);if(v===null)continue;if(v>best)best=v;if(v>a)a=v;if(a>=b)return best}
  return best}
function tryHedge(P,m,depth,a,b,ply,end){const t=P.turn;flip(P,m.x,m.y,m.h);P.left[t]--;P.turn=1-t;
  try{const v=search(P,depth-1,-b,-a,ply+1,end);return v===null?null:-v}finally{flip(P,m.x,m.y,m.h);P.left[t]++;P.turn=t}}
function think(s,level,ms=600){
  const P=toPos(s),t=P.turn,mine=dist(P,t),his=dist(P,1-t),go=steps(P,t).map(to=>({to}));
  const win=go.find(m=>mine[m.to]===0);if(win)return win;
  go.sort((a,b)=>mine[a.to]-mine[b.to]);
  if(level==='easy'&&Math.random()<.7)return go[Math.random()<.8?0:Math.floor(Math.random()*go.length)];
  const max=level==='hard'?6:1,noise=level==='easy'?30:level==='medium'?8:1,end=Date.now()+(level==='hard'?ms:5e3);
  let list=[...go,...hedgeMoves(P,his,level==='hard')],best=go[0];
  for(let d=1;d<=max;d++){
    let a=-1e6;const scored=[];
    try{for(const m of list){let v;
      if(m.h===undefined){const f=P.pos[t];P.pos[t]=m.to;P.turn=1-t;try{v=-search(P,d-1,-1e6,-a+1,1,end)}finally{P.pos[t]=f;P.turn=t}}
      else v=tryHedge(P,m,d,-1e6===a?-1e6:a-1,1e6,0,end);
      if(v===null)continue;v+=Math.random()*noise;scored.push({m,v});if(v>a)a=v}
    }catch(e){if(e!=='time')throw e;break}
    scored.sort((x,y)=>y.v-x.v);best=scored[0].m;
    list=scored.slice(0,d===1?30:18).map(x=>x.m);if(Math.abs(scored[0].v)>9e3)break}
  return best}
// Online states come from another browser, so check them before use.
function validState(s){
  const int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
  try{const n=s.size;if(!(n===7||n===9)||s.players.length!==2||!int(s.n,1,1e9)||!int(s.turn,0,1)||!int(s.first,0,1)||!int(s.winner,-1,1)||!['play','over'].includes(s.phase)||(s.phase==='over')!==(s.winner>=0))return false;
    if(s.pos.length!==2||!s.pos.every(v=>int(v,0,n*n-1))||s.pos[0]===s.pos[1])return false;
    const P=toPos({...s,hedges:[]});for(const[x,y,h,p]of s.hedges){if(!int(x,0,n-2)||!int(y,0,n-2)||!int(h,0,1)||!int(p,0,1)||!fits(P,x,y,h))return false;flip(P,x,y,h)}
    return leftFor(s,0)>=0&&leftFor(s,1)>=0&&dist(P,0)[P.pos[0]]<255&&dist(P,1)[P.pos[1]]<255}catch{return false}}
if(typeof module!=='undefined')module.exports={newState,toPos,steps,play,think,validState,hedgeProblem,doHedge,doStep,HEDGES};
