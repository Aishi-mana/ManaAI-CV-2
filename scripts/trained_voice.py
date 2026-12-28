"""Pinned, approved Mana converter. CPU inference; no effects or model downloads."""
from pathlib import Path
import hashlib, json, os, sys

MODEL_RELATIVE = 'data/applio-training/engine/logs/mana-current-trial-v1/mana-current-trial-v1_50e_2800s.pth'

PROFILES = {
    'mana-trained-v1': (MODEL_RELATIVE, 'mana-current-rvc-trial-v1', 'Mana', 'mana-trained-rvc-v1'),
    'mousey-trained-v2': ('data/applio-training/engine/logs/mousey-v2-trial-v1/mousey-v2-trial-v1_50e_8300s.pth', 'mousey-v2-rvc-trial-v1', 'Mousey', 'mousey-trained-rvc-v2'),
}

def trained_voice_profile(root, profile_id='mana-trained-v1'):
    root=Path(root).resolve()
    if profile_id not in PROFILES:
        raise ValueError('This trained voice profile is not installed.')
    relative,dataset,name,engine=PROFILES[profile_id]
    approved=json.loads((root/f'data/custom-voice/{dataset}/approved-candidate.json').read_text(encoding='utf-8'))
    model=root/relative
    digest=hashlib.sha256(model.read_bytes()).hexdigest()
    if approved.get('epoch')!=50 or approved.get('modelSha256')!=digest:
        raise ValueError(f'The approved {name} voice model changed. Restore the approved 50-pass model.')
    return dict(engine=engine,profileId=profile_id,model=str(model),modelSha256=digest,
                epoch=50,pitchShiftSemitones=0,autoPitchAdjust=False,pitchSmoothing=False,
                indexRate=0,device='cpu')

def bridge_voicing(values,onsets,frames):
    """Carry F0 through short internal closures, never across phrase edges."""
    import numpy as np
    result=values.copy()
    offset=(len(result)-frames)//2
    if offset<0 or frames<8:
        return result
    x=result[offset:offset+frames]
    gaps=np.flatnonzero(np.diff(np.r_[False,x==0,False])).reshape(-1,2)
    for a,b in gaps:
        if a<3 or b+3>frames or b-a>10:
            continue
        if not any(-2 <= (a+b)/2-t <= 9 for t in onsets):
            continue
        left,right=x[a-1],x[b]
        if not (min(x[a-3:a])>50 and min(x[b:b+3])>50 and .70<=left/right<=1.43):
            continue
        x[a:b]=np.geomspace(left,right,b-a+2)[1:-1]
    return result


