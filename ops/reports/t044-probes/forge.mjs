import { createRequire } from 'module';
const require=createRequire('C:/Users/corma/thememes-net/package.json');const pw=require('@playwright/test');
const [,,base,out,tag]=process.argv;const b=await pw.chromium.launch({channel:'msedge'});
for(const [w,h] of [[1280,800],[1280,720],[390,844]]){const c=await b.newContext({viewport:{width:w,height:h}});const pg=await c.newPage();
await pg.goto(base+'/meme-generator',{waitUntil:'domcontentloaded'});await pg.waitForSelector('#tm-forge-top-text',{timeout:30000});await pg.fill('#tm-forge-top-text','HELLO');await pg.waitForTimeout(4000);
const m=async l=>console.log(tag,w+'x'+h,l,JSON.stringify(await pg.evaluate(()=>{const s=document.querySelector('.tm-forge .tm-slider')?.getBoundingClientRect(),t=document.querySelector('.tm-forge-tool-body'),tb=t?.getBoundingClientRect(),d=document.querySelector('.tm-forge-draft')?.getBoundingClientRect();return{draftH:d?.height,sliderTop:s?.top,sliderBottom:s?.bottom,bodyTop:tb?.top,bodyBottom:tb?.bottom,bodySH:t?.scrollHeight,bodyCH:t?.clientHeight}})));
await m('nodraft');
await pg.reload({waitUntil:'domcontentloaded'});await pg.waitForSelector('.tm-forge-draft',{timeout:15000}).catch(()=>console.log('no draft banner'));await pg.waitForTimeout(1500);await m('draft');await pg.screenshot({path:`${out}/forge-${tag}-${w}x${h}.png`});await c.close();}
await b.close();
