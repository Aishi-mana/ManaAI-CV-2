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


const load=loader(),camera=load('src/core/sceneCamera.ts'),doors=load('src/core/manaversePassage.ts').manaverseDoorways,movement=load('src/core/manaverseMovement.ts');
test('all doorway arrivals frame their exact destination at every supported zoom and viewport size',()=>{
 for(const [a,at,b,bt] of doors)for(const [area,point] of [[a,at],[b,bt]])for(const zoom of [.5,1,1.5,2])for(const [width,height] of [[360,400],[600,460],[1200,600]]){
  let left=137,top=219;const sw=1440*zoom,sh=960*zoom;
  const viewport={clientWidth:width,clientHeight:height,clientLeft:2,clientTop:2,getBoundingClientRect:()=>({left:100,top:80}),get scrollLeft(){return left;},set scrollLeft(v){left=Math.max(0,Math.min(sw-width,v));},get scrollTop(){return top;},set scrollTop(v){top=Math.max(0,Math.min(sh-height,v));}};
  const stage={getBoundingClientRect:()=>({left:102-left,top:82-top,width:sw,height:sh})};camera.frameScenePoint(viewport,stage,point);
  const px=point.x/100*sw-left,py=point.y/100*sh-top;
  assert.ok(px>=-1&&px<=width+1,area+' horizontal arrival hidden');assert.ok(py>=-1&&py<=height+1,area+' vertical arrival hidden');
  const previous=[left,top];camera.frameScenePoint(viewport,stage,point);assert.ok(Math.abs(left-previous[0])<.001&&Math.abs(top-previous[1])<.001,'framing must not drift with nested offsets');
 }
});
test('hidden previous scenes never win destination lookup',()=>{
 const scene={id:'new'};let selector;const root={querySelectorAll:s=>{selector=s;return [{querySelector:()=>null},{querySelector:()=>scene}];}};
 assert.equal(camera.visibleScene(root),scene);assert.ok(selector.includes(':not([hidden])'));assert.equal(camera.visibleScene(null),undefined);
});

test('every doorway transfers in both directions when Aishi is already on its threshold, only after the movement finishes',()=>{
 let states,si,frames,chosen,area;
 const react={useEffect(){},useLayoutEffect(){},useRef:v=>({current:v}),useState:v=>{const i=si++;if(!(i in states))states[i]=typeof v==='function'?v():v;return [states[i],v=>states[i]=typeof v==='function'?v(states[i]):v];}};
 const jsx=(type,props)=>({type,props});const player=loader({react,'./PlayerWardrobeAppearance':{default:()=>null},'react/jsx-runtime':{jsx,jsxs:jsx},'react-dom':{createPortal:n=>n},'./SceneVoice':{useSceneLine:()=>undefined}},{document:{visibilityState:'visible'},window:{matchMedia:()=>({matches:true})},performance:{now:()=>0},requestAnimationFrame:fn=>{frames.push(fn);return frames.length;},cancelAnimationFrame(){},clearTimeout(){}})('src/components/useManaversePlayer.tsx');
 for(const [a,at,b,bt] of doors)for(const [from,exit,to,entry] of [[a,at,b,bt],[b,bt,a,at]]){
  states=[{area:from,point:exit,facing:1}];si=0;frames=[];chosen=undefined;area=from;
  const api=player.useManaversePlayer(area,a=>chosen=a,{},undefined,()=>{},()=>{});api.go(to);
  assert.equal(chosen,undefined,'map cannot change before arrival');assert.ok(frames.length,from+' -> '+to+' cannot use threshold');
  for(let i=0;frames.length&&i<200;i++)frames.shift()((i+1)*150);
  assert.equal(chosen,to);assert.equal(JSON.stringify(states[0].point),JSON.stringify(entry));assert.equal(states[0].area,to);
 }
});


