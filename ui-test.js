// Browser test for every mode. Needs Playwright. Screenshots go to a temporary folder it prints.
const {chromium}=require('playwright'),E=require('./engine.js');
const S=require('fs').mkdtempSync(require('os').tmpdir()+'/hedgedash-'),url='file://'+__dirname+'/index.html',errs=[];
const ok=(c,m)=>{if(!c)throw Error(m);console.log('ok',m)};
(async()=>{const b=await chromium.launch();
const open=async(w,h,o={},init)=>{const c=await b.newContext({viewport:{width:w,height:h},...o});c.setDefaultTimeout(6000);if(init)await init(c);const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(url);await p.waitForTimeout(500);return p};
const at=(p,x,y)=>p.evaluate(([x,y])=>{const q=new DOMPoint(x,y).matrixTransform(document.getElementById('board').getScreenCTM());return[q.x,q.y]},[x,y]);
const saved=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('hedgedash.save')));const say=p=>p.textContent('#say');
const mouse=async()=>{const p=await open(1280,800);await p.screenshot({path:S+'/menu.png'});await p.click('#mA');await p.click('#sL [data-v=hard]');await p.click('#go');
  await p.mouse.click(...await at(p,450,750));await p.waitForTimeout(1800);let s=(await saved(p)).S;ok(s.pos[0]===67&&s.n===3,'mouse step, computer answers');
  await p.mouse.move(...await at(p,300,200));await p.waitForTimeout(100);await p.mouse.click(...await at(p,315,200));await p.waitForTimeout(1800);s=(await saved(p)).S;ok(s.hedges.some(h=>h.join()==='2,1,1,0'),'mouse plants a hedge');
  for(let i=0;i<6;i++){await p.keyboard.press('ArrowUp');await p.waitForTimeout(1300)}await p.screenshot({path:S+'/ai.png'});
  const n=(await saved(p)).S?.n;if(n){await p.click('#tU');ok((await saved(p)).S.n<n,'undo');await p.reload();await p.click('#mR');ok(await p.$('#say'),'resume')}};
const touch=async()=>{const p=await open(375,740,{hasTouch:true,isMobile:true});await p.screenshot({path:S+'/menu-phone.png'});await p.tap('#mL');await p.fill('#n0','Sam');await p.tap('#go');
  await p.touchscreen.tap(...await at(p,450,750));await p.waitForTimeout(200);ok((await saved(p)).S.pos[0]===67,'tap steps');
  await p.touchscreen.tap(...await at(p,500,650));await p.waitForSelector('#tP');await p.tap('#tR');await p.waitForTimeout(150);await p.screenshot({path:S+'/phone.png'});await p.tap('#tP');await p.waitForTimeout(200);ok((await saved(p)).S.hedges.length===1,'tap, turn, plant');
  await p.keyboard.press('h');await p.keyboard.press('ArrowDown');await p.keyboard.press('Enter');await p.waitForTimeout(200);ok((await saved(p)).S.hedges.length===2,'keyboard hedge');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no sideways scroll')};
const online=async()=>{const docs={},pages=[],fire=()=>pages.forEach(p=>p.evaluate(d=>window.__fire?.(d),docs).catch(()=>{}));
  for(const id of['u1','u2','u3'])pages.push(await open(760,800,{},async c=>{
    await c.exposeFunction('__db',async(op,k,d)=>{await new Promise(r=>setTimeout(r,40));if(op==='get')return docs[k]??null;if(op==='set')docs[k]=d;if(op==='update')docs[k]={...docs[k],...d};if(op==='delete')delete docs[k];fire()});
    await c.addInitScript(id=>{const L=[],sn=d=>({exists:!!d,data:()=>d||undefined,metadata:{fromCache:false}});window.__fire=d=>L.forEach(l=>l.f(sn(d[l.p])));
      const doc=p=>({get:async()=>sn(await __db('get',p)),set:d=>__db('set',p,d),update:d=>__db('update',p,d),delete:()=>__db('delete',p),acquire:async()=>({acquired:true}),onSnapshot:f=>{const l={p,f};L.push(l);__db('get',p).then(d=>f(sn(d)));return()=>L.splice(L.indexOf(l),1)}});
      window.claude={use:async n=>n==='db'?{doc}:n==='user'?{id:async()=>id,can:async()=>true}:null}},id)}));
  const[a,z,w]=pages;await a.click('#mO');await a.fill('#me','Ana');await a.click('#new:enabled');const code=(await a.textContent('.code')).trim();
  for(const[p,n]of[[z,'<b>Zed'],[w,'Eve']]){await p.click('#mO');await p.fill('#me',n);await p.fill('#code',code);await p.click('#join:enabled');await p.waitForSelector('#say')}
  await a.waitForSelector('#say');ok(/watching/.test(await say(w)),'third person watches');
  const cur=()=>JSON.parse(docs['games/'+code].g);let hedged=false;
  for(let i=0;i<120&&cur().phase==='play';i++){const s=cur(),p=[a,z][s.turn],m=E.think(s,'medium');
    const f=(x,y)=>s.turn?[900-x,900-y]:[x,y];
    if(m.h===undefined)await p.mouse.click(...await at(p,...f(m.to%9*100+50,Math.floor(m.to/9)*100+50)));else{hedged=true;const X=m.x*100+100,Y=m.y*100+100;await p.mouse.click(...await at(p,...f(m.h?X+8:X,m.h?Y:Y+8)))}
    for(let k=0;k<20&&cur().n===s.n;k++)await p.waitForTimeout(40);if(cur().n===s.n)throw Error('stuck '+JSON.stringify([m,s]));await p.waitForTimeout(60);
    if(i===9){await z.reload();await z.click('#mR');await z.waitForSelector('#say');await z.screenshot({path:S+'/online.png'})}}
  await a.waitForTimeout(400);ok(cur().phase==='over'&&hedged&&/across/.test(await say(a))&&await say(a)===await say(z)&&await say(a)===await say(w),'full online game, with a reload, all screens agree');
  await a.screenshot({path:S+'/win.png'});await z.click('#again');await a.waitForTimeout(400);ok(cur().hedges.length===0&&!/across/.test(await say(a)),'rematch')};
for(const x of await Promise.allSettled([mouse(),touch(),online()]))if(x.reason){console.log('FAILED',x.reason.message);process.exitCode=1}
console.log('page errors',errs,'screenshots',S);await b.close()})();
