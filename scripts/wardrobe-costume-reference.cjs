// Mechanical whole-figure reference packaging; source PNG bytes stay unchanged.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),source=path.resolve(process.argv[2]),output=path.resolve(process.argv[3]);
const measure="import sys,json,importlib.util; from pathlib import Path; s=importlib.util.spec_from_file_location('audit',Path('scripts/wardrobe-registration-audit.py')); m=importlib.util.module_from_spec(s); s.loader.exec_module(m); print(json.dumps(m.figures(Path(sys.argv[1]),4,columns=4)))";
const report=JSON.parse(require('node:child_process').execFileSync('python',['-c',measure,source],{cwd:root,encoding:'utf8'}));
if(report.figures.length!==4||report.nextLargestComponentPixels>20)throw new Error('Expected four clean figures');
const [left,top,right,bottom]=report.figures[0].bounds;
const scale=Math.min(420/(bottom-top),435/(right-left)),x=256-(left+right)/2*scale,y=495-bottom*scale;
const bytes=fs.readFileSync(source),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><defs><clipPath id="figure"><rect x="${left-3}" y="${top-3}" width="${right-left+6}" height="${bottom-top+6}"/></clipPath></defs><g transform="translate(${x} ${y}) scale(${scale})"><image width="${report.size[0]}" height="${report.size[1]}" clip-path="url(#figure)" href="data:image/png;base64,${bytes.toString('base64')}"/></g></svg>`;
const {Resvg}=require('../work/wardrobe-render-tools/node_modules/@resvg/resvg-js');
const png=new Resvg(svg).render().asPng();
fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,png);
fs.writeFileSync(output+'.json',JSON.stringify({source,sourceSha256:hash(bytes),outputSha256:hash(png),figureBounds:[left,top,right,bottom],scale,x,y,method:'Original PNG embedded unchanged; whole idle-figure crop and uniform registration only. Reference preview, not runtime installation.'},null,2)+'\n');
console.log('Packaged one whole idle figure as a costume-only reference; source bytes unchanged.');
