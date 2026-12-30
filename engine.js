// Rules and computer player for Bulwark. No DOM, so Node can test it.
// Wall [x,y,h,p]: centred on the crossing right of column x and below row y; h=1 lies flat, h=0 stands up; p set it.
// b[cell] holds blocked sides as bits: 1 up, 2 right, 4 down, 8 left.
const WALLS={7:7,9:10};
const goalRow=(n,p)=>p?n-1:0;
function newState(size,players,first=0){const m=size>>1;return{n:1,size,players,turn:first,first,phase:'play',winner:-1,pos:[(size-1)*size+m,m],walls:[],last:null}}
const leftFor=(s,p)=>WALLS[s.size]-s.walls.filter(h=>h[3]===p).length;
function toPos(s){
  const n=s.size,P={n,b:new Uint8Array(n*n),w:new Uint8Array((n-1)*(n-1)),pos:[...s.pos],left:[leftFor(s,0),leftFor(s,1)],turn:s.turn};
  for(let c=0;c<n;c++){P.b[c]|=1;P.b[(n-1)*n+c]|=4;P.b[c*n]|=8;P.b[c*n+n-1]|=2}
  s.walls.forEach(([x,y,h])=>flip(P,x,y,h));return P}
// Set or lift a wall. Walls never share a side, so toggling is safe.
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
function wallProblem(s,x,y,h){
  if(!leftFor(s,s.turn))return'No walls left';
  const P=toPos(s);if(!fits(P,x,y,h))return'Another wall is in the way';
  flip(P,x,y,h);return dist(P,0)[P.pos[0]]===255||dist(P,1)[P.pos[1]]===255?'That would seal off the way through':''}
function doStep(s,to){const p=s.turn,pos=[...s.pos],from=pos[p];pos[p]=to;const win=Math.floor(to/s.size)===goalRow(s.size,p);
  return{...s,n:s.n+1,pos,turn:win?p:1-p,phase:win?'over':'play',winner:win?p:-1,last:{t:'step',p,from}}}
function doWall(s,x,y,h){return{...s,n:s.n+1,walls:[...s.walls,[x,y,h,s.turn]],turn:1-s.turn,last:{t:'wall',p:s.turn}}}
const play=(s,m)=>m.h===undefined?doStep(s,m.to):doWall(s,m.x,m.y,m.h);

// ---- Computer player: alpha-beta search on the difference in path lengths ----
const LEVEL={easy:{depth:1,noise:30,ms:5e3},medium:{depth:1,noise:8,ms:5e3},hard:{depth:4,noise:1,ms:400},expert:{depth:9,noise:.5,ms:1500}};
function wallMoves(P,d,all){ // walls that cut the rival's shortest route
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
  if(dm===255||dh===255)return null; // the last wall sealed someone in
  if(!depth)return(dh-dm)*10+5+(P.left[t]-P.left[1-t])*3;
  if(Date.now()>end)throw'time';
  let best=-1e6;const from=P.pos[t],ms=steps(P,t).sort((x,y)=>mine[x]-mine[y]);
  for(const m of ms){let v;if(mine[m]===0)v=1e4-ply;else{P.pos[t]=m;P.turn=1-t;try{v=-search(P,depth-1,-b,-a,ply+1,end)}finally{P.pos[t]=from;P.turn=t}}
    if(v>best)best=v;if(v>a)a=v;if(a>=b)return best}
  for(const m of wallMoves(P,his)){const v=tryWall(P,m,depth,a,b,ply,end);if(v===null)continue;if(v>best)best=v;if(v>a)a=v;if(a>=b)return best}
  return best}
function tryWall(P,m,depth,a,b,ply,end){const t=P.turn;flip(P,m.x,m.y,m.h);P.left[t]--;P.turn=1-t;
  try{const v=search(P,depth-1,-b,-a,ply+1,end);return v===null?null:-v}finally{flip(P,m.x,m.y,m.h);P.left[t]++;P.turn=t}}
