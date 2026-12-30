// Browser test for every mode. Needs Playwright. Screenshots go to a temporary folder it prints.
const {chromium}=require('playwright'),E=require('./engine.js'),fs=require('fs'),http=require('http');
const S=fs.mkdtempSync(require('os').tmpdir()+'/bulwark-'),errs=[];
const srv=http.createServer((q,r)=>{const f=q.url==='/engine.js'?'engine.js':'index.html';r.setHeader('content-type',f==='engine.js'?'text/javascript':'text/html');r.end(fs.readFileSync(__dirname+'/'+f))}).listen(0,'127.0.0.1');
const ok=(c,m)=>{if(!c)throw Error(m);console.log('ok',m)};
(async()=>{await require('events').once(srv,'listening');const web=`http://127.0.0.1:${srv.address().port}/`,file='file://'+__dirname+'/index.html',b=await chromium.launch();
const open=async(w,h,o={},init,url=web)=>{const c=await b.newContext({viewport:{width:w,height:h},...o});c.setDefaultTimeout(6000);if(init)await init(c);const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(url);await p.waitForTimeout(400);return p};
const at=(p,x,y)=>p.evaluate(([x,y])=>{const q=new DOMPoint(x,y).matrixTransform(document.getElementById('board').getScreenCTM());return[q.x,q.y]},[x,y]);
const get=(p,k='save')=>p.evaluate(k=>JSON.parse(localStorage.getItem('bulwark.'+k)),k),say=p=>p.textContent('#say'),A=(p,a)=>p.click(`#acts [data-a=${a}]`);
const until=async(f,m)=>{for(let i=0;i<100;i++){if(await f())return;await new Promise(r=>setTimeout(r,50))}throw Error('timed out: '+m)};
const click=async(p,s,m,t)=>{const f=(x,y)=>t?[900-x,900-y]:[x,y];if(m.h===undefined)await p.mouse.click(...await at(p,...f(m.to%9*100+50,Math.floor(m.to/9)*100+50)));else{const X=m.x*100+100,Y=m.y*100+100,A=m.h?[X-96,Y+4]:[X+4,Y-96],B=m.h?[X+20,Y+6]:[X+6,Y+20];await p.mouse.move(...await at(p,...f(...A)));await p.mouse.down();await p.mouse.move(...await at(p,...f(...B)),{steps:3});await p.mouse.up()}};
const ai=async()=>{const p=await open(1280,800);await p.screenshot({path:S+'/menu.png'});await p.click('#sL [data-v=expert]');await p.click('#go');
  await p.mouse.move(...await at(p,450,850));await p.mouse.down();await p.mouse.move(...await at(p,455,760),{steps:4});await p.mouse.up();await until(async()=>(await get(p)).moves.length===2,'bot reply');ok((await get(p)).moves[0]==='e2','drag to move, computer replies');
  await p.mouse.move(...await at(p,205,204));await p.mouse.down();await p.mouse.move(...await at(p,230,204));await p.mouse.move(...await at(p,205,204));await p.mouse.up();ok((await get(p)).moves.length===2,'short pull cancels');await p.mouse.move(...await at(p,205,204));await p.mouse.down();await p.mouse.move(...await at(p,320,210),{steps:4});await p.screenshot({path:S+'/pull.png'});await p.mouse.up();await p.waitForTimeout(190);await p.screenshot({path:S+'/slam.png'});await until(async()=>(await get(p)).moves.length===4,'bot reply 2');ok(await p.evaluate(()=>!document.getElementById('ghost').children.length),'marker cleared after a slam');ok((await get(p)).moves[2]==='c7h','pull a wall out');
  const c=await p.textContent('#clk0');await p.waitForTimeout(1300);ok(await p.textContent('#clk0')!==c,'clock runs');
  await p.keyboard.press('ArrowLeft');ok(/Reviewing/.test(await say(p)),'review moves');await p.keyboard.press('ArrowDown');
  await A(p,'back');ok((await get(p)).moves.length===2&&(await get(p)).casual,'takeback makes it unrated');await p.reload();await p.click('#mR');ok((await p.textContent('#moves')).includes('e2'),'resume');
  await A(p,'resign');await A(p,'resign');ok(/resignation/.test(await say(p)),'resign needs confirming');ok(!(await get(p,'rating')),'no rating change after takeback');
  await A(p,'again');await until(async()=>(await get(p))?.moves.length===1,'bot opens');ok(await p.evaluate(()=>document.querySelector('#bot .seat').id)==='s1','rematch swaps sides and turns the board');await A(p,'resign');await A(p,'resign');const r=await get(p,'rating');ok(r.l===1&&r.r<1200,'rated loss: '+r.r)};
const analysis=async()=>{const p=await open(1280,800);await p.click('#sM [data-v=local]');await p.click('#go');for(let i=0;i<200;i++){const g=await get(p);if(!g)break;const s=E.replay(9,g.moves).states.at(-1);await click(p,s,E.think(s,i%2?'easy':'medium'));await p.waitForTimeout(15)}
  ok(/far side/.test(await say(p)),'full same-screen game');await A(p,'analyse');await p.waitForSelector('#rep svg',{timeout:25000});await p.click('#moves button:nth-of-type(24)');await p.waitForTimeout(350);console.log('  ',(await p.textContent('#rep')).slice(0,60));await p.screenshot({path:S+'/analysis.png'});ok(true,'analysis');await p.click('#bHome');ok(await p.$$eval('.old',e=>e.length)===1,'game archived');await p.click('.old');ok(/far side/.test(await say(p)),'reopen old game')};
const phone=async()=>{const p=await open(375,740,{hasTouch:true,isMobile:true},null,file);await p.screenshot({path:S+'/menu-phone.png'});await p.tap('#sM [data-v=local]');await p.tap('#sT [data-v="1+0"]');await p.tap('#go');
  await p.touchscreen.tap(...await at(p,450,750));await p.waitForTimeout(150);ok((await get(p)).moves[0]==='e2','tap steps');
  const cdp=await p.context().newCDPSession(p),touch=async(type,x,y)=>{const q=type==='touchEnd'?[]:[await at(p,x,y)];await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:q.map(([x,y])=>({x,y}))})};
  await touch('touchStart',510,610);await touch('touchMove',505,650);await touch('touchMove',500,720);await p.waitForTimeout(80);await p.screenshot({path:S+'/phone.png'});await touch('touchEnd');await p.waitForTimeout(250);ok((await get(p)).moves[1]==='e2v','touch pull sets a wall: '+(await get(p)).moves[1]);
  await p.keyboard.press('w');await p.keyboard.press('ArrowDown');await p.keyboard.press('Enter');await p.waitForTimeout(150);ok((await get(p)).moves.length===3,'keyboard wall');ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no sideways scroll');
  await p.evaluate(()=>{const n=Date.now;Date.now=()=>n()+61000});await p.waitForTimeout(300);ok(/White wins by time/.test(await say(p)),'flag falls');
  await p.click('#bHome');await p.tap('#sM [data-v=ai]');await p.tap('#go');await p.touchscreen.tap(...await at(p,450,750));await until(async()=>(await get(p)).moves.length===2,'no-worker bot');ok(true,'computer works without a worker')};
