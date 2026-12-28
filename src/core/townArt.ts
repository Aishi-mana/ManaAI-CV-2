import manifest from './townArtManifest.json';
import chibiManifest from './chibiArtManifest.json';

/** One rendering policy for bundled town art; saved/user-generated images are untouched. */
export function townArt(source:string):string;
export function townArt(source:string|undefined):string|undefined;
export function townArt(source:string|undefined){
 if(source===undefined)return undefined;
 const styled=(manifest as Record<string,string>)[source]??source;
 const chibi=chibiManifest as Record<string,string>;
 return chibi[source]??chibi[styled]??styled;
}
export function townArtCss(value:string){
 return value.replace(/url\((["']?)(\.\/companion-room\/[^)"']+)\1\)/g,(_all,_quote:string,source:string)=>`url("${townArt(source)}")`);
}