test('shared friend speech uses the visible speaker bounds instead of a stale presence point',()=>{
 let effect,anchor,frame;
 const stage={getBoundingClientRect:()=>({left:100,top:50,right:1100,bottom:850,width:1000,height:800}),querySelector:selector=>{assert.match(selector,/data-character="luna"/);return {getBoundingClientRect:()=>({left:500,top:300,right:680,bottom:480,width:180,height:180})};}};
 const jsx=(type,props)=>({type,props});
 const Speech=loader({react:{useRef:()=>({current:null}),useState:()=>[undefined,value=>{anchor=typeof value==='function'?value(anchor):value;}],useLayoutEffect:fn=>effect=fn},'react/jsx-runtime':{jsx,jsxs:jsx},'react-dom':{createPortal:n=>n}},{requestAnimationFrame:fn=>{frame=fn;return 1;},cancelAnimationFrame(){}})('src/components/ActorSpeech.tsx').default;
 Speech({stage,speaker:'luna',line:'Let’s sketch.'});const cleanup=effect();
 assert.equal(anchor['--thought-x'],'49%');assert.equal(anchor['--thought-y'],'31.25%');assert.ok(frame);cleanup();
});

test('arrival camera reframes when a hidden or unloaded destination finishes sizing and respects manual pan',()=>{
 let observerCallback,observer,manualPlayer,si=0,ri=0;const effects=[],refs=[],states=[{area:'office',point:{x:55,y:88},facing:1}];
 let width=0,height=0;const viewport={scrollLeft:0,scrollTop:0,clientWidth:600,clientHeight:400,matches:()=>true,getBoundingClientRect:()=>({left:0,top:0})};
 const stage={parentElement:viewport,getBoundingClientRect:()=>({left:0,top:0,width,height})};states[1]=stage;
 const react={useEffect:fn=>effects.push(fn),useLayoutEffect(){},useState:v=>{const i=si++;return [states[i]??v,()=>{}];},useRef:v=>refs[ri++]??(refs[ri-1]={current:v})};const jsx=(type,props)=>({type,props});
 const api=loader({react,'./PlayerWardrobeAppearance':{default:()=>null},'react/jsx-runtime':{jsx,jsxs:jsx},'react-dom':{createPortal:n=>n},'./SceneVoice':{useSceneLine:()=>undefined}},{ResizeObserver:class{constructor(fn){observerCallback=fn;observer=this;}observe(){}disconnect(){this.closed=true;}},requestAnimationFrame:()=>1,cancelAnimationFrame(){}})('src/components/useManaversePlayer.tsx');
 manualPlayer=api.useManaversePlayer('office',()=>{},{},undefined,()=>{},()=>{});refs[0].current={querySelectorAll:()=>[{querySelector:()=>stage}]};
 const cleanup=effects.find(fn=>String(fn).includes('ResizeObserver'))();observerCallback();assert.equal(viewport.scrollTop,0);
 width=1500;height=1000;observerCallback();assert.equal(viewport.scrollTop,600);assert.equal(viewport.scrollLeft,525);
 manualPlayer.onPan();viewport.scrollLeft=123;viewport.scrollTop=234;observerCallback();assert.equal(viewport.scrollLeft,123);assert.equal(viewport.scrollTop,234);cleanup();assert.ok(observer.closed);
});


test('office chatter holds one slot through generation and display even when provider values change',async()=>{
 const effects=[],timers=new Map(),calls=[];let voice,resolve,id=0;
 const react={createContext:()=>({}),useContext:()=>voice,useEffect:fn=>effects.push(fn),useRef:v=>({current:v}),useState:()=>[undefined,()=>{}]};
 const mod=loader({react},{document:{visibilityState:'visible'},window:{setTimeout:fn=>{timers.set(++id,fn);return id;},clearTimeout:i=>timers.delete(i)},AbortController})('src/components/SceneVoice.ts');
 function start(speaker){voice={ready:true,speak:()=>{calls.push(speaker);return new Promise(r=>resolve=r);}};effects.length=0;mod.useSceneLine('Office activity',speaker,true);effects[0]();return effects[1]();}
 const cleanup=start('orion');const blocked=start('nova');assert.deepEqual(calls,['orion']);
 resolve('Ready to work.');await new Promise(resolve=>setImmediate(resolve));start('atlas');assert.deepEqual(calls,['orion'],'display time still owns slot');
 [...timers.values()][0]();const next=start('iris');assert.deepEqual(calls,['orion','iris']);cleanup();blocked();next();
 const last=start('lyra');assert.deepEqual(calls,['orion','iris','lyra'],'leaving releases the slot');last();
});


