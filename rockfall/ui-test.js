const {chromium}=require('playwright');const S=require('fs').mkdtempSync(require('os').tmpdir()+'/rockfall-');
(async()=>{const b=await chromium.launch();const errs=[];const url='file://'+__dirname+'/index.html';
const mk=async(w,h)=>{const c=await b.newContext({viewport:{width:w,height:h}});c.setDefaultTimeout(6000);return c};
const watch=(p,n)=>{p.on('pageerror',e=>errs.push(n+': '+e.message));p.on('console',m=>m.type()==='error'&&!/ERR_|Failed to load/.test(m.text())&&errs.push(n+': '+m.text()))};
const step=async p=>p.evaluate(()=>{const d=document.getElementById('die');if(d&&!d.disabled){d.click();return 1}
 const t=[...document.querySelectorAll('.tg')];if(t.length){(t.find(e=>e.getAttribute('aria-label')==='Summit')||t[Math.floor(Math.random()*t.length)]).dispatchEvent(new MouseEvent('click',{bubbles:true}));return 2}
 const c=[...document.querySelectorAll('.can')];if(c.length){c[Math.floor(Math.random()*c.length)].dispatchEvent(new MouseEvent('click',{bubbles:true}));return 3}return 0});
const solo=async()=>{const c=await mk(1280,800),p=await c.newPage();watch(p,'ai');await p.goto(url);await p.waitForTimeout(900);await p.screenshot({path:S+'/menu.png'});
 await p.click('#mA');await p.click('#sR button[data-v="3"]');await p.click('#go');for(let i=0;i<70;i++){await step(p);await p.waitForTimeout(250)}
 for(let i=0;i<60&&!(await p.$('.tg'));i++){await step(p);await p.waitForTimeout(200)}
 await p.screenshot({path:S+'/ai.png'});const before=await p.textContent('#seats');await p.reload();await p.click('#mR');await p.waitForTimeout(200);console.log('resume',before,'|',await p.textContent('#seats'))};
const phone=async()=>{for(const[w,h]of[[375,740],[720,820]]){const c=await mk(w,h),p=await c.newPage();watch(p,'ph');await p.goto(url);await p.waitForTimeout(700);await p.screenshot({path:S+`/m${w}.png`});
 await p.click('#mL');await p.click('#sC button[data-v="4"]');await p.fill('#n0','Sam');await p.click('#go');
 for(let i=0;i<40;i++){await step(p);await p.waitForTimeout(200)}for(let i=0;i<30&&!(await p.$('.tg'));i++){await step(p);await p.waitForTimeout(250)}
 await p.screenshot({path:S+`/g${w}.png`});console.log(w,'overflow',await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth))}};
const online=async()=>{const docs={},subs=[];const pages=[];
 const fire=()=>pages.forEach(p=>p.evaluate(d=>window.__fire&&window.__fire(d),docs).catch(()=>{}));
 for(const id of['u1','u2']){const c=await mk(900,760);await c.exposeFunction('__db',async(op,path,data)=>{await new Promise(r=>setTimeout(r,60));if(op==='get')return docs[path]??null;if(op==='set')docs[path]=data;if(op==='update'){if(!docs[path])throw Error('x');docs[path]={...docs[path],...data}}if(op==='delete')delete docs[path];fire()});
  await c.addInitScript(id=>{const L=[];const sn=(d)=>({exists:!!d,data:()=>d||undefined,metadata:{fromCache:false}});window.__fire=d=>L.forEach(l=>l.f(sn(d[l.p])));
   const doc=p=>({get:async()=>sn(await __db('get',p)),set:d=>__db('set',p,d),update:d=>__db('update',p,d),delete:()=>__db('delete',p),acquire:async()=>({acquired:true}),onSnapshot:f=>{const l={p,f};L.push(l);__db('get',p).then(d=>f(sn(d)));return()=>L.splice(L.indexOf(l),1)}});
   window.claude={use:async n=>n==='db'?{doc}:n==='user'?{id:async()=>id,can:async()=>true}:null}},id);
  const p=await c.newPage();watch(p,id);await p.goto(url);pages.push(p)}
 const[a,z]=pages;await a.click('#mO');await a.fill('#me','Ana');await a.click('#new:enabled');const code=(await a.textContent('.code')).trim();
 await z.click('#mO');await z.fill('#me','<b>Zed');await z.fill('#code',code.toLowerCase());await z.click('#join:enabled');await z.waitForSelector('.code');await a.waitForSelector('#go:enabled');await a.screenshot({path:S+'/lobby.png'});await a.click('#go');
 await Promise.all(pages.map(p=>p.waitForSelector('#die')));
 for(let i=0;i<60;i++){await step(a);await step(z);await a.waitForTimeout(200)}
 // reload the second player mid-game and resume
 await z.reload();await z.click('#mR');await z.waitForSelector('#die');
 for(let i=0;i<20;i++){await step(a);await step(z);await a.waitForTimeout(200)}
 await a.waitForTimeout(3000);const g=p=>p.evaluate(()=>document.getElementById('seats').innerText+[...document.querySelectorAll('.pc')].map(e=>e.style.transform).sort().join());
 const n=JSON.parse(docs['games/'+code].g).n;console.log('online actions',n,'in sync',await g(a)===await g(z));await z.screenshot({path:S+'/online.png'});
 // force the end: put the player to move one step below the summit
 const d=docs['games/'+code],s=JSON.parse(d.g);s.n+=5;s.phase='move';s.die=1;s.pos[s.turn][0]=66;s.rocks=s.rocks.filter(v=>v!==66);s.pos=s.pos.map((q,i)=>q.map((v,j)=>v===66&&!(i===s.turn&&j===0)?-1:v));s.last={t:'pass',p:s.turn};d.g=JSON.stringify(s);fire();
 const cur=s.turn?z:a;await cur.waitForTimeout(500);await cur.evaluate(t=>[...document.querySelectorAll('.can')].sort((a,b)=>a._y-b._y)[0].dispatchEvent(new MouseEvent('click',{bubbles:true})),s.turn);await cur.screenshot({path:S+'/final.png'});await cur.locator('.tg[aria-label=Summit]').dispatchEvent('click');await a.waitForTimeout(1500);
 await a.waitForTimeout(700);console.log('ends:',await a.textContent('#say'),'|',await z.textContent('#say'));await z.click('#again');await a.waitForTimeout(900);console.log('rematch:',await a.textContent('#say'),'|',await z.textContent('#say'))};
const r=await Promise.allSettled([solo(),phone(),online()]);r.forEach(x=>x.reason&&console.log('FAIL',x.reason.message));console.log('errors',errs);await b.close()})();
