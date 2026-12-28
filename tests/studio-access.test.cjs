const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const ts=require('typescript');
const vm=require('node:vm');
const drawer=fs.readFileSync('src/components/SingingDrawer.tsx','utf8');
const app=fs.readFileSync('src/App.tsx','utf8');

function render(fragment,context){
 const js=ts.transpileModule('const result='+fragment,{compilerOptions:{
  jsx:ts.JsxEmit.React,target:ts.ScriptTarget.ES2022
 }}).outputText;
 return vm.runInNewContext(js+';result',{...context,React:{
  createElement:(tag,props,...children)=>({tag,props,children})
 }});
}

test('Songs remains reachable during background and Studio activity',()=>{
 const button=app.match(/<button [^\n]*?>Songs<\/button>/)?.[0];
 assert.ok(button);
 const lastActivityAt={current:0};
 let opened=false;
 const {props}=render(button,{busy:true,reflecting:true,autoOutfitRunning:true,
  lastActivityAt,setShowSinging:value=>{opened=value}});
 assert.ok(!props.disabled);
 props.onClick();
 assert.ok(opened);
});

test('background work leaves the player available and blocks creation until idle',()=>{
 const nav=drawer.match(/<nav className="studio-navigation".*?<\/nav>/)?.[0];
 assert.ok(nav);
 function tools(externalBusy,blocked){
  const {children}=render(nav,{p:{externalBusy},blocked,selected:{},tab:'player'});
  return children[0].filter(b=>!b.props.disabled).map(b=>b.children[0]);
 }
 assert.deepEqual(Array.from(tools(true,false)),['Song Player']);
 assert.ok(tools(false,false).includes('Original Song'));
 assert.equal(tools(false,true).length,0);
});
