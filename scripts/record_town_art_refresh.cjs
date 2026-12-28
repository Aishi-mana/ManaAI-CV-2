const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),read=file=>JSON.parse(fs.readFileSync(path.join(root,file),'utf8'));
const overrides=read('docs/manaverse/town-art-overrides.json'),redirects=read('src/core/townArtManifest.json');
const primaryJobs=read('work/town-events/town-art-results.json').map(job=>({...job,...overrides[job.id]}));
const targets=new Set(Object.values(redirects));
for(let frame=1;frame<=8;frame++)targets.add(`./companion-room/cel/workforce/office-coffee-walk-${frame}-v5.webp`);
for(const id of ['git-coffee','office-coffee','gem','banan']){
 for(const file of fs.readdirSync(path.join(root,'public/companion-room/workforce')))if(file.startsWith(id+'-')&&file.endsWith('-cel-v3.webp'))targets.add('./companion-room/workforce/'+file);
 targets.add(`./companion-room/portraits/${id}-fullbody-cel-v3.webp`);
}
const assets=[...targets].sort().map(target=>({path:target,sha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'public',target))).digest('hex')}));
const manifest={version:1,method:'Built-in ImageGen reference edits, followed only by cropping, registration, padding, resizing and lossless WebP encoding.',style:'Clean cel-shaded anime game art: crisp dark outlines, flat local colors and hard-edged shadows.',primaryJobs,poseRefreshes:read('docs/manaverse/town-art-pose-refresh.json'),officeWalk:read('docs/manaverse/office-coffee-walk-art.json'),retained:['Four newest residents already use approved cel-v3 art.','Native SVG plants, seasonal decorations and keepsake icons already use flat outlined art.','Saved personal images and historical user-generated art remain unchanged.'],assets};
fs.writeFileSync(path.join(root,'docs/manaverse/town-art-refresh-manifest.json'),JSON.stringify(manifest,null,2)+'\n');
console.log(`Recorded ${primaryJobs.length} primary jobs and ${assets.length} verified active/retained assets.`);
