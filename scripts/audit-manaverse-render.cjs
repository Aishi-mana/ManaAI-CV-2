const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
function loader(mocks = {}, globals = {}) {
  const cache = new Map();
  function load(file) {
    file = path.resolve(file);
    if (cache.has(file)) return cache.get(file);
    if (file.endsWith(".json")) return JSON.parse(fs.readFileSync(file, "utf8"));
    const module = { exports: {} };
    cache.set(file, module.exports);
    const code = ts.transpileModule(fs.readFileSync(file, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2021, esModuleInterop: true, jsx: ts.JsxEmit.ReactJSX },
    }).outputText;
    const requireModule = (id) => {
      if (Object.hasOwn(mocks, id)) return mocks[id];
      if (id.startsWith(".")) {
        const resolved = path.resolve(path.dirname(file), id);
        return load(path.extname(resolved) ? resolved : fs.existsSync(resolved+".ts")?resolved+".ts":resolved+".tsx");
      }
      return require(id);
    };
    vm.runInNewContext(code, { module, exports: module.exports, require: requireModule,
      console, TextDecoder, TextEncoder, AbortSignal, AbortController, DOMException, ...globals }, { filename: file });
    return module.exports;
  }
  return load;
}





// Generate a file:// browser fixture, then inspect #audit-result.
const repoUrl=require('node:url').pathToFileURL(process.cwd()).href;
const React=require('react'),server=require('react-dom/server');const load=loader(),Gesture=load('src/components/CharacterGesture.tsx').default,Mana=load('src/components/ManaSprite.tsx').default,areas=Object.keys(load('src/components/ManaverseMap.tsx').manaversePlaces);
function geometry(area){if(['bedroom','living'].includes(area))return ['companion-room-scene','scene-viewport',900,'companion-room-mana living-visitor'];if(['street','square','district'].includes(area))return ['manaverse-street'+(area==='square'?' manaverse-square':''),'scene-viewport street-viewport',1440,'manaverse-street-actor'];if(area==='park')return ['manaverse-park-map','manaverse-park-view',2500,'manaverse-park-actor'];if(area==='community-garden')return ['district-interior community-garden-scene','scene-viewport garden-viewport',1440,'manaverse-street-actor garden-actor'];if(['library','lyra-room','luna-home'].includes(area))return ['district-interior resident-interior '+(area==='library'?'lyra-library':area==='lyra-room'?'lyra-upstairs':'luna-home-interior'),'scene-viewport',900,'companion-room-mana living-visitor'];if(area.endsWith('-home')||area.endsWith('-lane'))return ['district-interior workforce-scene'+(area.endsWith('-lane')?' workforce-lane':''),'scene-viewport',area.endsWith('-lane')?1440:900,'manaverse-street-actor home-visit-actor'];return ['district-interior district-interior-'+area,'interior-viewport'+(['office','cafe','meeting-room','office-hallway'].includes(area)?' interior-viewport-large':''),area==='office'?1355.2:area==='meeting-room'?960:1120,'interior-actor'];}
const panels=[];for(const width of [480,720,1100])for(const zoom of [.5,1,1.5,2])for(const area of areas){const [stage,viewport,base,actor]=geometry(area);const normal=server.renderToStaticMarkup(React.createElement(Gesture,{character:'mana',className:actor,style:{left:'70%',top:'70%'}},React.createElement(Mana,{visible:false})));const managed=server.renderToStaticMarkup(React.createElement(Gesture,{character:'mana',className:'manaverse-street-actor home-visit-actor',style:{left:'40%',top:'70%'}},React.createElement(Mana,{visible:false})));panels.push(`<section class="companion-room" data-area="${area}" data-width="${width}" data-zoom="${zoom}" data-base="${base}" style="width:${width}px;height:700px;--scene-frame-height:700px;--scene-zoom:${zoom}"><header class="drawer-head">${area}</header><div class="companion-room-body"><div class="${viewport}"><div class="${stage}" style="aspect-ratio:3/2">${normal}${managed}</div></div></div></section>`);}
const js=`window.addEventListener('load',()=>setTimeout(()=>{const rows=[...document.querySelectorAll('[data-area]')].map(root=>{const stage=root.querySelector('.companion-room-body').firstElementChild.firstElementChild,actors=stage.querySelectorAll('[data-character]');return {area:root.dataset.area,panel:root.clientWidth,zoom:Number(root.dataset.zoom),base:Number(root.dataset.base),stage:stage.getBoundingClientRect().width,normal:actors[0].getBoundingClientRect().width,managed:actors[1].getBoundingClientRect().width};});const failures=rows.filter(row=>Math.abs(row.normal-150*Math.min(1,(row.panel-40)/900)*row.zoom)>.1||Math.abs(row.normal-row.managed)>.1||Math.abs(row.stage-row.base*Math.min(1,(row.panel-40)/900)*row.zoom)>.1);document.getElementById('audit-result').textContent=JSON.stringify({passed:!failures.length,failures,rows});},1000));`;
fs.mkdirSync('work/town-events',{recursive:true});
require('esbuild').buildSync({stdin:{contents:`import React from 'react';import {createRoot} from 'react-dom/client';import SceneFrameSize from './src/components/SceneFrameSize';
for(const panel of document.querySelectorAll('[data-area]')){const mount=document.createElement('div');panel.append(mount);createRoot(mount).render(React.createElement(SceneFrameSize,{root:{current:panel}}));}`,resolveDir:process.cwd(),loader:'tsx'},bundle:true,format:'iife',outfile:'work/town-events/world-render-runtime.js'});
fs.writeFileSync('work/town-events/world-render-audit.html','<html><head><base href="'+repoUrl+'/public/"><link rel="stylesheet" href="'+repoUrl+'/src/styles.css"><style>*{animation:none!important;transition:none!important}body{margin:0}</style></head><body>'+panels.join('')+'<pre id="audit-result"></pre><script src="'+repoUrl+'/work/town-events/world-render-runtime.js"></script><script>'+js+'</script></body></html>');