const online=async()=>{const docs={},pages=[],fire=()=>pages.forEach(p=>p.evaluate(d=>window.__fire?.(d),docs).catch(()=>{}));
  for(const id of['u1','u2','u3'])pages.push(await open(id==='u2'?1100:760,820,{},async c=>{
    await c.exposeFunction('__db',async(op,k,d)=>{await new Promise(r=>setTimeout(r,40));if(op==='get')return docs[k]??null;if(op==='set')docs[k]=d;if(op==='update')docs[k]={...docs[k],...d};if(op==='delete')delete docs[k];fire()});
    await c.addInitScript(id=>{const L=[],sn=d=>({exists:!!d,data:()=>d||undefined,metadata:{fromCache:false}});window.__fire=d=>L.forEach(l=>l.f(sn(d[l.p])));
      const doc=p=>({get:async()=>sn(await __db('get',p)),set:d=>__db('set',p,d),update:d=>__db('update',p,d),delete:()=>__db('delete',p),acquire:async()=>({acquired:true}),onSnapshot:f=>{const l={p,f};L.push(l);__db('get',p).then(d=>f(sn(d)));return()=>L.splice(L.indexOf(l),1)}});
      window.claude={use:async n=>n==='db'?{doc}:n==='user'?{id:async()=>id,can:async()=>true}:null}},id)}));
  const[a,z,w]=pages;await a.click('#sM [data-v=online]');await a.fill('#me','Ana');await a.click('#new:enabled');const code=(await a.textContent('.code')).trim();
  for(const[p,n]of[[z,'<b>Zed'],[w,'Eve']]){await p.click('#sM [data-v=online]');await p.fill('#me',n);await p.fill('#code',code);await p.click('#join:enabled');await p.waitForSelector('#say')}
  await a.waitForSelector('#say');ok(/Watching/.test(await say(w)),'third person watches');
  const doc=()=>docs['games/'+code],g=()=>JSON.parse(doc().g),side=()=>g().white?[z,a]:[a,z];
  const turn=async()=>{const G=g(),s=E.replay(9,G.moves).states.at(-1);await click(side()[s.turn],s,E.think(s,'medium'),s.turn);await until(()=>g().rev!==G.rev,'online move '+G.moves);await a.waitForTimeout(70)};
  for(let i=0;i<8;i++)await turn();
  let[wh,bl]=side();await A(wh,'back');await bl.click('#offer [data-a=yes]');await until(()=>g().moves.length===6,'takeback');ok(true,'takeback request accepted');await a.waitForTimeout(100);
  await A(wh,'draw');await A(wh,'draw');await bl.click('#offer [data-a=no]');await a.waitForTimeout(150);ok(!doc().end,'draw declined');
  await z.reload();await z.click('#mR');await z.waitForSelector('#say');await z.screenshot({path:S+'/online.png'});
  for(let i=0;i<200&&!E.replay(9,g().moves).result;i++)await turn();await a.waitForTimeout(200);
  const t=await say(a);ok(/wins/.test(t)&&t===await say(z)&&t===await say(w),'online game after a reload, all agree: '+t);
  await A(z,'again');await until(()=>g().gid===2&&!g().moves.length,'rematch');await a.waitForTimeout(150);await turn();await turn();[wh,bl]=side();
  await A(bl,'draw');await A(bl,'draw');await wh.click('#offer [data-a=yes]');await a.waitForTimeout(250);ok(/Draw/.test(await say(a))&&/Draw/.test(await say(z))&&/Draw/.test(await say(w)),'rematch, draw agreed')};
for(const x of await Promise.allSettled([ai(),analysis(),phone(),online()]))if(x.reason){console.log('FAILED',x.reason.message);process.exitCode=1}
console.log('page errors',errs,'screenshots',S);await b.close();srv.close()})();
