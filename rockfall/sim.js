const h=require('fs').readFileSync(__dirname+'/index.html','utf8');const src=h.split('<script id="engine">')[1].split('</script>')[0];
new Function(src+`
const seen=new Set([START[0]]);const q=[START[0]];while(q.length)for(const m of NODES[q.pop()].nb)if(!seen.has(m)){seen.add(m);q.push(m)}
console.log('nodes',N,'reachable',seen.size);
function play(lv,camps){let s=newState(lv.map((l,i)=>({camp:camps[i],level:l})),Math.floor(Math.random()*lv.length)),k=0;
 while(s.phase!=='over'&&k++<6000){const l=lv[s.turn];if(!validState(s))throw Error('bad');
  const occ=[...s.pos.flat().filter(v=>v>=0),...s.rocks];if(new Set(occ).size!==occ.length)throw Error('overlap');
  if(s.rocks.length+(s.phase==='rock'?1:0)!==10)throw Error('rocks');
  if(s.phase==='roll')s=doRoll(s,1+Math.floor(Math.random()*6));else if(s.phase==='rock')s=doPlace(s,bestPlace(s,s.turn,l));else{const m=chooseMove(s,l);s=m?doMove(s,m):doPass(s)}}
 return[s.winner,s.n]}
function run(name,lv,camps,n){const w=lv.map(()=>0);let t=0,un=0;const a=Date.now();for(let i=0;i<n;i++){const[x,k]=play(lv,camps);x<0?un++:w[x]++;t+=k}console.log(name,'wins',w,'unfinished',un,'avg actions',Math.round(t/n),'ms/game',Math.round((Date.now()-a)/n))}
const J={a:()=>run('medium v easy',['medium','easy'],[0,3],200),b:()=>run('hard v medium',['hard','medium'],[0,3],200),c:()=>run('seats, 4 hard',['hard','hard','hard','hard'],[0,1,2,3],80),d:()=>run('seats, 4 medium',['medium','medium','medium','medium'],[0,1,2,3],600)};J[process.argv[2]]();
`.replace(/^/,'const process=arguments[0];'))(process)
