// Rules checks, then computer v computer. Usage: node sim.js medium-easy|hard-medium|expert-hard [judge]
const E=require('./engine.js'),ok=(c,m)=>{if(!c)throw Error('FAILED '+m)};
const base=(pos,walls=[],turn=0)=>({...E.newState(9,[{},{}]),pos,walls,turn}),mv=s=>E.steps(E.toPos(s),s.turn).sort((a,b)=>a-b).join();
ok(mv(base([40,0]))==='31,39,41,49','plain steps');
ok(mv(base([40,31]))==='22,39,41,49','jump straight over');
ok(mv(base([40,31],[[4,2,1,0]]))==='30,32,39,41,49','side-step when a wall is behind the rival');
ok(mv(base([13,4]))==='3,5,12,14,22','side-step at the board edge');
ok(mv(base([40,0],[[4,3,1,0]]))==='39,41,49','wall blocks');
ok(E.wallProblem(base([76,4],[[4,4,1,0]]),4,4,0)&&E.wallProblem(base([76,4],[[4,4,1,0]]),5,4,1)&&!E.wallProblem(base([76,4],[[4,4,1,0]]),6,4,1),'overlap');
ok(/seal/.test(E.wallProblem(base([80,4],[[7,6,1,0]]),6,7,0)),'no sealing');
ok(E.wallProblem(base([76,4],Array.from({length:10},(_,i)=>[i%4*2,i>>2,1,0])),0,6,1)==='No walls left','wall limit');
console.log('rules ok');
const G0=E.replay(9,['e2','e8','e2h','d5v']);ok(G0&&G0.states[4].walls.join('|')==='4,6,1,0|3,3,0,1','notation');
ok(!E.replay(9,['e2','e8','e2h','e2v'])&&!E.replay(9,['e3']),'illegal moves refused');
ok(E.replay(9,['e2','e8','e1','e9','e2','e8','e1','e9']).result.by==='repetition','threefold repetition');
const run=(a,b,n,size,ms)=>{const w=[0,0,0];let len=0,slow=0,first=0;for(let i=0;i<n;i++){const l=i%2?[b,a]:[a,b],mv=[];let s=E.newState(size,[{},{}]),r;
  while(!(r=E.replay(size,mv)).result&&mv.length<300){s=r.states[mv.length];const t=Date.now(),lv=l[s.turn],m=E.think(s,lv,lv==='hard'?ms:lv==='expert'?ms*4:undefined);slow=Math.max(slow,Date.now()-t);mv.push(E.note(size,m));ok(r=E.replay(size,mv),'legal '+mv)}
  len+=mv.length;const x=r.result?r.result.w:-1;if(x<0)w[2]++;else{w[i%2?1-x:x]++;first+=x===0}}
  console.log(`${size}x${size}: ${a} ${w[0]} - ${w[1]} ${b}, drawn ${w[2]}, White won ${first}, avg moves ${Math.round(len/n)}, slowest ${slow}ms`)};
const [a,b]=(process.argv[2]||'medium-easy').split('-'),strong=/hard|expert/.test(a);run(a,b,strong?30:200,9,25);run(a,b,strong?8:50,7,25);
if(process.argv[3]==='judge'){const mv=[];let r;while(!(r=E.replay(9,mv)).result&&mv.length<200)mv.push(E.note(9,E.think(r.states[mv.length],mv.length%2?'easy':'hard',40)));const t=Date.now(),j=mv.map((x,i)=>E.judge(r.states[i],x));const avg=p=>j.filter((_,i)=>i%2===p).reduce((a,x,_,q)=>a+x.loss/q.length,0).toFixed(3);console.log('judge',mv.length,'moves',Date.now()-t,'ms; average loss hard',avg(0),'easy',avg(1),j.map(x=>x.mark).filter(Boolean).join(' '))}
