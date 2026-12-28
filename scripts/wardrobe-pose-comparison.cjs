// Original/actual-export pairs for manual anatomy and pose review. No sprite edits.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),jobs=require('../docs/manaverse/wardrobe-runtime-jobs.json');
const key=process.argv[2],job=jobs[key];if(!job)throw new Error('Unknown wardrobe job');
const owner=job.owner??key,out=path.join(root,'work/town-events/wardrobe-expansion-v1');
require('node:child_process').execFileSync('python',[path.join(__dirname,'wardrobe-proportion-previews.py'),owner],{cwd:root});
const {Resvg}=require('../work/wardrobe-render-tools/node_modules/@resvg/resvg-js');
const dir=path.join(out,job.runtimeDirectory??key+'-outfit-2-runtime-v1');
const names=['idle','think','rest','play','walk-1','walk-3','walk-5','walk-8'];
let svg='<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2192"><rect width="2048" height="2192" fill="#b8c3cc"/>';
for(const [i,name]of names.entries())for(const original of [true,false]){
 const x=(i%2)*1024+(original?0:512),y=Math.floor(i/2)*548;
 const file=original?path.join(out,'proportion-reference-previews',owner+'-'+name+'.png'):path.join(dir,name+'.png');
 const size=original?443:512;
 svg+=`<g transform="translate(${x} ${y})"><image x="${original?34.5:0}" y="${original?60:0}" width="${size}" height="${size}" href="data:image/png;base64,${fs.readFileSync(file).toString('base64')}"/><path d="M0 495H512" stroke="#8c5c73"/><text x="256" y="535" text-anchor="middle" font-family="Arial" font-size="20">${owner} ${name} ${original?'original':(job.kind??'outfit')+' '+(job.outfit??2)}</text></g>`;
}
fs.writeFileSync(path.join(dir,'original-pose-comparison.png'),new Resvg(svg+'</svg>').render().asPng());
console.log('Rendered eight original/export pose pairs at unchanged world scale. Manual anatomy review required.');

if(job.kind==='swimsuit'){
 const assets=require('../src/core/wardrobeAssets.json');
 let comparison='<svg xmlns="http://www.w3.org/2000/svg" width="2560" height="2688"><rect width="2560" height="2688" fill="#b8c3cc"/>',review='<svg xmlns="http://www.w3.org/2000/svg" width="2560" height="1344"><rect width="2560" height="1344" fill="#b8c3cc"/>';
 for(let i=0;i<8;i++){
  const actual=fs.readFileSync(path.join(dir,`swim-${i+1}.png`));
  const tile=(bytes,x,y,label)=>`<g transform="translate(${x} ${y})"><image width="640" height="640" href="data:image/png;base64,${bytes.toString('base64')}"/><text x="320" y="665" text-anchor="middle" font-family="Arial" font-size="20">${label}</text></g>`;
  review+=tile(actual,(i%4)*640,Math.floor(i/4)*672,`swim-${i+1}`);
  for(const original of [true,false]){
   const bytes=original?fs.readFileSync(path.join(root,'public',assets[owner+':beach-default'].swim[i])):actual;
   comparison+=tile(bytes,(i%2)*1280+(original?0:640),Math.floor(i/2)*672,`swim-${i+1} ${original?'original':'export'}`);
  }
 }
 fs.writeFileSync(path.join(dir,'original-swim-comparison.png'),new Resvg(comparison+'</svg>').render().asPng());
 fs.writeFileSync(path.join(dir,'swim-runtime-review.png'),new Resvg(review+'</svg>').render().asPng());
}
