throw new Error('Historical natural-proportion experiment. Use scripts/plan_chibi_template.cjs for the active chibi avatar standard.');
const fs=require('node:fs'),path=require('node:path'),{loader}=require('./manaverse-balance-audit.cjs');
const load=loader(),p=load('src/core/residentProfiles.ts'),{townArt}=load('src/core/townArt.ts'),{townPortraits}=load('src/core/townPortraits.ts'),{avatarProportions}=load('src/core/characterProportions.ts');
const root=path.resolve(__dirname,'../public'),folder=path.resolve(__dirname,'../work/town-events/age-art');fs.mkdirSync(folder,{recursive:true});
const disk=url=>path.join(root,townArt(url).replace(/^\.\//,''));
const exists=url=>fs.existsSync(disk(url));
const jobs=[];
for(const id of p.allResidentIds){
 const profile=p.residentProfiles[id],mobile=p.mobileResidentIds.includes(id),newer=p.newWorkforceIds.includes(id);
 const prefix=mobile?p.residentArtRoot(id)+'/'+id:'./companion-room/'+id;
 const file=pose=>`${prefix}-${pose}${newer?'-cel-v3':''}.webp`;
 const idle=profile.avatar,art=pose=>exists(file(pose))?file(pose):idle;
 const read=id==='luna'?'./companion-room/luna-write.webp':art('read');
 const sketch=id==='luna'?'./companion-room/luna-sketch.webp':id==='mira'?art('sketch'):art('think');
 const walk1=mobile?art('walk-1'):profile.step,walk2=mobile?art('walk-2'):profile.step;
 const frames=[idle,profile.blink,read,art('think'),walk1,newer?art('walk-2'):idle,newer?art('walk-3'):walk2,newer?art('walk-4'):idle,art('sleep'),profile.drag,sketch,id==='luna'?'./companion-room/luna-window.webp':idle,art('wave'),id==='mira'?art('leaf'):idle,id==='mira'?art('rest'):idle,id==='lyra'?'./companion-room/lyra-bottle.webp':idle];
 const aliases={};const bind=(url,cell)=>{if(exists(url))aliases[url]=cell;};
 bind(idle,0);bind(profile.blink,1);bind(profile.step,4);bind(profile.drag,9);
 for(const [pose,cell] of Object.entries({idle:0,blink:1,read:2,think:3,'walk-1':4,'walk-2':newer?5:6,'walk-3':6,'walk-4':7,sleep:8,drag:9,sketch:10,window:11,wave:12,leaf:13,rest:14,bottle:15}))bind(file(pose),cell);
 if(id==='luna'){bind('./companion-room/luna-write.webp',10);bind('./companion-room/luna-passing.webp',5);}
 if(id==='lyra')bind('./companion-room/lyra-visitor.webp',0);
 jobs.push({id,kind:'resident',cols:4,rows:4,frames:frames.map(disk),aliases,age:avatarProportions(id),identity:townPortraits[id].look,portrait:disk(townPortraits[id].path),reference:path.join(folder,id+'-reference.png')});
}
for(const [id,poses] of [
 ['mana-movement',['idle_1','idle_2','idle_3','idle_4','idle_5','idle_6','idle_7','idle_8','walk_1','walk_2','walk_3','idle_1']],
 ['mana-activities',['read_1','read_2','read_3','think_1','think_2','think_3','play_1','play_2','play_3','window_1','window_2','window_3']],
 ['mana-care',['water_1','water_2','water_3','sleep_1','sleep_2','sleep_3','drag_1','drag_2','drag_3','drag_4','drag_5','drag_6']],
])jobs.push({id,kind:'mana',cols:4,rows:3,frames:poses.map(pose=>disk(`./companion-room/mana_${pose}.webp`)),poses,age:avatarProportions('mana'),identity:'Mana, silver-white hair, blue eyes, black cat-ear cyan headphones, white/black tech hoodie, black shorts, white and black socks, white sneakers',portrait:disk(townPortraits.mira.path),reference:path.join(folder,id+'-reference.png')});
jobs.push({id:'aishi',kind:'player',cols:2,rows:2,frames:[0,1,2,3].map(cell=>({sheet:disk('./companion-room/aishi-sprites.webp'),cell,cols:2,rows:2})),age:avatarProportions('aishi'),identity:townPortraits.aishi.look,portrait:disk(townPortraits.aishi.path),reference:path.join(folder,'aishi-reference.png')});
jobs.push({id:'office-walk',kind:'walk',cols:3,rows:3,frames:[disk(p.residentProfiles['office-coffee'].avatar),...Array.from({length:8},(_,i)=>disk(`./companion-room/cel/workforce/office-coffee-walk-${i+1}-v5.webp`))],age:avatarProportions('office-coffee'),identity:townPortraits['office-coffee'].look,portrait:disk(townPortraits['office-coffee'].path),reference:path.join(folder,'office-walk-reference.png')});
for(const j of jobs){
 const anatomy=j.age.stage==='adult'?'FULLY GROWN ADULT anatomy, approximately 6.5 heads tall. Head about 15% of standing height, natural adult shoulders and torso, legs about half the full height, adult face. No chibi or toddler-sized limbs.':j.age.stage==='young-child'?'SEVEN-TO-EIGHT-YEAR-OLD child anatomy, approximately 4.5 heads tall. Head about 22% of standing height, round child face, small shoulders, short child torso and limbs. A school-age child, not a toddler or adult.':'NINE-TO-TEN-YEAR-OLD child anatomy, approximately 5 heads tall. Head about 20% of standing height, child face and narrow shoulders, slightly longer legs than a 7-year-old while still clearly a child. No adult build or toddler chibi anatomy.';
 j.prompt=`Change the body PROPORTIONS throughout the FIRST reference sheet to match age. ${anatomy} An anatomical redraw, not just scaling the small old body. Identity: ${j.identity}. Keep clean cel-shaded anime art, crisp dark outlines, flat colors and hard-edged shadows. SECOND reference supplies full-body identity and age anatomy (for Mana, the second girl is ONLY an age/body guide; keep Mana's own face, hair, headphones and outfit). Preserve EVERY cell's EXACT activity, pose, gaze, props, clothing colors, leg identity, feet direction and hands from FIRST reference. Keep exact ${j.cols} columns by ${j.rows} rows, equal square cells, one complete uncropped figure per cell with generous gutters. Standing frames share body height and baseline; every pose including sleep and seated poses shares head size. Retain all different original actions, not a repeated portrait lineup. Do NOT add windows, furniture, new props, captions, text, emotes or symbols. Do not swap leading legs or repeat the same leading foot in opposite contacts. Watering spouts keep the original side. Keep fully clothed. True transparent background, no ground, shadow or aura.`;
}
fs.writeFileSync(path.join(folder,'jobs.json'),JSON.stringify(jobs,null,2));console.log(`${jobs.length} age-proportion reference sheets planned.`);
