const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),out=path.join(root,'work/town-events/chibi-audit');fs.mkdirSync(out,{recursive:true});
require('esbuild').buildSync({stdin:{contents:`
import React,{useState} from 'react';import {createRoot} from 'react-dom/client';import {useManaversePlayer} from './src/components/useManaversePlayer';import PhonePortrait from './src/components/PhonePortrait';
function App(){const [area,setArea]=useState('living'),api=useManaversePlayer(area,setArea,{},undefined,()=>{},()=>{});window.player=api;return <section ref={api.root} tabIndex={-1} className="companion-room" style={{width:900,height:900,'--scene-fit-scale':1,'--scene-zoom':1}}><div className="companion-room-body"><div className="scene-viewport"><div className="companion-room-scene" style={{aspectRatio:'4/3'}}/></div></div>{api.avatar}<div className="aishi-map-face"><PhonePortrait character="aishi" variant="map"/></div></section>;}createRoot(document.getElementById('root')).render(<App/>);`,resolveDir:root,loader:'tsx'},bundle:true,format:'iife',outfile:path.join(out,'player-runtime.js')});
fs.writeFileSync(path.join(out,'player.html'),`<html><head><base href="${pathToFileURL(root+'/public/').href}"><link rel="stylesheet" href="${pathToFileURL(root+'/src/styles.css').href}"></head><body><div id="root"></div><script src="${pathToFileURL(out+'/player-runtime.js').href}"></script></body></html>`);
async function main(){
 const {chromium}=require(process.env.PLAYWRIGHT_PATH||'C:/Users/Admin/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'),browser=await chromium.launch({channel:'chrome',headless:true}),page=await browser.newPage({viewport:{width:1100,height:1000}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(out+'/player.html').href);await page.waitForFunction(()=>window.player);await page.evaluate(()=>window.player.diveIn());await page.waitForSelector('.manaverse-player-sprite');
 const sample=()=>page.locator('.manaverse-player-sprite').evaluate(el=>({width:el.getBoundingClientRect().width,image:el.getAttribute('src'),frame:el.dataset.walkFrame,pose:el.dataset.activityPose,loaded:el.complete&&el.naturalWidth===443}));
 await page.waitForFunction(()=>document.querySelector('.manaverse-player-sprite').naturalWidth===443);
 const idle=await sample();
 // Real animation-frame timestamps can precede performance.now() at click time.
 // Keep that real frame clock offset throughout the walk; do not hide it with fake timers.
 const firstFrame=await page.evaluate(async()=>{
  const original=window.requestAnimationFrame;
  window.requestAnimationFrame=callback=>original.call(window,time=>callback(time-100));
  const from={...window.player.playerPoint};window.player.walkToPoint({x:40,y:75});
  await new Promise(resolve=>setTimeout(resolve,220));
  const result={from,to:window.player.playerPoint,notice:window.player.notice,walking:window.player.walking};
  window.player.stopWalking();window.requestAnimationFrame=original;return result;
 });
 await page.clock.install();await page.clock.pauseAt(new Date());
 await page.evaluate(()=>window.player.walkToPoint({x:40,y:75}));const frames=[await sample()];
 for(let n=0;n<8;n++){await page.clock.runFor(120);frames.push(await sample());}
 await page.evaluate(()=>window.player.stopWalking());await page.clock.runFor(20);const stopped=await sample();
 const expected=require('../docs/manaverse/aishi-full-template-v2.json').walk.frames;
 const failures=[];if(firstFrame.notice||!firstFrame.walking||Math.hypot(firstFrame.to.x-firstFrame.from.x,firstFrame.to.y-firstFrame.from.y)<.1)failures.push('Real first-frame clock cancelled the walk: '+JSON.stringify(firstFrame));
 if(new Set(frames.map(a=>a.frame)).size!==8)failures.push('Player did not play all eight frames.');
 for(const f of frames)if(f.image!==expected[Number(f.frame)])failures.push('Player changed approved walk order.');
 if(frames.some(a=>Math.abs(a.width-idle.width)>.1)||Math.abs(stopped.width-idle.width)>.1)failures.push('Player changed size when walking.');if(stopped.pose!=='idle')failures.push('Player failed to return to idle.');if(!idle.image.includes('aishi-template-v2/aishi-idle.webp'))failures.push('Player bypassed approved art.');
 await page.evaluate(()=>window.player.walkToPoint({x:50,y:75}));await page.clock.runFor(4000);
 const arrival=await page.evaluate(()=>({point:window.player.playerPoint,walking:window.player.walking,notice:window.player.notice}));
 if(arrival.walking||arrival.notice||Math.hypot(arrival.point.x-50,arrival.point.y-75)>.001)failures.push('Restarted walk did not arrive: '+JSON.stringify(arrival));
 await page.emulateMedia({reducedMotion:'reduce'});await page.evaluate(()=>window.player.walkToPoint({x:60,y:75}));await page.clock.runFor(240);if((await sample()).frame)failures.push('Reduced-motion player kept animating.');
 const face=await page.locator('.aishi-map-face img').evaluate(el=>({image:el.getAttribute('src'),loaded:el.complete&&el.naturalWidth===443}));if(!face.loaded||face.image!==idle.image)failures.push('Map face did not use current approved idle art.');
 await page.locator('.aishi-map-face').screenshot({path:path.join(out,'aishi-map-face.png')});
 await page.screenshot({path:path.join(out,'aishi-installed-runtime.png')});
 const report={firstFrame,idle,frames,stopped,arrival,errors,failures};fs.writeFileSync(path.join(out,'player-report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));await browser.close();if(errors.length||failures.length)process.exitCode=1;
}main().catch(e=>{console.error(e);process.exitCode=1;});
