/** Browser layout audit of the shipped world CSS and actual sprite components. No user save is loaded. */
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{loader}=require('./manaverse-balance-audit.cjs');
const root=path.resolve(__dirname,'..'),out=path.join(root,'work/town-events/chibi-audit');fs.mkdirSync(out,{recursive:true});
const load=loader(),areas=Object.keys(load('src/components/ManaverseMap.tsx').manaversePlaces),{townActorIds}=load('src/core/townCharacters.ts');
function geometry(area){
 if(['bedroom','living'].includes(area))return ['companion-room-scene','scene-viewport',900,'companion-room-mana living-visitor'];
 if(['street','square','district'].includes(area))return ['manaverse-street'+(area==='square'?' manaverse-square':''),'scene-viewport street-viewport',1440,'manaverse-street-actor'];
 if(area==='park')return ['manaverse-park-map','manaverse-park-view',2500,'manaverse-street-actor manaverse-park-actor'];
 if(area==='community-garden')return ['district-interior community-garden-scene','scene-viewport garden-viewport',1440,'manaverse-street-actor garden-actor'];
 if(['library','lyra-room','luna-home'].includes(area))return ['district-interior resident-interior '+(area==='library'?'lyra-library':area==='lyra-room'?'lyra-upstairs':'luna-home-interior'),'scene-viewport',900,'companion-room-mana living-visitor'];
 if(area.endsWith('-home')||area.endsWith('-lane')||['git-coffee-room','office-coffee-room'].includes(area))return ['district-interior workforce-scene'+(area.endsWith('-lane')?' workforce-lane':''),'scene-viewport',area.endsWith('-lane')?1440:900,'manaverse-street-actor home-visit-actor workforce-actor'];
 return ['district-interior district-interior-'+area,'interior-viewport'+(['office','cafe','meeting-room','office-hallway'].includes(area)?' interior-viewport-large':''),area==='office'?1355.2:area==='meeting-room'?960:1120,'interior-actor'];
}
const entries=Object.fromEntries(areas.map(area=>[area,geometry(area)]));
require('esbuild').buildSync({stdin:{contents:`
import React from 'react';import {createRoot} from 'react-dom/client';import {flushSync} from 'react-dom';
import Gesture from './src/components/CharacterGesture';import Sprite from './src/components/TownActivitySprite';import Frame from './src/components/SceneFrameSize';import Pet from './src/components/OutdoorPetBot';import {worldCharacterWidth} from './src/core/worldCharacterSizing';import {townArtCss} from './src/core/townArt';
const geometry=${JSON.stringify(entries)},ids=${JSON.stringify(townActorIds.filter(id=>!['aishi','pet-bot'].includes(id)))};
const root=createRoot(document.getElementById('root'));
window.configure=({area='living',width=900,zoom=1,pose='idle',walking=false,visible=true})=>{const [stage,view,base,actor]=geometry[area];flushSync(()=>root.render(<section className="companion-room" style={{width,height:1000,'--scene-zoom':zoom,'--scene-fit-scale':Math.min(1,(width-40)/900)}}><div className="companion-room-body"><div className={view}><div className={stage} style={{aspectRatio:'4/3'}}>{ids.flatMap((id,n)=>[actor,'manaverse-street-actor home-visit-actor workforce-actor'].map((cls,route)=><Gesture key={id+route} character={id} asleep={pose==='sleep'} className={cls+(id==='mira'?' mira-actor':'')+(pose==='sleep'?' resident-in-bed':'')} style={{left:(15+n%4*23)+'%',top:(25+Math.floor(n/4)*23)+'%'}}><Sprite id={id} pose={pose} walking={walking} visible={visible} facing={1}/></Gesture>))}<div className="manaverse-player town-world-player" style={{left:'90%',top:'90%','--town-character-size':worldCharacterWidth('aishi')}} data-character="aishi"><div className="manaverse-player-sprite" style={{backgroundImage:townArtCss('url("./companion-room/aishi-sprites.webp")')}}/></div><Pet point={{x:10,y:90}} facing={1}/></div></div></div></section>));};
window.configure({});`,resolveDir:root,loader:'tsx'},bundle:true,format:'iife',outfile:path.join(out,'runtime.js')});
fs.writeFileSync(path.join(out,'index.html'),`<!doctype html><html><head><base href="${pathToFileURL(root+'/public/').href}"><link rel="stylesheet" href="${pathToFileURL(root+'/src/styles.css').href}"><style>body{margin:0}*{animation:none!important;transition:none!important}</style></head><body><div id="root"></div><script src="${pathToFileURL(out+'/runtime.js').href}"></script></body></html>`);
async function run(){
 const {chromium}=require(process.env.PLAYWRIGHT_PATH||'C:/Users/Admin/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
 const browser=await chromium.launch({channel:'chrome',headless:true}),page=await browser.newPage({viewport:{width:1600,height:1100}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(out+'/index.html').href);await page.waitForFunction(()=>window.configure);
 const rows=[],failures=[];const {worldCharacterWidth}=load('src/core/worldCharacterSizing.ts');
 for(const width of [480,900,1440])for(const zoom of [.5,1,1.5])for(const area of areas){
  await page.evaluate(c=>window.configure(c),{area,width,zoom});
  const row=await page.evaluate(()=>{const scene=document.querySelector('.companion-room-body').firstElementChild.firstElementChild;return {stage:scene.getBoundingClientRect().width,actors:[...scene.querySelectorAll('[data-character]')].map(el=>({id:el.dataset.character,width:parseFloat(getComputedStyle(el).width)}))};});
  const scale=Math.min(1,(width-40)/900)*zoom;
  if(Math.abs(row.stage-entries[area][2]*scale)>.15)failures.push({area,width,zoom,stage:row.stage,expected:entries[area][2]*scale});
  for(const actor of row.actors)if(Math.abs(actor.width-worldCharacterWidth(actor.id)*scale)>.15)failures.push({area,width,zoom,...actor,expected:worldCharacterWidth(actor.id)*scale});
  rows.push({area,width,zoom,...row});
 }
 const poseChecks=[];
 for(const area of areas)for(const pose of ['read','think','sketch','work','sleep','play','window','water']){
  await page.evaluate(c=>window.configure(c),{area,pose,width:900,zoom:1});
  const images=await page.evaluate(()=>[...document.querySelectorAll('[data-character]')].filter(el=>!['aishi','pet-bot'].includes(el.dataset.character)).map(el=>({id:el.dataset.character,width:parseFloat(getComputedStyle(el).width),src:el.querySelector('img')?.getAttribute('src')})));
  for(const actor of images){if(Math.abs(actor.width-worldCharacterWidth(actor.id)*860/900)>.15)failures.push({area,pose,...actor,error:'pose changed actor scale'});if(!actor.src||!fs.existsSync(path.join(root,'public',actor.src)))failures.push({area,pose,...actor,error:'missing pose file'});}
  poseChecks.push({area,pose,actors:images.length});
 }
 const animations=[];
 await page.emulateMedia({reducedMotion:'no-preference'});await page.evaluate(()=>window.configure({walking:true}));
 for(let n=0;n<10;n++){await page.waitForTimeout(90);animations.push(await page.evaluate(()=>[...document.querySelectorAll('[data-character]')].filter(el=>!['aishi','pet-bot'].includes(el.dataset.character)).map(el=>({id:el.dataset.character,src:el.querySelector('img')?.getAttribute('src'),walking:el.querySelector('img')?.dataset.walking}))));}
 for(const id of townActorIds.filter(id=>!['aishi','pet-bot'].includes(id))){const seen=animations.map(frame=>frame.find(a=>a.id===id));if(new Set(seen.map(a=>a.src)).size<2||seen.some(a=>a.walking!=='true'))failures.push({id,error:'walk did not advance'});}
 await page.emulateMedia({reducedMotion:'reduce'});await page.evaluate(()=>window.configure({walking:true}));await page.waitForTimeout(40);const frozen=await page.locator('#root').innerHTML();await page.waitForTimeout(250);if(frozen!==await page.locator('#root').innerHTML())failures.push({error:'reduced-motion walking changed frames'});
 await page.evaluate(()=>window.configure({area:'living',pose:'sketch'}));await page.waitForTimeout(50);await page.screenshot({path:path.join(out,'browser-sketch-review.png')});
 const report={maps:areas.length,characters:townActorIds.length,configurations:rows.length,measurements:rows.reduce((n,r)=>n+r.actors.length,0),errors,failures,poseChecks,rows,animations};fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));await browser.close();console.log(JSON.stringify({...report,rows:undefined,animations:undefined,poseChecks:undefined},null,2));if(errors.length||failures.length)process.exitCode=1;
}
run().catch(e=>{console.error(e);process.exitCode=1;});
