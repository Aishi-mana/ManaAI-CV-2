const frameNames=['idle','blink','think','wave','read','sketch','work','window','sleep','drag','rest','play',...Array.from({length:8},(_,i)=>'walk-'+(i+1))];
const swimNames=Array.from({length:8},(_,i)=>'swim-'+(i+1));
const isSwimsuit=item=>/:swimsuit-[1-9]\d*$/.test(item);
const frameNamesFor=item=>isSwimsuit(item)?[...frameNames,...swimNames]:frameNames;
function jobItem(job,key){
 const kind=job.kind??'outfit';
 if(!['outfit','swimsuit'].includes(kind))throw new Error('Unknown wardrobe kind');
 return (job.owner??key)+':'+kind+'-'+(job.outfit??2);
}
function validateStage(record, verification) {
 const names=frameNamesFor(record.item),count=names.length,swimming=isSwimsuit(record.item);
 if(verification.item!==record.item||verification.frames!==count||verification.canvas!==512||verification.walkFloor!==495||!Number.isFinite(verification.walkHeightSpread)||verification.walkHeightSpread>6||!verification.allCornersTransparent||!verification.noClippedFigures)throw new Error('Runtime checks required before installation');
 if(swimming&&[record,verification].some(r=>r.swimCanvas!==640||JSON.stringify(r.swimAnchor)!=='[440,220]'))throw new Error('Invalid swimming registration');
 if(record.frames.length!==count||new Set(record.frames.map(frame=>frame.name)).size!==count||names.some(name=>!record.frames.some(frame=>frame.name===name)))throw new Error('Incomplete raster package');
 if(!Array.isArray(verification.framesMeasured)||verification.framesMeasured.length!==count||new Set(verification.framesMeasured.map(frame=>frame.name)).size!==count)throw new Error('Incomplete raster evidence');
 for(const frame of record.frames)if(!verification.framesMeasured.some(measured=>measured.name===frame.name&&measured.sha256===frame.pngSha256))throw new Error('Stale runtime verification '+frame.name);
 for(const frame of verification.framesMeasured){
  const b=frame.bounds;
  const swim=swimNames.includes(frame.name),canvas=swim?640:512;
  if(!Array.isArray(b)||b.length!==4||b.some(value=>!Number.isFinite(value)||value<=0||value>=canvas)||b[2]<=b[0]||b[3]<=b[1]||frame.height!==b[3]-b[1]||(!swim&&frame.name!=='sleep'&&b[3]!==495)||(swim&&frame.canvas!==640))throw new Error('Invalid measured geometry '+frame.name);
 }
 const walk=verification.framesMeasured.filter(frame=>/^walk-[1-8]$/.test(frame.name));
 const spread=Math.max(...walk.map(frame=>frame.height))-Math.min(...walk.map(frame=>frame.height));
 if(walk.length!==8||new Set(walk.map(frame=>frame.sha256)).size!==8||spread>6||spread!==verification.walkHeightSpread)throw new Error('Inconsistent measured walking cycle');
 if(swimming&&new Set(verification.framesMeasured.filter(f=>swimNames.includes(f.name)).map(f=>f.sha256)).size!==8)throw new Error('Repeated swimming frames');
}
module.exports={validateStage,frameNames,frameNamesFor,isSwimsuit,jobItem};
