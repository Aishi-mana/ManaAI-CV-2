const fs=require('node:fs'),path=require('node:path');
const {loader}=require('./manaverse-balance-audit.cjs');
const load=loader(),p=load('src/core/residentProfiles.ts'),portraits=load('src/core/townPortraits.ts').townPortraits;
const root=path.resolve(__dirname,'../public/companion-room');
const backgrounds=[
 'cartoon/roombg.webp','cartoon/lyra-library.webp','cartoon/lyra-upstairs.webp','cartoon/luna-home-family-v2.webp',
 ...['cafe-interior-wide','workshop-interior-smaller-furniture','workforce-office-main','workforce-meeting-room-remade','aishi-office','workforce-hallway','workforce-pantry','workforce-rest-area','town-hall-interior'].map(id=>`cartoon/${id}.webp`),
 ...['street','second-street','square','park-small-pond','community-garden','town-map-coffee-v3'].map(id=>`manaverse-${id}.webp`),
 ...['orion','atlas','iris','nova','gem','banan'].map(id=>`workforce/${id}-home.webp`),
 ...['edda','bram','tessa'].map(id=>`town-residents/${id}-home.webp`),
 'children/mira-home-v4.webp','workforce/coffee-living-v3.webp','workforce/git-coffee-room-v3.webp','workforce/office-coffee-room-v3.webp',
 'workforce/residential-lane.webp','workforce/coffee-lane-v2.webp','town-residents/garden-lane.webp',
];
const props=['desk','bed','beanie_bag','bookshelf','coffee_table','plant','photo_frame','top_shelf','window','mana_sign','rug','workforce-desk-bank','workforce-sofa'].map(id=>`cartoon/${id}.webp`).concat(['reading-pavilion.webp','town-christmas-tree.webp','cartoon/pet_bot.webp']);
const jobs=[];
for(const source of backgrounds)jobs.push({id:source,kind:'scene',source});
for(const source of props)jobs.push({id:source,kind:'object',source});
for(const id of [...p.originalWorkforceIds,...p.townServiceIds,'mira','luna','lyra']){
 const profile=p.residentProfiles[id];jobs.push({id,kind:'resident',source:profile.avatar.replace('./companion-room/',''),name:profile.name,identity:portraits[id].look});
 jobs.push({id:id+'-portrait',kind:'portrait',source:portraits[id].path.replace('./companion-room/','').replace(/^cel\//,''),name:profile.name,identity:portraits[id].look});
}
jobs.push({id:'aishi',kind:'player',source:'aishi-sprites.webp',identity:portraits.aishi.look});
jobs.push({id:'aishi-portrait',kind:'portrait',source:portraits.aishi.path.replace('./companion-room/','').replace(/^cel\//,''),identity:portraits.aishi.look});
for(const [id,poses] of [
 ['mana-movement',['idle_1','idle_2','idle_3','idle_4','idle_5','idle_6','idle_7','idle_8','walk_1','walk_2','walk_3','idle_1']],
 ['mana-activities',['read_1','read_2','read_3','think_1','think_2','think_3','play_1','play_2','play_3','window_1','window_2','window_3']],
 ['mana-care',['water_1','water_2','water_3','sleep_1','sleep_2','sleep_3','drag_1','drag_2','drag_3','drag_4','drag_5','drag_6']],
])jobs.push({id,kind:'mana',source:'mana_idle_1.webp',poses,identity:'Mana, seven-to-eight-year-old girl, long silver-white hair, blue eyes, black cat-ear headphones with cyan details, white-and-black tech hoodie, black shorts, white socks and white sneakers. Keep age, outfit and signature identity.'});
for(const job of jobs){if(!fs.existsSync(path.join(root,job.source)))throw Error(job.source);job.reference=path.join(root,job.source);}
fs.mkdirSync('work/town-events',{recursive:true});fs.writeFileSync('work/town-events/town-art-jobs.json',JSON.stringify(jobs,null,2));
console.log(JSON.stringify({count:jobs.length,counts:jobs.reduce((a,j)=>(a[j.kind]=(a[j.kind]??0)+1,a),{})}));
