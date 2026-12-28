const {test}=require('node:test'),assert=require('node:assert/strict');
const {loader}=require('../scripts/manaverse-balance-audit.cjs');
function fixture(){
 let focused,focusOptions,prevented=0,closed=0,state=0;
 const control=(id,extra={})=>({id,tabIndex:0,getClientRects:()=>[{}],getAttribute:()=>null,focus:options=>{focused=id;focusOptions=options;},...extra});
 const close=control('close'),original=control('original'),summary=control('purchases'),hidden=control('hidden',{getAttribute:()=> 'true'}),disabled=control('disabled',{tabIndex:-1});
 const doc={body:{},activeElement:summary};
 const panel={ownerDocument:doc,contains:()=>true,querySelectorAll:selector=>[close,original,hidden,disabled,...(selector.includes('summary')?[summary]:[])]};
 const jsx=(type,props)=>({type,props});
 const react={useRef:current=>({current}),useState:()=>[state++===0?{}:{left:0,top:0,width:500,height:400},()=>{}],useCallback:fn=>fn,useEffect(){},useLayoutEffect(){},useId:()=> 'dialog'};
 const Dialog=loader({react,'react-dom':{createPortal:node=>node},'react/jsx-runtime':{jsx,jsxs:jsx}},{document:doc})('src/components/SceneInteraction.tsx').SceneInteractionDialog;
 const tree=Dialog({title:'Shop',onClose:()=>closed++,children:'catalog'});
 function find(node){if(!node)return;if(node.props?.role==='dialog')return node;for(const child of [].concat(node.props?.children??[])){const found=find(child);if(found)return found;}}
 const node=find(tree);assert.ok(node);
 return {doc,close,summary,get focused(){return focused;},get focusOptions(){return focusOptions;},get prevented(){return prevented;},get closed(){return closed;},key:(key,shiftKey=false)=>node.props.onKeyDown({key,shiftKey,currentTarget:panel,preventDefault:()=>prevented++,stopPropagation(){}})};
}
test('actual scene dialog wraps forward from the saved-purchases disclosure',()=>{
 const f=fixture();f.key('Tab');assert.equal(f.focused,'close');assert.equal(f.prevented,1);
 assert.notEqual(f.focusOptions?.preventScroll,true,'native focus must reveal the wrapped control');
});
test('actual scene dialog wraps backward to disclosure and skips aria-hidden controls',()=>{
 const f=fixture();f.doc.activeElement=f.close;f.key('Tab',true);assert.equal(f.focused,'purchases');assert.equal(f.prevented,1);
 assert.notEqual(f.focusOptions?.preventScroll,true,'the offscreen disclosure must scroll into view');
});
test('scene Escape still closes and cancels native propagation',()=>{
 const f=fixture();f.key('Escape');assert.equal(f.closed,1);assert.equal(f.prevented,1);
});