test('shared speech fits above its character at every camera edge and hides when there is no headroom',()=>{
 const {placeSceneSpeech}=load('src/core/sceneSpeechLayout.ts');
 for(const width of [320,600,1200])for(const offset of [0,80]){
  const view={left:offset,top:50,right:offset+width,bottom:650};
  for(const x of [view.left,view.left+width/2,view.right-20]){
   const actor={left:x,right:x+60,top:300,bottom:450};const p=placeSceneSpeech(actor,view,220,110);
   assert.ok(p);assert.ok(p.left>=view.left);assert.ok(p.left+220<=view.right);assert.ok(p.top>=view.top);assert.ok(p.top+110<actor.top);assert.ok(p.tail>=12&&p.tail<=208);
  }
  assert.equal(placeSceneSpeech({left:100,right:150,top:80,bottom:230},view,220,110),undefined);
 }
});

test('one shared bubble follows the rendered speaker, suppresses competing bubbles and restores sources on exit',()=>{
 let effect,frame,speech,overlay;const actors={luna:{dataset:{character:'luna'},getBoundingClientRect:()=>({left:280,right:400,top:300,bottom:450})},mira:{dataset:{character:'mira'},getBoundingClientRect:()=>({left:400,right:500,top:320,bottom:450})}};
 const source=(speaker,text,kind)=>({isConnected:true,dataset:{speaker},className:kind,classList:{contains:()=>false},querySelector:()=>({textContent:text}),closest:()=>null});
 const sources=[source('mira','Look at this leaf.','scene-ambient-line'),source('luna','Let’s sketch together.','scene-conversation-line')];
 const viewport={clientWidth:600,clientHeight:500,getBoundingClientRect:()=>({left:100,top:100})};
 const stage={closest:()=>viewport,querySelectorAll:selector=>selector==='[data-character]'?Object.values(actors):sources};const root={current:{querySelector:()=>stage}};
 const react={useLayoutEffect:fn=>effect=fn,useRef:()=>({current:null}),useState:()=>[undefined,value=>speech=typeof value==='function'?value(speech):value]};const jsx=(type,props)=>({type,props});
 const View=loader({react,'react/jsx-runtime':{jsx,jsxs:jsx},'react-dom':{createPortal:n=>n}},{document:{body:{},querySelector:selector=>overlay&&selector.includes(overlay)?{}:null},window:{innerWidth:1000,innerHeight:800},getComputedStyle:()=>({display:'block'}),requestAnimationFrame:fn=>{frame=fn;return 1;},cancelAnimationFrame(){}})('src/components/SceneSpeechLayer.tsx').default;
 View({root,area:'luna-home'});const cleanup=effect();assert.equal(speech.text,'Let’s sketch together.');assert.ok(speech.top<300);assert.ok(sources.every(s=>s.dataset.sceneRelayed==='true'));
 actors.luna.getBoundingClientRect=()=>({left:360,right:480,top:350,bottom:500});frame();assert.equal(speech.left,310);assert.ok(speech.top<350);
 for(const dialog of ['.scene-interaction-overlay','.room-phone-overlay','[role="dialog"][aria-modal="true"]','.scene-chat-portal']){
  overlay=dialog;frame();assert.equal(speech,undefined,`${dialog} must keep ambient speech off the dialog`);
  assert.ok(sources.every(s=>s.dataset.sceneRelayed==='true'),'original bubbles stay suppressed behind the dialog');
  overlay=undefined;frame();assert.equal(speech.text,'Let’s sketch together.','speech resumes when the overlay closes');
 }
 cleanup();assert.ok(sources.every(s=>!s.dataset.sceneRelayed));
});

