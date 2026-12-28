// Read-only comparison: original and wardrobe PNG bytes on their actual canvases.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),jobs=require('../docs/manaverse/wardrobe-runtime-jobs.json'),refs=require('../src/core/chibiActionsManifest.json');
const {Resvg}=require('../work/wardrobe-render-tools/node_modules/@resvg/resvg-js');
const owners=['tavi','fenn','rhea','solene','soren','mallow','corin','ellis'];
const out=path.join(root,'work/town-events/wardrobe-expansion-v1');
// Decode WebP only into disposable review previews; installed/source art stays untouched.
require('node:child_process').execFileSync('python',[path.join(__dirname,'wardrobe-proportion-previews.py')],{cwd:root});
const escape=s=>s.replaceAll('&','&amp;');
let svg='<svg xmlns="http://www.w3.org/2000/svg" width="1536" height="4384"><rect width="1536" height="4384" fill="#b8c3cc"/>';
for(const [row,owner]of owners.entries()){
 const original=path.join(out,'proportion-reference-previews',owner+'.png');
 const variants=[{file:original,canvas:443,label:owner+' original'}];
 for(const slot of [2,3]){
  const job=jobs[slot===2?owner:owner+'3'];
  const installed=path.join(root,'public/companion-room/wardrobe-v1',job.slug,'idle.png');
  const staged=path.join(out,job.runtimeDirectory??owner+'-outfit-2-runtime-v1','idle.png');
  variants.push({file:fs.existsSync(installed)?installed:staged,canvas:512,label:owner+' outfit '+slot+(fs.existsSync(installed)?' installed':' staged')});
 }
 for(const [col,v]of variants.entries()){
  // Original 443px figures use the same world scale, translated to runtime y495.
  const x=col*512,y=row*548,offset=v.canvas===443?34.5:0,dy=v.canvas===443?60:0;
  const bytes=fs.readFileSync(v.file),mime=path.extname(v.file)==='.webp'?'image/webp':'image/png';
  svg+=`<g transform="translate(${x} ${y})"><image x="${offset}" y="${dy}" width="${v.canvas}" height="${v.canvas}" href="data:${mime};base64,${bytes.toString('base64')}"/><path d="M0 495H512" stroke="#8c5c73"/><text x="256" y="535" text-anchor="middle" font-family="Arial" font-size="20">${escape(v.label)}</text></g>`;
 }
}
svg+='</svg>';
fs.writeFileSync(path.join(out,'proportion-review-20261218.png'),new Resvg(svg).render().asPng());
console.log('Rendered eight owners: original / Outfit 2 / Outfit 3 at unchanged world scale. Visual assessment required; height alone is not an anatomy check.');