class TrainedVoice:
    def __init__(self, root, profile_id='mana-trained-v1'):
        self.root=Path(root).resolve()
        self.profile=trained_voice_profile(self.root,profile_id)
        engine=self.root/'data/applio-training/engine'
        overlay=self.root/'data/applio-training/offline-overlay'
        if not (engine/'rvc/infer/pipeline.py').is_file() or not overlay.is_dir():
            raise ValueError('Mana trained voice setup is missing. Restore the local training engine.')
        os.environ['HF_HUB_OFFLINE']='1'
        os.environ['TRANSFORMERS_OFFLINE']='1'
        os.environ['NUMBA_CACHE_DIR']=str(self.root/'data/applio-training/numba-cache')
        sys.path.insert(0,str(overlay))
        sys.path.insert(0,str(engine))
        # Applio resolves installed weights relative to its engine directory.
        os.chdir(engine)
        import torch
        from rvc.lib.utils import load_embedding
        from rvc.lib.algorithm.synthesizers import Synthesizer
        from rvc.infer.pipeline import Pipeline
        from types import SimpleNamespace
        torch.set_num_threads(4)
        torch.manual_seed(42)
        checkpoint=torch.load(self.profile['model'],map_location='cpu',weights_only=True)
        # Match Applio's CPU chunking defaults without probing the chat GPU.
        settings=SimpleNamespace(device='cpu',x_pad=1,x_query=6,x_center=38,x_max=41)
        checkpoint['config'][-3]=checkpoint['weight']['emb_g.weight'].shape[0]
        self.sample_rate=int(checkpoint['config'][-1])
        self.net=Synthesizer(*checkpoint['config'],use_f0=checkpoint.get('f0',1),
                             text_enc_hidden_dim=768,vocoder=checkpoint.get('vocoder','HiFi-GAN'))
        del self.net.enc_q
        loaded=self.net.load_state_dict(checkpoint['weight'],strict=False)
        if loaded.unexpected_keys or loaded.missing_keys:
            raise ValueError('The trained Mana model does not match the installed converter.')
        self.net=self.net.float().eval()
        self.hubert=load_embedding('contentvec').float().eval()
        self.pipeline=Pipeline(self.sample_rate,settings)

    def convert(self, samples, sample_rate, *, pitch_shift=0, auto_register=False):
        if type(pitch_shift) is not int or not -12 <= pitch_shift <= 12:
            raise ValueError('Pitch shift must be a whole number between -12 and 12 semitones.')
        import numpy as np
        import librosa
        import torch
        audio=np.asarray(samples,dtype=np.float32)
        if audio.ndim==2:
            audio=audio.mean(axis=1)
        if audio.ndim!=1 or not len(audio) or not np.isfinite(audio).all():
            raise ValueError('Use finite mono or stereo audio for Mana voice conversion.')
        source_rms=float(np.sqrt(np.mean(audio**2)))
        if source_rms<1e-6:
            return np.zeros(round(len(audio)*self.sample_rate/sample_rate),dtype=np.float32),self.sample_rate
        guide=librosa.resample(audio,orig_sr=sample_rate,target_sr=16000)
        if auto_register:
            from singing_pitch import sample_singing_guide, singing_register
            excerpt=sample_singing_guide(guide)
            # Keep the model's synthesis seed independent of the extra pitch analysis.
            with torch.random.fork_rng(devices=[]), torch.inference_mode():
                _, f0=self.pipeline.get_f0(excerpt,len(excerpt)//160,'rmvpe')
            decision=singing_register(f0)
            pitch_shift=decision['pitchShiftSemitones']
            self.profile.update(autoPitchAdjust=True,pitchShiftSemitones=pitch_shift,register=decision)
            print(f'Automatic vocal register: {pitch_shift:+d} semitones',flush=True)
        review=None
        preset='original'
        if auto_register and self.profile['profileId']=='mousey-trained-v2' and decision['reason']=='song-register':
            try:
                from singing_review import Review
                with torch.random.fork_rng(devices=[]), torch.inference_mode():
                    candidate=Review(self,guide,pitch_shift)
                    preset=candidate.audition()
                    review=candidate
            except Exception as e:
                self.profile['review']=dict(status='unavailable',reason=str(e)[:200])
                print('Using approved singing defaults:',e,flush=True)
        with torch.inference_mode():
            converted=self.render(guide,pitch_shift,self.settings(preset))
            reference=getattr(self,'cover_reference',None)
            if reference is not None and self.profile['profileId']=='mousey-trained-v2':
                try:
                    from singing_lead_guide import decoder_pass
                    converted,windows=decoder_pass(self,guide,converted,pitch_shift,preset,reference)
                    if windows:
                        self.profile['decoderVowels']=windows
                except Exception as exc:
                    print('Keeping baseline decoder take:',type(exc).__name__,flush=True)
            if review:
                converted=self.finish_review(review,guide,converted,preset)
        expected=round(len(audio)*self.sample_rate/sample_rate)
        if not np.isfinite(converted).all() or abs(len(converted)-expected)>self.sample_rate*.1:
            raise RuntimeError('Mana voice conversion returned invalid audio or timing.')
        converted=np.pad(converted,(0,max(0,expected-len(converted))))[:expected]
        output_rms=float(np.sqrt(np.mean(converted**2)))
        if output_rms<1e-6:
            raise RuntimeError('Mana voice conversion returned silent audio.')
        gain=min(source_rms/output_rms,.98/max(float(np.max(np.abs(converted))),1e-6))
        return converted*gain,self.sample_rate


    @staticmethod
    def settings(name):
        if name=='original':
            return (.33,1,False)
        from singing_review import PRESETS
        return PRESETS[name]

    def expressive_render(self,guide,melody,style,*,window=None,preset='clear',shift=0,texture=None,pressure_curve=None,articulation=None):
        """Change only voiced excitation during a short, isolated synthesis trial."""
        import torch
        source=getattr(getattr(getattr(self.net,'dec',None),'m_source',None),'l_sin_gen',None)
        if source is None or style not in ('airy','firm','catch','neutral'):
            return None
        if style=='neutral':
            if pressure_curve is None and articulation is None:
                return None
            window=(0.,1.,0.)
        periodic,air={'airy':(.64,3.5),'firm':(1.3,.45),'catch':(.18,2.),'neutral':(1.,1.)}[style]
        applied=[]
        if window is not None:
            import numpy as np
            center,width,amount=window
            if style=='catch':
                phase=(np.arange(len(melody))/100-center)/width
                melody=melody*2**(-1.4*amount*np.maximum(0,1-phase**2)**2/12)
        def drive(module,args,result):
            wave,mask,noise=result
            changed=(wave-noise)*periodic+noise*air
            if window is not None:
                # Decoder samples include symmetric inference padding.
                n=wave.shape[1]
                pad=(n-round(len(melody)*self.sample_rate/100))//2
                if pad<0:
                    return result
                t=(torch.arange(n,device=wave.device)-pad)/self.sample_rate
                phase=((t-center)/width)[None,:,None]
                envelope=(1-phase.square()).clamp_min(0).square()
                weight=envelope*amount
                if texture is not None and style!='catch':
                    # Pressure peaks early, aspiration blooms toward the release.
                    breath,tension=texture
                    airiness=(breath*envelope*(1+.85*phase)).clamp(0,1)
                    pressure=(tension*envelope*(1-.85*phase)).clamp(0,1)
                    weight=airiness+pressure
                    changed=wave+(wave-noise)*(.43*pressure-.40*airiness)+noise*(4*airiness-.65*pressure)
                else:
                    changed=wave+(changed-wave)*weight
                if pressure_curve is not None:
                    control=torch.as_tensor(pressure_curve,dtype=wave.dtype,device=wave.device)
                    pos=(t*100).clamp(0,len(control)-1)
                    left=pos.long()
                    right=(left+1).clamp_max(len(control)-1)
                    gain=torch.lerp(control[left],control[right],pos-left)[None,:,None]
                    changed=changed+(wave-noise)*gain
                    weight=weight+gain.abs()
                applied.append(bool(((weight>0)&mask.bool()).any()))
            return torch.where(mask.bool(),changed,wave),mask,noise
        used=[]
        def shape_features(module,args):
            # Both layers see the same symmetric padding as the F0 stream.
            x=args[0]
            early=module is self.net.dec.conv_pre
            control=articulation[int(early)]
            n=len(control)
            stride=1 if early else self.sample_rate//100
            start=(x.shape[-1]-n*stride)//2
            if start<0 or not control.any():
                return
            region=slice(start,start+n*stride)
            features=x[...,region]
            amount=torch.as_tensor(control,device=x.device,dtype=x.dtype)[None,None,:]
            if early:
                # Blend neighboring content frames before the upsampling blocks.
                target=torch.nn.functional.avg_pool1d(features,3,1,1)
                delta=target-features
            else:
                # Reduce upper-mid activity in hidden channels before waveform projection.
                from scipy.signal import firwin
                taps=firwin(41,[2400,5100],pass_zero=False,fs=self.sample_rate)
                kernel=torch.as_tensor(taps,dtype=x.dtype,device=x.device)[None,None,:]
                delta=-torch.nn.functional.conv1d(features.reshape(-1,1,n*stride),
                                                  kernel,padding=20).reshape_as(features)
                amount=torch.nn.functional.interpolate(amount,size=n*stride,mode='linear',align_corners=False)
            out=x.clone()
            out[...,region]=features+delta*amount
            used.append(int(early))
            return (out,*args[1:])

        with torch.inference_mode(),torch.random.fork_rng(devices=[]):
            torch.random.default_generator.manual_seed(42)
            handle=source.register_forward_hook(drive)
            hooks=[]
            try:
                if articulation is not None:
                    for key,name in enumerate(('conv_post','conv_pre')):
                        if articulation[key].any():
                            layer=getattr(self.net.dec,name,None)
                            if layer is None:
                                return None
                            hooks.append(layer.register_forward_pre_hook(shape_features))
                audio=self.render(guide.copy(),shift,self.settings(preset),melody=melody)
                if hooks and (len(used)!=len(hooks) or len(set(used))!=len(hooks)):
                    return None
                if hooks and style=='neutral' and pressure_curve is None:
                    return audio
                return audio if window is None or applied==[True] else None
            finally:
                for hook in hooks:
                    hook.remove()
                handle.remove()

    def render(self,guide,shift,settings,*,melody=None,voiced_onsets=(),stop_onsets=()):
        import numpy as np
        protect,envelope,smooth=settings
        pipeline=self.pipeline
        original=pipeline.get_f0
        bridge=bool(voiced_onsets) and self.profile['profileId']=='mousey-trained-v2'
        def release(module,args):
            # Advance the release inside a 120 ms content window. Keep the
            # original frame at each end and leave the pitch clock untouched.
            import torch
            f=args[0]
            offset=(f.shape[1]-len(guide)//160)//2
            changed=f.clone()
            grid=torch.arange(12,device=f.device,dtype=f.dtype)
            grid=grid+torch.minimum(grid*2,(11-grid)*4/9)
            lo=grid.long()
            for onset in stop_onsets:
                a=offset+onset
                if a>=0 and a+12<=f.shape[1]:
                    changed[:,a:a+12]=torch.lerp(f[:,a+lo],f[:,a+(lo+1).clamp(max=11)],
                                                   (grid-lo)[None,:,None])
            return (changed,*args[1:])
        if smooth or melody is not None or bridge:
            from singing_pitch import smooth_pitch
            def softened(*args,**kwargs):
                _,values=original(*args,**kwargs)
                if smooth:
                    values=smooth_pitch(values)
                if bridge:
                    values=bridge_voicing(values,voiced_onsets,len(guide)//160)
                if melody is not None:
                    # The short synthesis guide has symmetric pipeline padding.
                    start = (len(values)-len(melody))//2
                    if start<0:
                        raise ValueError('Melody exceeds the synthesis guide')
                    values=values.copy()
                    values[start:start+len(melody)]=melody
                mel=1127*np.log1p(values/700)
                coarse=1+(mel-pipeline.f0_mel_min)*254/(pipeline.f0_mel_max-pipeline.f0_mel_min)
                return np.rint(np.clip(coarse,1,255)).astype(int),values
            pipeline.get_f0=softened
        handle=None
        try:
            if bridge and stop_onsets:
                handle=self.net.enc_p.register_forward_pre_hook(release)
            result=pipeline.pipeline(self.hubert,self.net,0,guide,shift,'rmvpe','',0,
                                     True,envelope,'v2',protect,False,0,False,155)
            return np.asarray(result,dtype=np.float32)
        finally:
            if handle is not None:
                handle.remove()
            if smooth or melody is not None or bridge:
                pipeline.get_f0=original

    def finish_review(self,review,guide,take,preset):
        from singing_review import acceptable,choose
        import torch
        report=review.report
        self.profile['review']=report
        def check(audio,events=()):
            try:
                with torch.random.fork_rng(devices=[]):
                    return review.check(audio,events) if events else review.check(audio)
            except ValueError as e:
                report['warning']=str(e)
                return None
        measured=check(take)
        base=report['previews'].get('original')
        if preset!='original' and (not measured or not acceptable(measured) or
                (base and measured['score']<base['score']-.025)):
            report['retry']=dict(preset=preset,metrics=measured)
            print('Full vocal differed from preview. Comparing the original settings.',flush=True)
            fallback=self.render(guide,review.shift,self.settings('original'))
            baseline=check(fallback)
            report['retry']['original']=baseline
            if not measured or not acceptable(measured) or (baseline and
                    choose({'original':baseline,preset:measured},None)=='original'):
                preset,take,measured='original',fallback,baseline
        if guide is not None and measured and acceptable(measured):
            from singing_review import expression,lyric_shape,keeps_voice
            shaped,dynamics=expression(guide,take,self.sample_rate)
            report['expression']=dynamics
            if dynamics['applied']:
                revised=check(shaped)
                if keeps_voice(measured,revised):
                    dynamics['previous']=measured
                    take,measured=shaped,revised
                else:
                    dynamics.update(applied=False,rejected=True)
            if getattr(self,'delivery',None) is not None:
                report['passages']=[]
                shaped,parts=lyric_shape(take,self.sample_rate,self.delivery)
                if parts:
                    revised=check(shaped)
                    if not keeps_voice(measured,revised) and any('arc' in p for p in parts):
                        # Retain the passage interpretation if the extra dynamics fail review.
                        report['arcRejected']=True
                        local=[{k:v for k,v in p.items() if k!='arc'} for p in self.delivery]
                        shaped,parts=lyric_shape(take,self.sample_rate,local)
                        revised=check(shaped)
                    if keeps_voice(measured,revised):
                        report['passages']=parts
                        report['beforeLyrics']=measured
                        take,measured=shaped,revised
                    else:
                        report['lyricRejected']=True
        if (measured and acceptable(measured) and getattr(self,'accompaniment',None) is not None
                and (report.get('passages') or not getattr(self,'delivery',None))):
            from singing_review import follow_arrangement,keeps_voice
            duration=len(take)/self.sample_rate
            # Without lyrics follow the backing gently and protect the ending.
            sections=report.get('passages') or [
                dict(start=i,end=min(duration,i+8),mood='instrumental',
                     arc=dict(section='outro' if i+8>=duration else 'other',intensity=3))
                for i in range(0,int(duration),8)]
            arranged,cues=follow_arrangement(take,self.sample_rate,sections,self.accompaniment)
            if cues:
                revised=check(arranged)
                if keeps_voice(measured,revised):
                    report['arrangement']=cues
                    take,measured=arranged,revised
                else:
                    report['arrangementRejected']=True
        if measured and acceptable(measured) and report.get('passages'):
            from singing_review import song_dynamics,keeps_voice
            shaped,cues=song_dynamics(take,self.sample_rate,report['passages'])
            if cues:
                revised=check(shaped)
                if keeps_voice(measured,revised):
                    report['songDynamics']=cues
                    take,measured=shaped,revised
                else:
                    report['songDynamicsRejected']=True
        if getattr(self,'full_review',False):
            from singing_quality import inspect_song
            with torch.random.fork_rng(devices=[]):
                fixed,scan=inspect_song(review,guide,take,report)
            if scan['repairs']:
                confirmed=check(fixed)
                if confirmed is not None:
                    measured=confirmed
                else:
                    measured=None
            self.profile['quality']=scan
            take=fixed
        if measured and acceptable(measured) and report.get('passages'):
            from singing_phrasing import perform
            print('Checking breath spaces and held notes...',flush=True)
            phrased,parts=perform(review,guide,take,report['passages'])
            if any({'depth','breathAt','wordShape','wordExpression','phraseShapes','articulation','registerBlend','timbreStrength','ornament','phonation','vocalPower','lightHighNotes','rhythm'}.intersection(part) for part in parts):
                final=check(phrased)
                events=[p['ornament'] for p in parts if p.get('ornament',{}).get('kind')=='run']
                if events:
                    report['againstOriginalMelody']=final
                    final=check(phrased,events)
                passed=keeps_voice(measured,final)
                if passed and self.profile.get('quality',{}).get('windows'):
                    from singing_quality import verify_phrasing
                    print('Rechecking changed passages after phrasing...',flush=True)
                    scan=self.profile['quality']
                    passed=verify_phrasing(review,guide,take,phrased,scan,events)
                    if not passed:
                        from singing_quality import retry_passages
                        original=report['passages']
                        keep=retry_passages(parts,scan['phrasingChecks'])
                        if 0<len(keep)<len(parts):
                            scan['firstPhrasingChecks']=scan['phrasingChecks']
                            phrased,retried=perform(review,guide,take,[original[i] for i in keep])
                            parts=list(original)
                            for index,part in zip(keep,retried):
                                parts[index]=part
                            events=[p['ornament'] for p in parts if p.get('ornament',{}).get('kind')=='run']
                            report.pop('againstOriginalMelody',None)
                            if events:
                                report['againstOriginalMelody']=check(phrased)
                            final=check(phrased,events)
                            passed=keeps_voice(measured,final) and verify_phrasing(review,guide,take,phrased,scan,events)
                articulation=[e for p in parts for e in p.get('articulation',())]
                shaped=[u for p in parts for arc in p.get('phraseShapes',()) for u in arc['vowels']]
                if passed and (shaped or articulation or self.profile.get('quality',{}).get('phoneEvents')):
                    from singing_phones import final_phone_checks
                    try:
                        passed=final_phone_checks(self.root,guide,take,phrased,self.sample_rate,self.profile['quality'],articulation,shaped)
                    except (OSError,ImportError,RuntimeError,ValueError):
                        print('Final sound check unavailable. Keeping the reviewed vocal.',flush=True)
                        passed=False
                if passed:
                    report['beforePhrasing']=measured
                    report['passages']=parts
                    take,measured=phrased,final
                else:
                    report['phrasingRejected']=True
        report.update(selected=preset,final=measured,learned=False,
                      status='checked' if measured and acceptable(measured) else 'uncertain')
        if report['status']=='checked' and report.get('passages'):
            from singing_listener import tone_profile
            for part in report['passages']:
                start=max(0,round(part['start']*self.sample_rate))
                end=round(part['end']*self.sample_rate)
                tone=tone_profile(take[start:end],self.sample_rate)
                if tone is not None:
                    part['tone']=tone
        self.profile['pitchSmoothing']=self.settings(preset)[2]
        self.review_memory=(review.path,review.bucket,preset,measured)
        if getattr(self,'accompaniment',None) is not None and report['status']=='checked':
            self.backing_review=review
        print('Singing review:',report['status'],preset,flush=True)
        return take

    def remember_performance(self):
        if not hasattr(self,'review_memory'):
            return
        from singing_review import remember
        path,bucket,preset,metrics=self.review_memory
        if metrics:
            try:
                self.profile['review']['learned']=remember(path,bucket,preset,metrics)
            except OSError as e:
                self.profile['review']['memoryError']=str(e)[:200]