test('plant care approaches stand beside both home pots, including moved and mirrored plants, with a walking route',()=>{
 const room=load('src/core/companionRoom.ts');
 for(const objects of [room.ROOM_OBJECTS,room.livingFurnishings,room.arrangedRoom({plant:{dx:-80,dy:-50,mirrored:true}})]){
  const plant=objects.find(p=>p.id==='plant');const care=room.plantCareApproach(plant,objects),p=room.roomPoint(care.position);
  assert.ok(p.x<=plant.x-40||p.x>=plant.x+plant.width+40||p.y>=plant.footprint.bottom+60,'body cannot occupy pot: '+JSON.stringify({plant:plant.id,x:plant.x,y:plant.y,point:p}));
  assert.equal(care.facing,p.x<plant.x?1:-1);
  const start=room.roomPosition(400,470,objects);assert.ok(room.roomRoute(start,care.position,objects).length,'approach stays walkable');
 }
 const css=fs.readFileSync('src/styles.css','utf8');assert.doesNotMatch(css,/data-character="mana"[^\n]*width:19%/);
 const sizing=load('src/core/worldCharacterSizing.ts');assert.ok(sizing.worldCharacterWidth('mana')>=150,'Mana remains taller than her houseplant');
});


test('interactive chat portals above its actual actor, frames only once and disappears with its hidden source room',()=>{
 let position,effect,frame,hidden=false,frames=0,ri=0;const refs=[];
 const viewport={clientWidth:600,clientHeight:500,getBoundingClientRect:()=>({left:100,top:100})};
 const actor={getBoundingClientRect:()=>({left:350,right:500,top:400,bottom:550,width:150})};
 const stage={querySelector:()=>actor,closest:()=>viewport,getBoundingClientRect:()=>({left:100,top:100,width:900,height:800})};
 const pane={clientLeft:0,clientTop:0,getBoundingClientRect:()=>({left:80,top:50,right:750,bottom:700})};
 const marker={closest:s=>s==='[hidden]'?(hidden?{}:null):s==='.companion-room'?pane:stage};
 const react={useLayoutEffect:fn=>effect=fn,useRef:initial=>{const i=ri++;return refs[i]??(refs[i]={current:initial});},useState:()=>[position,next=>position=typeof next==='function'?next(position):next]};const jsx=(type,props)=>({type,props});
 const View=loader({react,'react/jsx-runtime':{jsx,jsxs:jsx},'react-dom':{createPortal:(node,target)=>({node,target})},'../core/sceneCamera':{frameScenePoint:()=>frames++}},{document:{body:{}},window:{innerWidth:1000,innerHeight:800},requestAnimationFrame:fn=>{frame=fn;return 1;},cancelAnimationFrame(){}})('src/components/SceneChatPortal.tsx').default;
 View({open:true,speaker:'mana',children:'chat controls'});refs[0].current=marker;refs[1].current={offsetHeight:150};const cleanup=effect();
 assert.equal(frames,1);assert.ok(position.top>=50&&position.top+50+150<actor.getBoundingClientRect().top);assert.equal(position.maxHeight,484);assert.equal(position.pane,pane);
 frame();assert.equal(frames,1,'ongoing chat does not fight manual panning');
 ri=0;const tree=View({open:true,speaker:'mana',children:'chat controls'});assert.equal(tree.props.children[1].node.props.children,'chat controls');
 assert.equal(tree.props.children[1].target,pane,'resident chat belongs to its Manaverse pane');hidden=true;frame();assert.equal(position,undefined,'hidden rooms cannot keep a portal alive');cleanup();
});