function best(s,level,ms=LEVEL[level].ms,cap=LEVEL[level].depth){
  const P=toPos(s),t=P.turn,mine=dist(P,t),his=dist(P,1-t),go=steps(P,t).map(to=>({to}));
  const win=go.find(m=>mine[m.to]===0);if(win)return{m:win,v:9999};
  go.sort((a,b)=>mine[a.to]-mine[b.to]);
  if(level==='easy'&&Math.random()<.7)return{m:go[Math.random()<.8?0:Math.floor(Math.random()*go.length)],v:0};
  const noise=LEVEL[level].noise,end=Date.now()+ms;
  let list=[...go,...wallMoves(P,his,cap>1)],top={m:go[0],v:0};
  for(let d=1;d<=cap;d++){
    let a=-1e6;const scored=[];
    try{for(const m of list){let v;
      if(m.h===undefined){const f=P.pos[t];P.pos[t]=m.to;P.turn=1-t;try{v=-search(P,d-1,-1e6,-a+1,1,end)}finally{P.pos[t]=f;P.turn=t}}
      else v=tryWall(P,m,d,-1e6===a?-1e6:a-1,1e6,0,end);
      if(v===null)continue;v+=Math.random()*noise;scored.push({m,v});if(v>a)a=v}
    }catch(e){if(e!=='time')throw e;break}
    scored.sort((x,y)=>y.v-x.v);top=scored[0];
    list=scored.slice(0,d===1?30:18).map(x=>x.m);if(Math.abs(scored[0].v)>9e3)break}
  return top}
const think=(s,level,ms)=>best(s,level,ms).m;

// ---- Notation: "e4" steps to a square, "e4h" and "e4v" set a wall on that square's top right corner ----
const FILES='abcdefghi';
const note=(n,m)=>m.h===undefined?FILES[m.to%n]+(n-Math.floor(m.to/n)):FILES[m.x]+(n-1-m.y)+(m.h?'h':'v');
function parse(n,t){const k=/^([a-i])([1-9])([hv]?)$/.exec(t);if(!k)return null;const x=FILES.indexOf(k[1]),r=+k[2];
  if(x>=n||r>n)return null;return k[3]?{x,y:n-1-r,h:k[3]==='h'?1:0}:{to:(n-r)*n+x}}
const legalMove=(s,m)=>!!m&&s.phase==='play'&&(m.h===undefined?steps(toPos(s),s.turn).includes(m.to):!wallProblem(s,m.x,m.y,m.h));
// Rebuild every position of a game from its moves. Null if any move is illegal, so shared games can be trusted.
function replay(n,moves){
  if(!WALLS[n]||!Array.isArray(moves)||moves.length>600)return null;
  const states=[newState(n,[{},{}])],seen={};let result=null;
  const key=s=>s.pos+'|'+s.turn+'|'+s.walls.length;seen[key(states[0])]=1;
  for(const t of moves){if(result)return null;const s=states[states.length-1],m=parse(n,t);if(!legalMove(s,m))return null;const u=play(s,m),k=key(u);states.push(u);seen[k]=(seen[k]||0)+1;
    if(u.phase==='over')result={w:u.winner,by:'goal'};else if(seen[k]>=3)result={w:-1,by:'repetition'}}
  return{states,result}}
// Judge one move: the best line and the played move are searched to the same depth, so they compare fairly.
const chance=v=>1/(1+Math.exp(-v/40));
function judge(s,t){
  const n=s.size,m=parse(n,t),b=best(s,'expert',1e4,3),u=play(s,m);
  const played=u.phase==='over'?9999:-(best(u,'expert',1e4,2).v),v=Math.max(b.v,played),loss=chance(v)-chance(played);
  return{v:s.turn?-played:played,loss,best:note(n,b.m),mark:loss>.25?'??':loss>.14?'?':loss>.07?'?!':''}}
// ---- Runs in a worker when the browser allows it ----
const JOBS={think:(s,l,ms)=>best(s,l,ms),judge};
if(typeof importScripts==='function'&&typeof document==='undefined')onmessage=e=>postMessage({id:e.data.id,r:JOBS[e.data.job](...e.data.args)});
if(typeof module!=='undefined')module.exports={newState,toPos,steps,play,think,best,wallProblem,WALLS,note,parse,replay,judge};
