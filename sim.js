// Rules checks, then computer v computer. Usage: node sim.js [medium-easy|hard-medium|medium-medium]
const E=require('./engine.js'),ok=(c,m)=>{if(!c)throw Error('FAILED '+m)};
const base=(pos,hedges=[],turn=0)=>({...E.newState(9,[{},{}]),pos,hedges,turn}),mv=s=>E.steps(E.toPos(s),s.turn).sort((a,b)=>a-b).join();
ok(mv(base([40,0]))==='31,39,41,49','plain steps');
ok(mv(base([40,31]))==='22,39,41,49','jump straight over');
ok(mv(base([40,31],[[4,2,1,0]]))==='30,32,39,41,49','side-step when a hedge is behind the rival');
ok(mv(base([13,4]))==='3,5,12,14,22','side-step at the board edge');
ok(mv(base([40,0],[[4,3,1,0]]))==='39,41,49','hedge blocks');
ok(E.hedgeProblem(base([76,4],[[4,4,1,0]]),4,4,0)&&E.hedgeProblem(base([76,4],[[4,4,1,0]]),5,4,1)&&!E.hedgeProblem(base([76,4],[[4,4,1,0]]),6,4,1),'overlap');
ok(/seal/.test(E.hedgeProblem(base([80,4],[[7,6,1,0]]),6,7,0)),'no sealing');
ok(E.hedgeProblem(base([76,4],Array.from({length:10},(_,i)=>[i%4*2,i>>2,1,0])),0,6,1)==='No hedges left','hedge limit');
console.log('rules ok');
const run=(a,b,n,size=9)=>{const w=[0,0];let un=0,len=0,slow=0,seat=0;for(let i=0;i<n;i++){const l=i%2?[b,a]:[a,b];let s=E.newState(size,[{},{}],i>>1&1),k=0;
  while(s.phase!=='over'&&k++<300){const t=Date.now();const m=E.think(s,l[s.turn],25);slow=Math.max(slow,Date.now()-t);
    if(m.h===undefined)ok(E.steps(E.toPos(s),s.turn).includes(m.to),'legal step');else ok(!E.hedgeProblem(s,m.x,m.y,m.h),'legal hedge');s=E.play(s,m);ok(E.validState(s),'valid')}
  len+=k;if(s.winner<0)un++;else{w[i%2?1-s.winner:s.winner]++;if(s.winner===s.first)seat++}}
  console.log(`${a} ${w[0]} - ${w[1]} ${b}, unfinished ${un}, first player won ${seat}, avg turns ${Math.round(len/n)}, slowest move ${slow}ms`)};
const [a,b]=(process.argv[2]||'medium-easy').split('-');run(a,b,a==='hard'?40:200);run(a,b,a==='hard'?10:50,7);
