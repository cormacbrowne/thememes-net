import { createRequire } from 'module';
const require=createRequire('C:/Users/corma/thememes-net/package.json');const pw=require('@playwright/test');
const [,,base,out,tag]=process.argv;const b=await pw.chromium.launch({channel:'msedge'});
for(const [w,h] of [[1280,800],[1015,800]]){const c=await b.newContext({viewport:{width:w,height:h}});const pg=await c.newPage();await pg.goto(base+'/',{waitUntil:'domcontentloaded'});await pg.waitForSelector('.tm-card',{timeout:30000});await pg.waitForTimeout(4000);
for(const step of [0,1,2]){
 for(let i=0;i<step*6;i++){await pg.mouse.wheel(0,500);await pg.waitForTimeout(120)} await pg.mouse.move(2,400);await pg.waitForTimeout(1200);
 const cards=await pg.evaluate(()=>[...document.querySelectorAll('.tm-card.tm-holo-card')].map((e,i)=>{const r=e.getBoundingClientRect();return{i,l:r.left,t:r.top,r:r.right,b:r.bottom}}).filter(r=>r.t>60&&r.t<500));
 for(const k of cards.slice(0,4)){for(const [fx,fy] of [[.04,.1],[.96,.1],[.5,.5]]){const x=k.l+(k.r-k.l)*fx,y=Math.min(k.t+(k.b-k.t)*fy,h-60);await pg.mouse.move(x,y);await pg.waitForTimeout(300);
 const r=await pg.evaluate(i=>{const c=document.querySelectorAll('.tm-card.tm-holo-card');const e=c[i],r=e.getBoundingClientRect();let ov=0;c.forEach((o,j)=>{if(j!==i&&!e.contains(o)){const q=o.getBoundingClientRect();ov=Math.max(ov,Math.min(Math.min(r.right,q.right)-Math.max(r.left,q.left),Math.min(r.bottom,q.bottom)-Math.max(r.top,q.top)))}});return{l:r.left,t:r.top,r:r.right,b:r.bottom,ov}},k.i);
 console.log(tag,w,'scroll',step,'card',k.i,fx,'grow L/T/R/B',[k.l-r.l,k.t-r.t,r.r-k.r,r.b-k.b].map(n=>n.toFixed(0)).join('/'),'overlapCard',r.ov.toFixed(0))}}
}await c.close();}await b.close();
