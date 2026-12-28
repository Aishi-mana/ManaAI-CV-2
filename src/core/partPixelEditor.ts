import {isRecord} from './validation';
import {validPartImageSource} from './partImageSource';
import {backgroundPixels} from './outfitPrototype';

export type PixelBlend='source-over'|'multiply'|'screen'|'overlay'|'darken'|'lighten';
export const pixelBlends:PixelBlend[]=['source-over','multiply','screen','overlay','darken','lighten'];
export type PixelLayer={id:string;name:string;image:string;mask?:string;visible:boolean;locked:boolean;opacity:number;blend:PixelBlend;x:number;y:number;rotation:number;scaleX:number;scaleY:number};
export type PixelFrame={x:number;y:number;scaleX:number;scaleY:number};
export type PartPixelDocument={version:1;width:number;height:number;layers:PixelLayer[];active:string;original:string;frame:PixelFrame};
export const identityPixelFrame=():PixelFrame=>({x:0,y:0,scaleX:1,scaleY:1});
export const pixelUid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const finite=(v:unknown,min:number,max:number)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
export function validPartPixelDocument(v:unknown):v is PartPixelDocument{
 if(!isRecord(v)||v.version!==1||!Number.isInteger(v.width)||!Number.isInteger(v.height)||!finite(v.width,1,2048)||!finite(v.height,1,2048)||!validPartImageSource(v.original)||!v.original||!isRecord(v.frame))return false;
 if(!finite(v.frame.x,-8192,8192)||!finite(v.frame.y,-8192,8192)||!finite(v.frame.scaleX,.001,100)||!finite(v.frame.scaleY,.001,100))return false;
 if(!Array.isArray(v.layers)||!v.layers.length||v.layers.length>12)return false;const ids=new Set();
 for(const l of v.layers){if(!isRecord(l)||typeof l.id!=='string'||!l.id.length||l.id.length>80||ids.has(l.id)||typeof l.name!=='string'||!l.name.length||l.name.length>80||!validPartImageSource(l.image)||!l.image||(l.mask!==undefined&&(!validPartImageSource(l.mask)||!l.mask))||typeof l.visible!=='boolean'||typeof l.locked!=='boolean'||!finite(l.opacity,0,1)||!pixelBlends.includes(l.blend as PixelBlend)||!finite(l.x,-8192,8192)||!finite(l.y,-8192,8192)||!finite(l.rotation,-180,180)||!finite(l.scaleX,.02,20)||!finite(l.scaleY,.02,20))return false;ids.add(l.id);}
 return ids.has(v.active)&&JSON.stringify(v).length<=24_000_000;
}
export function selectionBounds(mask:Uint8Array|Uint8ClampedArray,width:number,height:number){let left=width,top=height,right=-1,bottom=-1;for(let i=0;i<mask.length;i++)if(mask[i]){const x=i%width,y=Math.floor(i/width);left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}return right<0?undefined:{x:left,y:top,width:right-left+1,height:bottom-top+1};}
export function combinePixelSelection(current:Uint8Array|null,next:Uint8Array,mode:'replace'|'add'|'subtract'|'intersect'){
 if(!current||mode==='replace')return next;const out=new Uint8Array(next.length);for(let i=0;i<next.length;i++)out[i]=mode==='add'?Math.max(current[i],next[i]):mode==='subtract'?Math.max(0,current[i]-next[i]):Math.min(current[i],next[i]);return out;
}
export function contiguousPixelSelection(pixels:Uint8ClampedArray,width:number,height:number,x:number,y:number,tolerance:number){return backgroundPixels(pixels,width,height,{x:Math.max(0,Math.min(width-1,x)),y:Math.max(0,Math.min(height-1,y))},Math.max(0,Math.min(120,tolerance)));}
export function removeFaintPixels(data:Uint8ClampedArray,threshold:number,selection?:Uint8Array|null){const out=new Uint8ClampedArray(data);for(let i=0;i<out.length/4;i++)if((!selection||selection[i])&&out[i*4+3]<=threshold)out.fill(0,i*4,i*4+4);return out;}
export function removePixelSpecks(data:Uint8ClampedArray,width:number,height:number,maxArea:number,selection?:Uint8Array|null){
 const out=new Uint8ClampedArray(data),seen=new Uint8Array(width*height),queue=new Int32Array(width*height);
 for(let seed=0;seed<seen.length;seed++){if(seen[seed]||!data[seed*4+3])continue;let read=0,write=1;queue[0]=seed;seen[seed]=1;
  while(read<write){const i=queue[read++],x=i%width;for(const n of [x?i-1:-1,x<width-1?i+1:-1,i>=width?i-width:-1,i+width<seen.length?i+width:-1])if(n>=0&&!seen[n]&&data[n*4+3]){seen[n]=1;queue[write++]=n;}}
  if(write<=maxArea)for(let n=0;n<write;n++){const i=queue[n];if(!selection||selection[i])out.fill(0,i*4,i*4+4);}
 }return out;
}
export function adjustPixelColors(data:Uint8ClampedArray,brightness:number,contrast:number,saturation:number,selection?:Uint8Array|null){
 const out=new Uint8ClampedArray(data),c=contrast*2.55,f=(259*(c+255))/(255*(259-c));
 for(let i=0;i<out.length/4;i++){if(!data[i*4+3]||selection&&!selection[i])continue;const p=i*4,gray=.2126*data[p]+.7152*data[p+1]+.0722*data[p+2],mix=selection?selection[i]/255:1;for(let k=0;k<3;k++){const color=f*(gray+(data[p+k]-gray)*(1+saturation/100)-128)+128+brightness*2.55;out[p+k]=data[p+k]*(1-mix)+Math.max(0,Math.min(255,color))*mix;}}
 return out;
}
export function croppedPartAttachment(a:{x:number;y:number;width:number;height:number;angle?:number;flipX?:boolean;flipY?:boolean},frame:PixelFrame,oldWidth:number,oldHeight:number,width:number,height:number){
 const sx=a.width/oldWidth,sy=a.height/oldHeight,w=width*frame.scaleX*sx,h=height*frame.scaleY*sy,dx=(frame.x+width*frame.scaleX/2-oldWidth/2)*sx*(a.flipX?-1:1),dy=(frame.y+height*frame.scaleY/2-oldHeight/2)*sy*(a.flipY?-1:1),r=(a.angle??0)*Math.PI/180;
 return {...a,x:a.x+a.width/2+dx*Math.cos(r)-dy*Math.sin(r)-w/2,y:a.y+a.height/2+dx*Math.sin(r)+dy*Math.cos(r)-h/2,width:w,height:h};
}
export function pixelCanvas(width:number,height:number){if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>2048||height>2048)throw Error('Choose canvas dimensions from 1 to 2048 pixels.');const c=document.createElement('canvas');c.width=width;c.height=height;return c;}
const imageCache=new Map<string,HTMLImageElement>();let cachedPixels=0;
export async function decodePartImage(source:string){const known=imageCache.get(source);if(known)return known;const im=new Image();im.src=source;await im.decode();const loaded=imageCache.get(source);if(loaded)return loaded;if(im.naturalWidth>8192||im.naturalHeight>8192)throw Error('Image is too large.');const pixels=im.naturalWidth*im.naturalHeight;while(cachedPixels+pixels>16_000_000&&imageCache.size){const [key,old]=imageCache.entries().next().value!;cachedPixels-=old.naturalWidth*old.naturalHeight;imageCache.delete(key);}if(pixels<=16_000_000){imageCache.set(source,im);cachedPixels+=pixels;}return im;}
export function blankPixelLayer(width:number,height:number,name='Paint layer'):PixelLayer{return {id:pixelUid(),name,image:pixelCanvas(width,height).toDataURL('image/png'),visible:true,locked:false,opacity:1,blend:'source-over',x:0,y:0,rotation:0,scaleX:1,scaleY:1};}
export async function createPartPixelDocument(source:string){const im=await decodePartImage(source);const width=im.naturalWidth,height=im.naturalHeight,c=pixelCanvas(width,height);c.getContext('2d')!.drawImage(im,0,0);const layer={...blankPixelLayer(width,height,'Original artwork'),image:c.toDataURL('image/png')};return {version:1 as const,width,height,layers:[layer],active:layer.id,original:source,frame:identityPixelFrame()};}
export function pixelLayerTransform(ctx:CanvasRenderingContext2D,layer:PixelLayer,width:number,height:number){ctx.translate(layer.x+width/2,layer.y+height/2);ctx.rotate(layer.rotation*Math.PI/180);ctx.scale(layer.scaleX,layer.scaleY);ctx.translate(-width/2,-height/2);}
export function inversePixelLayerTransform(ctx:CanvasRenderingContext2D,layer:PixelLayer,width:number,height:number){const c=pixelCanvas(width,height),t=c.getContext('2d')!;pixelLayerTransform(t,layer,width,height);ctx.setTransform(t.getTransform().inverse());}
export async function partLayerCanvas(doc:PartPixelDocument,layer:PixelLayer,target:'image'|'mask'='image'){
 const c=pixelCanvas(doc.width,doc.height),ctx=c.getContext('2d')!;
 if(target==='mask'&&!layer.mask){ctx.fillStyle='white';ctx.fillRect(0,0,doc.width,doc.height);}else ctx.drawImage(await decodePartImage(target==='mask'?layer.mask!:layer.image),0,0,doc.width,doc.height);return c;
}
export async function compositePartDocument(doc:PartPixelDocument,override?:{id:string;image?:HTMLCanvasElement;mask?:HTMLCanvasElement}){
 const out=pixelCanvas(doc.width,doc.height),ctx=out.getContext('2d')!;
 for(const layer of doc.layers){if(!layer.visible)continue;const c=override?.id===layer.id&&override.image?override.image:await partLayerCanvas(doc,layer);
  let result=c;if(layer.mask||override?.id===layer.id&&override.mask){result=pixelCanvas(doc.width,doc.height);const r=result.getContext('2d')!;r.drawImage(c,0,0);r.globalCompositeOperation='destination-in';r.drawImage(override?.id===layer.id&&override.mask?override.mask:await partLayerCanvas(doc,layer,'mask'),0,0);}
  ctx.save();ctx.globalAlpha=layer.opacity;ctx.globalCompositeOperation=layer.blend;pixelLayerTransform(ctx,layer,doc.width,doc.height);ctx.drawImage(result,0,0);ctx.restore();
 }return out;
}
export function selectionMaskCanvas(mask:Uint8Array,width:number,height:number){const c=pixelCanvas(width,height),ctx=c.getContext('2d')!,data=ctx.createImageData(width,height);for(let i=0;i<mask.length;i++){data.data[i*4]=data.data[i*4+1]=data.data[i*4+2]=255;data.data[i*4+3]=mask[i];}ctx.putImageData(data,0,0);return c;}
/** Bake transforms into individual layers when changing the canvas, retaining masks and layer stack. */
export async function reframePartDocument(doc:PartPixelDocument,width:number,height:number,mode:'crop'|'resize'|'canvas',box?:{x:number;y:number;width:number;height:number}){
 const layers:PixelLayer[]=[],dx=mode==='canvas'?(width-doc.width)/2:-(box?.x??0),dy=mode==='canvas'?(height-doc.height)/2:-(box?.y??0);
 for(const layer of doc.layers){const render=async(target:'image'|'mask')=>{const src=await partLayerCanvas(doc,layer,target),placed=pixelCanvas(doc.width,doc.height),p=placed.getContext('2d')!;pixelLayerTransform(p,layer,doc.width,doc.height);p.drawImage(src,0,0);const out=pixelCanvas(width,height),c=out.getContext('2d')!;if(mode==='resize')c.drawImage(placed,0,0,width,height);else c.drawImage(placed,dx,dy);return out.toDataURL('image/png');};layers.push({...layer,image:await render('image'),...(layer.mask?{mask:await render('mask')}:{}),x:0,y:0,rotation:0,scaleX:1,scaleY:1});}
 const frame=mode==='resize'?{...doc.frame,scaleX:doc.frame.scaleX*doc.width/width,scaleY:doc.frame.scaleY*doc.height/height}:{...doc.frame,x:doc.frame.x-dx*doc.frame.scaleX,y:doc.frame.y-dy*doc.frame.scaleY};return {...doc,width,height,layers,frame};
}
