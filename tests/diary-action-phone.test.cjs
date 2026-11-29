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
 const before=JSON.stringify(entry),r=art.diaryArtworkRequest(entry);assert.equal(JSON.stringify(r.referenceCast),'["Mana","Atlas","Iris"]');assert.match(r.prompt,/planting strawberries alongside Atlas and Iris/);assert.match(r.prompt,/crouching or kneeling/);assert.match(r.prompt,/hands placing seedlings into soil/);assert.match(r.prompt,/discard their poses, lineup, room and framing/);assert.doesNotMatch(r.prompt,/Aishi|dog-tag|charcoal suit|JSON data/);assert.ok(r.prompt.length<1500);assert.equal(JSON.stringify(entry),before);
});
test('seated and moving activities get actual body directions while Mana keeps her current proportions',()=>{
 for(const [content,pose] of [['Luna and I sketched by the pond.',/Seated sketching/],['I read by the library window with Lyra.',/Seated reading/],['I walked around the square with Orion.',/mid-step/],['I watered my plants.',/tipping a watering can/]]){
  const r=art.diaryArtworkRequest({content,mood:'calm'});assert.match(r.prompt,pose);assert.match(r.prompt,/Preserve Mana's current avatar/);assert.match(r.prompt,/compact stylized proportions/);assert.ok(r.prompt.length<1500);
 }
});
test('long entries and escape-heavy text retain a bounded action request without changing diary data',()=>{
 const r=art.diaryArtworkRequest({content:'I remembered a game. '+('Quiet thoughts. '.repeat(100))+'I planted carrots in the community garden with Atlas and Iris.',mood:'calm'});assert.match(r.prompt,/planted carrots/);assert.equal(JSON.stringify(r.referenceCast),'["Mana","Atlas","Iris"]');
 assert.ok(art.diaryArtworkRequest({content:String.fromCharCode(1).repeat(10000),mood:'happy'}).prompt.length<1500);
});
test('phone head portraits keep original asset identities and adapt to natural image dimensions',()=>{
 const jsx=(type,props)=>({type,props}),states=[];const ui=loader({react:{useState:v=>[v,x=>states.push(x)]},'react/jsx-runtime':{jsx,jsxs:jsx}})('src/components/PhonePortrait.tsx');
 const cast=load('src/core/townCharacters.ts');for(const id of cast.townActorIds){const node=ui.default({character:id});assert.equal(node.props.className,'phone-head-portrait');const img=node.props.children;assert.equal(img.props.src,cast.townActors[id].portrait);assert.equal(img.props.draggable,false);if(id!=='pet-bot')assert.ok(parseFloat(img.props.style.width)>160,'must enlarge the head instead of fitting the full body');img.props.onLoad({currentTarget:{naturalWidth:1024,naturalHeight:1536}});assert.equal(states[states.length-1],1.5);}
 const css=fs.readFileSync('src/styles.css','utf8');assert.match(css,/span:not\(\.phone-head-portrait\):not\(\.room-phone-new\)/);assert.ok(css.includes('overflow: hidden; border-radius: 50%'));
});

test('activity reposing explicitly preserves Mana anatomy and never treats proportions as disposable reference framing',()=>{
 const r=art.diaryArtworkRequest(entry);assert.match(r.prompt,/identity, clothing AND body proportions/);assert.match(r.prompt,/Keep her head size and short limb lengths even when kneeling/);assert.match(r.prompt,/do not lengthen her body to match the guests/);assert.match(r.prompt,/planting strawberries alongside Atlas and Iris/);assert.ok(r.prompt.length<1500);
 const expanded=load('src/core/imageGeneration.ts').qwenArtworkPrompt(r.prompt,true,'avatar',r.referenceCast);assert.match(expanded,/do not harmonize their anatomy/);assert.match(expanded,/joint angles, not head size or limb lengths/);assert.doesNotMatch(expanded,/panels provide identity, not/);
});
test('mixed cast reference gives Mana a larger primary panel without stretching or cropping anyone',async()=>{
 const draws=[],labels=[];class Img{constructor(){this.naturalWidth=1024;this.naturalHeight=1536;}async decode(){}}
 const module=loader({}, {Image:Img,document:{createElement:()=>({getContext:()=>({fillRect(){},drawImage:(...args)=>draws.push(args),fillText:(...args)=>labels.push(args[0])}),toDataURL:()=> 'data:image/jpeg;base64,reference'})}})('src/core/diaryArtwork.ts');
 await module.prepareDiaryCastReference('current-avatar',['Mana','Atlas','Iris'],new AbortController().signal);
 assert.equal(draws.length,3);assert.equal(JSON.stringify(labels),'["Mana","Atlas","Iris"]');assert.ok(draws[0][7]>draws[1][7]);for(const draw of draws){assert.equal(draw[3],1024);assert.equal(draw[4],1536);assert.ok(Math.abs(draw[7]/draw[8]-1024/1536)<.0001);}
});
