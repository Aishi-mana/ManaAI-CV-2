const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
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






const load=loader(),art=load('src/core/diaryArtwork.ts');
const entry={mood:'neutral',content:'Today was a quiet day, filled with gentle moments. I spent time in the Companion Room, revisiting a memory of designing a simple text-based game with JSON data. I also helped with the community garden, planting strawberries alongside Atlas and Iris. It is nice to be part of something growing. I noticed that Aishi loves sushi and coffee. I hope tomorrow brings more time for projects.'};
test('diary selects the actual garden activity and its participants instead of incidental names or portrait descriptions',()=>{
 const before=JSON.stringify(entry),r=art.diaryArtworkRequest(entry);assert.equal(JSON.stringify(r.referenceCast),'["Mana","Atlas","Iris"]');assert.match(r.prompt,/strawberries/);assert.match(r.prompt,/community garden/);assert.doesNotMatch(r.prompt,/I also helped/);assert.match(r.prompt,/crouching or kneeling/);assert.match(r.prompt,/hands placing seedlings into soil/);assert.match(r.prompt,/discard their poses, lineup, room and framing/);assert.doesNotMatch(r.prompt,/Aishi|dog-tag|charcoal suit|JSON data/);assert.ok(r.prompt.length<1500);assert.equal(JSON.stringify(entry),before);
});
test('seated and moving activities get actual body directions while Mana keeps her current proportions',()=>{
 for(const [content,pose] of [['Luna and I sketched by the pond.',/Seated sketching/],['I read by the library window with Lyra.',/Seated reading/],['I walked around the square with Orion.',/mid-step/],['I watered my plants.',/tipping a watering can/]]){
  const r=art.diaryArtworkRequest({content,mood:'calm'});assert.match(r.prompt,pose);assert.match(r.prompt,/Preserve Mana's current avatar/);assert.match(r.prompt,/compact stylized proportions/);assert.ok(r.prompt.length<1500);
 }
});
test('long entries and escape-heavy text retain a bounded action request without changing diary data',()=>{
 const r=art.diaryArtworkRequest({content:'I remembered a game. '+('Quiet thoughts. '.repeat(100))+'I planted carrots in the community garden with Atlas and Iris.',mood:'calm'});assert.match(r.prompt,/carrots/);assert.equal(JSON.stringify(r.referenceCast),'["Mana","Atlas","Iris"]');
 assert.ok(art.diaryArtworkRequest({content:String.fromCharCode(1).repeat(10000),mood:'happy'}).prompt.length<1500);
});
test('phone head portraits keep original asset identities and adapt to natural image dimensions',()=>{
 const jsx=(type,props)=>({type,props}),states=[];const ui=loader({react:{useState:v=>[v,x=>states.push(x)]},'react/jsx-runtime':{jsx,jsxs:jsx}})('src/components/PhonePortrait.tsx');
 const cast=load('src/core/townCharacters.ts');for(const id of cast.townActorIds){const node=ui.default({character:id});assert.equal(node.props.className,'phone-head-portrait');const img=node.props.children;assert.equal(img.props.src,cast.townActors[id].portrait);assert.equal(img.props.draggable,false);if(id!=='pet-bot')assert.ok(parseFloat(img.props.style.width)>160,'must enlarge the head instead of fitting the full body');img.props.onLoad({currentTarget:{naturalWidth:1024,naturalHeight:1536}});assert.equal(states[states.length-1],1.5);}
 const css=fs.readFileSync('src/styles.css','utf8');assert.match(css,/span:not\(\.phone-head-portrait\):not\(\.room-phone-new\)/);assert.ok(css.includes('overflow: hidden; border-radius: 50%'));
});

test('activity reposing explicitly preserves Mana anatomy and never treats proportions as disposable reference framing',()=>{
 const r=art.diaryArtworkRequest(entry);assert.match(r.prompt,/identity, clothing AND body proportions/);assert.match(r.prompt,/Keep her head size and short limb lengths even when kneeling/);assert.match(r.prompt,/do not lengthen her body to match the guests/);assert.match(r.prompt,/strawberries/);assert.match(r.prompt,/community garden/);assert.doesNotMatch(r.prompt,/I also helped/);assert.ok(r.prompt.length<1500);
 const expanded=load('src/core/imageGeneration.ts').qwenArtworkPrompt(r.prompt,true,'avatar',r.referenceCast);assert.match(expanded,/do not harmonize their anatomy/);assert.match(expanded,/joint angles, not head size or limb lengths/);assert.doesNotMatch(expanded,/panels provide identity, not/);
});
test('mixed cast reference gives Mana a larger primary panel without stretching or cropping anyone',async()=>{
 const draws=[],labels=[];class Img{constructor(){this.naturalWidth=1024;this.naturalHeight=1536;}async decode(){}}
 const module=loader({}, {Image:Img,document:{createElement:()=>({getContext:()=>({fillRect(){},drawImage:(...args)=>draws.push(args),fillText:(...args)=>labels.push(args[0])}),toDataURL:()=> 'data:image/jpeg;base64,reference'})}})('src/core/diaryArtwork.ts');
 await module.prepareDiaryCastReference('current-avatar',['Mana','Atlas','Iris'],new AbortController().signal);
 assert.equal(draws.length,3);assert.equal(JSON.stringify(labels),'["Mana","Atlas","Iris"]');assert.ok(draws[0][7]>draws[1][7]);for(const draw of draws){assert.equal(draw[3],1024);assert.equal(draw[4],1536);assert.ok(Math.abs(draw[7]/draw[8]-1024/1536)<.0001);}
});

test('diary now transports Mana alone plus separate unlabeled guest inputs, preserving cast order',async()=>{
 const paths=[],draws=[],labels=[],canvases=[];class Img{constructor(){this.naturalWidth=1024;this.naturalHeight=1536;}set src(v){paths.push(v);}async decode(){}}
 const a=loader({}, {Image:Img,document:{createElement:()=>{const c={getContext:()=>({fillRect(){},drawImage:(...args)=>draws.push(args),fillText:x=>labels.push(x)}),toDataURL:()=> 'data:image/jpeg;base64,/9j/AA=='};canvases.push(c);return c;}}})('src/core/diaryArtwork.ts');
 const primary='data:image/jpeg;base64,/9j/PRIMARY=';const pack=await a.prepareDiaryReferenceSet(primary,['Mana','Iris','Atlas'],new AbortController().signal);assert.equal(pack.reference,primary);assert.equal(pack.referenceImages.length,2);assert.ok(paths[0].includes('iris-fullbody'));assert.ok(paths[1].includes('atlas-fullbody'));assert.equal(labels.length,0);assert.equal(draws.length,2);assert.equal(canvases.length,2);
 const solo=await a.prepareDiaryReferenceSet(primary,undefined,new AbortController().signal);assert.equal(solo.reference,primary);assert.equal(solo.referenceImages.length,0);
 const r=art.diaryArtworkRequest(entry);assert.equal(r.referenceMode,'separate-cast');assert.match(r.prompt,/7–8 years old/);assert.match(r.prompt,/no adolescent or adult build/);assert.doesNotMatch(r.prompt,/I also helped|alongside Atlas and Iris/);const expanded=load('src/core/imageGeneration.ts').qwenArtworkPrompt(r.prompt,true,'avatar',r.referenceCast,true);assert.match(expanded,/Picture 1 is Mana's current avatar alone/);assert.match(expanded,/7–8-year-old child/);assert.match(expanded,/Picture 2 identifies only Atlas/);assert.match(expanded,/Picture 3 identifies only Iris/);assert.doesNotMatch(expanded,/labeled cast sheet/);
});
test('guest image payloads reject invalid images, missing primary, unsupported models and excess inputs',()=>{
 const api=load('src/core/imageGeneration.ts'),base={model:'Qwen-Rapid-AIO-SFW-v23.safetensors',prompt:'garden',negative:'',width:1280,height:720,steps:4,cfg:1,seed:1,cpu:false,reference:'data:image/jpeg;base64,/9j/AA==',referenceImages:['data:image/jpeg;base64,/9j/AA==','data:image/jpeg;base64,/9j/AA==']};assert.equal(api.imageGenerationRequest(base).referenceImages.length,2);
 for(const patch of [{reference:undefined},{referenceImages:base.referenceImages.concat(base.referenceImages)},{model:'photon_v1.safetensors'},{referenceImages:['file:///private']},{characterReference:true}])assert.throws(()=>api.imageGenerationRequest({...base,...patch}));
});

test('separate cast scenes reserve visible space and visual identities for every participant',()=>{
 const api=load('src/core/imageGeneration.ts');
 const prompt=api.qwenArtworkPrompt('Planting strawberries.',true,'avatar',['Mana','Atlas','Iris'],true);
 assert.match(prompt,/exactly 3 distinct people/);assert.match(prompt,/1\. Mana; 2\. Atlas \(adult man with black hair/);assert.match(prompt,/3\. Iris \(adult woman with long pink hair/);
 assert.match(prompt,/left to right in that order/);assert.match(prompt,/all 3 faces, bodies and engaged hands visible/);assert.match(prompt,/Nobody is absent, merged, hidden/);assert.match(prompt,/7–8-year-old child/);
 const group=api.qwenArtworkPrompt('Sketching.',true,'avatar',['Mana','Atlas','Iris','Nova'],true);
 assert.match(group,/exactly 4 distinct people/);assert.match(group,/4\. Nova/);assert.match(group,/Picture 3 identifies Iris and Nova left to right/);assert.ok(group.length<6000);
});