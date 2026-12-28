"""Build a standalone listening page from singing_survey.py outputs."""
import base64
import io
import numpy as np
from scipy.signal import resample_poly
from singing_survey import out,examples,evaluate,match_vowel,sf,IDS


def audio(samples):
    y=resample_poly(samples,2,5)
    y*=min(.12/np.std(y),.95/np.max(abs(y)))
    fade=np.linspace(0,1,80)
    y[:80]*=fade
    y[-80:]*=fade[::-1]
    buf=io.BytesIO()
    sf.write(buf,y,16000,format='WAV')
    return 'data:audio/wav;base64,'+base64.b64encode(buf.getvalue()).decode()


def page():
    rows=[]
    for ex in examples():
        name,start,m,original,x,sr,marks,span,f,target=ex
        if name not in ('Memory','Octave','Scarborough') or m.label!=IDS['IY']:
            continue
        path=out/f'{name}-{start}-{m.frame}.npy'
        if not path.exists():
            continue
        raw=np.load(path)
        matched=match_vowel(raw,x,sr,marks,m.label,span,m.frame,f,target)
        if matched is None:
            continue
        before,after=evaluate(ex,raw,'generated')[-2:]
        title={'Memory':'Memory Replaced','Octave':'Memory Replaced · octave up',
               'Scarborough':'Scarborough Fair'}[name]
        rows.append((round(target[24]),title,start+m.frame/50,before,after,audio(raw),audio(matched)))
    html="""<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Mana · Vowel listening test</title>
<style>
body{font:16px/1.55 system-ui;background:#101923;color:#eaf1f8;margin:5% auto;max-width:880px;padding:0 18px}
h1{font-size:clamp(28px,5vw,46px);letter-spacing:-1px;margin:0}p,footer{color:#b8cadb}
small,a{color:#89ddcf}article{padding:15px 0;border-top:1px solid #344455;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
div{flex:1;min-width:245px}button{border:1px solid #466176;border-radius:8px;background:#192c40;color:#fff;font:inherit;padding:8px 12px;cursor:pointer}
button:hover,button.active{background:#8ce5d5;color:#12232f}footer{font-size:14px;margin:28px 0}
</style><small>MOUSEY V2 &nbsp; / &nbsp; SINGING TEST</small>
<h1>How does the “ee” sound?</h1>
<p>Compare isolated generated “ri” syllables on melodies from two songs. Each pair uses the same generated performance. The second version matches the tone of a nearby “ee”. Playback levels are normalized. Times locate the melody in the saved take.</p>
<p>The number beside each example measures the distance from the original vowel across six frequency bands. Lower means a closer spectral match. Listen for changes in warmth, clarity and whether the voice still sounds like Mana.</p>
<button onclick="stopAudio()">Stop playback</button><p id="status" role="status">Select a clip or play a pair.</p>"""
    for hz,title,time,before,after,first,second in sorted(rows):
        html+=f"""<article data-first="{first}" data-second="{second}"><div><b>{title}</b><br>
<small>{time:.2f} s · {hz} Hz · {before:.2f} → {after:.2f}</small></div>
<button onclick="play(this,0)">Before</button><button onclick="play(this,1)">After</button>
<button onclick="play(this,2)">Play pair</button></article>"""
    html+="""<footer>Generated vocal studies adapted from <a href="https://archive.org/details/jamendo-125536">Memory Replaced by Josh Woodward</a> (<a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>) and <a href="https://commons.wikimedia.org/wiki/File:Scarborough_Fair.ogg">Scarborough Fair performed by Makemi</a> (<a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>). Scarborough adaptations shared under the same license. No endorsement implied.</footer>
<script>
const player=new Audio(), line=document.querySelector('#status')
let timer
function stopAudio(){clearTimeout(timer);player.pause();player.onended=null;document.querySelectorAll('.active').forEach(b=>b.classList.remove('active'));line.textContent='Ready'}
function play(btn,mode){
 stopAudio()
 const row=btn.closest('article')
 function start(i){
 row.querySelectorAll('button')[i].classList.add('active')
 player.src=i?row.dataset.second:row.dataset.first
 line.textContent=row.querySelector('b').textContent+(i?' · After':' · Before')
 player.onended=()=>{stopAudio();if(mode===2&&!i)timer=setTimeout(()=>start(1),300)}
 player.play().catch(()=>{line.textContent='Audio unavailable. Try opening this file in your browser.'})
 }
 start(mode===1?1:0)
}
</script></html>"""
    (out/'listen.html').write_text(html,encoding='utf8')
    print(len(rows),'pairs')


if __name__=='__main__':
    page()
