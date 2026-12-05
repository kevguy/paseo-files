// The HTML preview frame in a real Chromium: with scripts off, a page can't reach the network, whether by a script, a
// meta refresh or a remote image. Skipped when Chromium isn't installed, unless EXPECT_BROWSER=1 (CI on Linux sets it).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import type {AddressInfo} from 'node:net';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {chromium, type Browser} from 'playwright';
import {HtmlFrame} from '../client/html-frame';

const hits:string[]=[];
const server=createServer((req,res)=>{if(req.url?.startsWith('/leak'))hits.push(req.url);res.end('ok');});
await new Promise<void>((resolve)=>server.listen(0,'127.0.0.1',resolve));
const leak=`http://127.0.0.1:${(server.address() as AddressInfo).port}/leak`;
const pages={
  script:`<p id="t">SECRET-DRAFT</p><script>location=${JSON.stringify(leak+'?script=')}+document.getElementById("t").textContent</script>`,
  refresh:`<meta http-equiv="refresh" content="0;url=${leak}?refresh"><p>SECRET-DRAFT</p>`,
  image:`<p>SECRET-DRAFT</p><img src="${leak}?image">`,
};

let browser:Browser|null=null;
try{browser=await chromium.launch({headless:true});}catch(error){
  if(process.env.EXPECT_BROWSER==='1')throw error;
}
const skip=browser?false:'Chromium is not installed (npx playwright install chromium)';

async function open(html:string,scripts:boolean):Promise<{requests:string[];text:string|undefined}>{
  const before=hits.length;
  const page=await browser!.newPage();
  try{
    await page.setContent(`<!doctype html><body>${renderToStaticMarkup(createElement(HtmlFrame,{html,scripts,title:'Preview',fallback:()=>null}))}</body>`);
    // A refresh or navigation fires at once; give it time to reach the server.
    await page.waitForTimeout(1000);
    const text=await page.frames()[1]?.evaluate(()=>document.body?.innerText).catch(()=>undefined);
    return {requests:hits.slice(before),text};
  }finally{await page.close();}
}

test('with scripts off, no page reaches the network: not by script, meta refresh or remote image',{skip},async()=>{
  for(const [name,html] of Object.entries(pages)){
    const {requests,text}=await open(html,false);
    assert.deepEqual(requests,[],name);
    assert.equal(text,'SECRET-DRAFT',name);
  }
});

test('with scripts on, a script can navigate the frame out (the case the Run scripts warning is about)',{skip},async()=>{
  const {requests}=await open(pages.script,true);
  assert.deepEqual(requests,['/leak?script=SECRET-DRAFT']);
});

test('cleanup',async()=>{await browser?.close();server.close();});
