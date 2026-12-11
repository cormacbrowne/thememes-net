import { createRequire } from 'module';
const pw=createRequire('C:/Users/corma/thememes-net/package.json')('@playwright/test');
const b=await pw.chromium.launch({channel:'msedge'});const pg=await b.newPage();
const {SEO_ROUTES}=await import('file:///C:/Users/corma/thememes-net/src/data/seoRoutes.js');
for(const {path:p} of SEO_ROUTES.filter(r=>!r.path.startsWith('/games'))){await pg.goto('https://www.thememes.net'+p,{waitUntil:'load'});await pg.waitForTimeout(3500);
console.log(p,JSON.stringify(await pg.evaluate(()=>({pre:!!document.querySelector('.tm-seo-prerender'),react:Object.keys(document.querySelector('#root')||{}).some(k=>k.startsWith('__reactContainer')),kids:document.querySelector('#root')?.childElementCount,h1:[...document.querySelectorAll('h1')].map(x=>x.textContent.trim().slice(0,40))}))))}
await b.close();