test('map scale observes the outer panel rather than movement-dependent controls or the remaining body height',()=>{
 let effect,resize,observed,closed=false;const values=new Map();const panel={clientHeight:900,style:{setProperty:(key,value)=>values.set(key,value),removeProperty:key=>values.delete(key)}};
 const Component=loader({react:{useLayoutEffect:fn=>effect=fn}},{ResizeObserver:class{constructor(fn){resize=fn;}observe(node){observed=node;}disconnect(){closed=true;}}})('src/components/SceneFrameSize.tsx').default;
 Component({root:{current:panel}});const cleanup=effect();assert.equal(observed,panel);assert.equal(values.get('--scene-frame-height'),'900px');
 resize();assert.equal(values.get('--scene-frame-height'),'900px','walking or controls cannot change map scale');panel.clientHeight=700;resize();assert.equal(values.get('--scene-frame-height'),'700px','actual panel resizing still works');cleanup();assert.ok(closed);assert.equal(values.has('--scene-frame-height'),false);
 const css=fs.readFileSync('src/styles.css','utf8');assert.match(css,/var\(--scene-frame-height, 100cqh\) - 82px/);assert.doesNotMatch(css,/manaverse-player-activity-controls \{ block-size:/);assert.match(css,/manaverse-activity-trigger-layer/);assert.match(css,/scrollbar-gutter: stable/);
});


test('scene sizing attaches after the parent DOM ref appears instead of leaving the map on dynamic container height',()=>{
 let effect,frame,resize,observed,closed=false;const values=new Map(),root={current:null};
 const panel={clientHeight:920,style:{setProperty:(k,v)=>values.set(k,v),removeProperty:k=>values.delete(k)}};
 const Component=loader({react:{useLayoutEffect:fn=>effect=fn}},{requestAnimationFrame:fn=>{frame=fn;return 1;},cancelAnimationFrame(){},ResizeObserver:class{constructor(fn){resize=fn;}observe(node){observed=node;}disconnect(){closed=true;}}})('src/components/SceneFrameSize.tsx').default;
 Component({root});const cleanup=effect();assert.equal(observed,undefined);assert.equal(typeof frame,'function');root.current=panel;frame();assert.equal(observed,panel);assert.equal(values.get('--scene-frame-height'),'920px');
 // In-map activity controls do not change the outer panel measurement.
 resize();assert.equal(values.get('--scene-frame-height'),'920px');cleanup();assert.ok(closed);assert.equal(values.size,0);
});


test('invitation popover accommodates the full cast and asks only the selected person and activity',()=>{
 let states=[undefined,'park',false],index=0,asked;const jsx=(type,props)=>({type,props});
 const Panel=loader({react:{useEffect(){},useId:()=>':invitation:',useRef:()=>({current:null}),useState:initial=>{const i=index++;return [states[i]??initial,value=>states[i]=value];}},'react/jsx-runtime':{jsx,jsxs:jsx,Fragment:'fragment'}})('src/components/AishiHangoutPanel.tsx').default;
 const props={nearby:['mana','luna','lyra','orion','atlas','iris','nova','edda','bram','tessa','mira'],message:'',ready:true,onInvite:(owner,kind)=>asked={owner,kind},onCancel(){}};
 function render(){index=0;const nodes=[];function visit(n){if(Array.isArray(n)){n.forEach(visit);return;}if(!n||typeof n!=='object')return;nodes.push(n);visit(n.props?.children);}visit(Panel(props));return nodes;}
 let nodes=render();const trigger=nodes.find(n=>n.props?.className?.includes('trigger'));assert.ok(trigger);assert.equal(trigger.props['aria-expanded'],false);trigger.props.onClick();nodes=render();assert.equal(nodes.filter(n=>typeof n.type==='function'&&n.props?.title==='Invite someone').length,1);assert.equal(asked,undefined,'opening a menu never submits an invitation');
 nodes.find(n=>n.type==='button'&&n.props.children==='Lyra').props.onClick();nodes=render();nodes.find(n=>n.type==='select').props.onChange({target:{value:'read'}});nodes=render();nodes.find(n=>n.type==='button'&&Array.isArray(n.props.children)&&n.props.children.join('')==='Ask Lyra').props.onClick();assert.deepEqual(asked,{owner:'lyra',kind:'read'});
 props.nearby=[];nodes=render();assert.ok(nodes.find(n=>n.props?.className?.includes('trigger')).props.disabled,'empty surroundings retain the same disabled toolbar button');
});
