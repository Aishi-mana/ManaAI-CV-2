const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto'),{loader}=require('../scripts/manaverse-balance-audit.cjs');
const load=loader(),s=load('src/core/spriteTemplate.ts'),m=require('../docs/manaverse/aishi-full-template-v2.json');
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
test('Aishi preserves existing action files and the accepted walk source, sequence and timing',()=>{
 assert.deepEqual(m.slots,[...s.LUNA_SPRITE_TEMPLATE.slots]);
 for(const [pose,file] of Object.entries(m.assets))assert.equal(hash('public/'+file.slice(2)),m.metrics[pose].sha256,pose);
 for(const pose of m.slots.slice(0,12))assert.equal(s.chibiActionArt('aishi',pose),m.assets[pose]);
 assert.deepEqual(s.chibiWalkArt('aishi'),m.walk.frames);assert.equal(s.chibiWalkFrameMs('aishi'),120);
 assert.deepEqual(m.walk.sourceFrameOrder,[0,1,2,3,4,5,6,7]);
 assert.equal(hash('work/town-events/aishi-full-set-v2/corrected-source.png'),m.walk.sourceSha256);
 assert.equal(hash('work/town-events/aishi-full-set-v2/walk.gif'),m.walk.acceptedPreviewSha256);
 for(const pose of ['sleep','drag'])assert.match(m.metrics[pose].source,/aishi-actions-master-v15-preview-v1/);
 const {townArt}=load('src/core/townArt.ts'),{townActors}=load('src/core/townCharacters.ts');
 assert.equal(townArt(townActors.aishi.mapImage),m.assets.idle);
 assert.equal(s.chibiActionArt('aishi','tinker'),m.assets.work);
 assert.equal(load('src/core/characterProportions.ts').avatarProportions('aishi').visibleHeight,m.standingRestoration.worldHeight);
});

test('Aishi standing and map use the exact v15 source restoration, not the generated full-sheet idle',()=>{
 const source='work/town-events/aishi-standing-v15/aishi-standing.png';
 assert.equal(hash(source),m.standingRestoration.sourceSha256);
 assert.equal(hash('public/companion-room/aishi-standing-v15/approved-original.png'),hash(source));
 assert.equal(s.chibiActionArt('aishi','idle'),'./companion-room/aishi-standing-v15/aishi-idle.webp');
 assert.equal(s.chibiActionArt('aishi','blink'),'./companion-room/aishi-blink-v4/aishi-blink.webp');
 const {townArt}=load('src/core/townArt.ts');
 for(const alias of ['./companion-room/aishi-sprites.webp','./companion-room/aishi-template-v2/aishi-idle.webp'])assert.equal(townArt(alias),m.assets.idle);
 assert.equal(m.metrics.idle.source,source);
 assert.ok(m.standingRestoration.worldHeight>170&&m.standingRestoration.worldHeight<180,'preserves reviewed scale above ahoge-normalized 160');
});

test('matching blink retains the restored idle floor and whole-figure size',()=>{
 const registration=require('../work/town-events/aishi-blink-continuity-20261219/registration.json');
 const [l,t,r,b]=registration.bounds,[il,it,ir,ib]=registration.idleBounds;
 assert.equal(b,ib);assert.ok(Math.abs((b-t)-(ib-it))<=1);assert.ok(Math.abs((r-l)-(ir-il))<=2);
 assert.ok(Math.abs((l+r)-(il+ir))<=1);
 assert.equal(hash('public/'+registration.src.slice(2)),registration.sha256);
 assert.equal(hash('public/companion-room/aishi-standing-v15/aishi-idle.webp'),registration.idleSha256);
 const {townArt}=load('src/core/townArt.ts');
 assert.equal(townArt('./companion-room/aishi-template-v2/aishi-blink.webp'),registration.src);
 assert.equal(townArt('./companion-room/aishi-actions-v3/aishi-blink.webp'),registration.src);
});

test('corrected installation preserves standing and walk against independent restoration hashes',()=>{
 const original=require('../work/town-events/aishi-standing-restoration-v1/restoration.json');
 const installed=require('../docs/manaverse/aishi-corrected-assets-v3.json');
 assert.equal(hash('public/companion-room/aishi-standing-v15/aishi-idle.webp'),original.installedSha256);
 for(const [file,digest] of Object.entries(original.walkHashes))assert.equal(hash('public/companion-room/aishi-template-v2/'+file),digest);
 assert.equal(installed.walkFrameMs,120);
 for(let i=1;i<=8;i++)assert.equal(hash(`public/companion-room/aishi-swimming-v3/swim-${i}.png`),hash(`work/town-events/aishi-swimming-frame23-v3/swim-${i}.png`));
 assert.equal(load('src/core/aishiSwimming.ts').AISHI_SWIM_CANVAS_SCALE,512/443);
});
