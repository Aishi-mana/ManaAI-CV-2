const {test}=require('node:test');
const assert=require('node:assert/strict');
const {loader}=require('../scripts/manaverse-balance-audit.cjs');
function fixture(){
 const actor={dataset:{},getBoundingClientRect:()=>({left:100,width:60,height:100,bottom:200}),querySelector:()=>({getAttribute:()=>null})};
 const root={querySelector:s=>s.includes('manaverse-player')||s.includes('Interact with Luna')?actor:null};
 const replies=[];let stopped=0;
 const options={enabled:true,ready:true,busy:false,sheltering:false,timeZone:'Asia/Singapore',root:{current:root},lease:{current:undefined},hangout:undefined,setHangout:value=>options.hangout=value,area:'park',point:{x:50,y:80},walking:false,joining:false,context:()=>'',remoteAvailable:()=>true,ask:()=>new Promise(resolve=>replies.push(resolve)),stop:()=>stopped++,go(){},join(){},onComplete(){},ownerReady:()=>true};
 const react={useRef:current=>({current}),useState:value=>[value,()=>{}],useEffect(){}};
 const api=loader({react,'../core/companionRoom':{roomSleepNight:()=>false},'../core/eveningWindDown':{eveningWindDown:()=>undefined}},{document:{visibilityState:'visible',querySelector:s=>root.querySelector(s)},window:{setTimeout:()=>1,clearTimeout(){}}})('src/components/useAishiHangouts.ts').useAishiHangouts(options);
 return {api,options,replies,stopped:()=>stopped};
}
test('a nearby accepted AI reply cannot override newly busy or quiet resident',async()=>{
 const f=fixture(),pending=f.api.invite('luna','read');f.options.remoteAvailable=()=>false;
 f.replies[0]({accepted:true,text:'Let us read.'});await pending;
 assert.equal(f.options.hangout,undefined);assert.equal(f.options.lease.current,undefined);
});
test('overlapping offer acceptance and phone start cannot steal another request slot',()=>{
 const f=fixture(),other=new AbortController();f.options.lease.current=other;
 assert.equal(f.api.acceptOffer('luna','read','Come read.'),false);
 assert.equal(f.api.startPhoneHangout('luna','read','Come read.'),undefined);
 assert.equal(f.options.lease.current,other);assert.equal(other.signal.aborted,false);
 f.options.lease.current=undefined;f.options.remoteAvailable=()=>false;
 assert.equal(f.api.acceptOffer('luna','read','Come read.'),false);
});
test('opening a conversation or starting another player activity invalidates pending acceptance',async()=>{
 for(const interruption of ['chat','activity','walk']){
  const f=fixture(),pending=f.api.invite('luna','read');
  if(interruption==='chat'){const query=f.options.root.current.querySelector;f.options.root.current.querySelector=s=>s==='.scene-open-chat'?{}:query(s);}
  if(interruption==='activity')f.options.busy=true;
  if(interruption==='walk')f.options.walking=true;
  f.replies[0]({accepted:true,text:'Let us read.'});await pending;
  assert.equal(f.options.hangout,undefined,interruption);assert.equal(f.options.lease.current,undefined);
 }
});
test('cancel then immediately reinvite ignores old acceptance and preserves newer lease',async()=>{
 const f=fixture(),first=f.api.invite('luna','read');f.api.cancel();
 const second=f.api.invite('luna','read'),newer=f.options.lease.current;
 f.replies[0]({accepted:true,text:'Old acceptance.'});await first;
 assert.equal(f.options.lease.current,newer);assert.equal(f.options.hangout,undefined);
 f.replies[1]({accepted:false,text:'I would rather rest.'});await second;
 assert.equal(f.options.hangout,undefined);assert.equal(f.options.lease.current,undefined);
});
test('cancelling a travelling hangout stops its walk and releases the plan',()=>{
 const f=fixture();assert.equal(f.api.acceptOffer('luna','read','Come read.'),true);
 assert.equal(f.options.hangout.phase,'travelling');f.api.cancel();
 assert.equal(f.stopped(),1);assert.equal(f.options.hangout,undefined);
});
test('closing and reopening chat releases an ignored cancellation without unlocking a newer send',async()=>{
 let stateIndex=0;const states=['','Hello',false,''],refs=[],requests=[];let refIndex=0;
 const react={useState:initial=>{const index=stateIndex++;return [states[index]??initial,value=>states[index]=value];},useRef:initial=>refs[refIndex++]??(refs[refIndex-1]={current:initial}),useEffect(){}};
 const jsx=(_type,props)=>({type:_type,props});
 const Chat=loader({react,'react/jsx-runtime':{jsx,jsxs:jsx},'./SceneChatPortal':{default:()=>null},'./SceneVoice':{SCENE_BUBBLE_MS:6000}},{document:{visibilityState:'visible'},window:{}})('src/components/ManaRoomSpeech.tsx').default;
 function render(){stateIndex=0;refIndex=0;return Chat({open:true,ready:true,onClose(){},context:'At home.',anchor:{},onChat:(_text,_context,reply,signal)=>new Promise(resolve=>requests.push({reply,signal,resolve}))});}
 function find(node,type){if(!node||typeof node!=='object')return;if(node.type===type)return node;for(const child of [node.props?.children].flat(Infinity)){const found=find(child,type);if(found)return found;}}
 const submit=tree=>find(tree,'form').props.onSubmit({preventDefault(){}});
 let tree=render();submit(tree);assert.equal(requests.length,1);
 const bubble=find(tree,'form').props.children.find(child=>child?.props?.type==='button');bubble.props.onClick();assert.equal(requests[0].signal.aborted,true);
 tree=render();submit(tree);assert.equal(requests.length,2);
 await new Promise(resolve=>setImmediate(resolve));
 tree=render();submit(tree);assert.equal(requests.length,2,'old finally must not release the newer send');
 requests[0].reply('Stale answer');requests[0].resolve();await new Promise(resolve=>setImmediate(resolve));assert.notEqual(states[0],'Stale answer');
 requests[1].reply('Current answer');requests[1].resolve();await new Promise(resolve=>setImmediate(resolve));assert.equal(states[0],'Current answer');assert.equal(states[2],false);
});
