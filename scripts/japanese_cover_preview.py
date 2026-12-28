"""Desktop shortcut to the same local Japanese cover job used by singing_job."""
import argparse, json, os, shutil, subprocess, sys, tempfile, time
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
os.environ.update(HF_HUB_OFFLINE='1',TRANSFORMERS_OFFLINE='1',CUDA_VISIBLE_DEVICES='')


def clip(path,target,start,seconds):
    subprocess.run(['ffmpeg','-nostdin','-v','error','-n','-ss',str(start),'-i',str(path),
                    '-map','0:a:0','-t',str(seconds),'-ac','2','-ar','44100',str(target)],
                   check=True,timeout=60)


def main():
    parser=argparse.ArgumentParser(description='Japanese vocal cover preview with Mana')
    parser.add_argument('input',nargs='?',type=Path)
    parser.add_argument('--full',action='store_true',help='Render an entire Japanese recording')
    parser.add_argument('--backing',type=Path,help='Use a matching instrumental and an isolated lead input')
    parser.add_argument('--kana',type=Path,help='Optional UTF-8 phonetic kana')
    parser.add_argument('--start',type=float)
    parser.add_argument('--seconds',type=float,default=10)
    args=parser.parse_args()
    if not args.input:
        from tkinter import Tk,filedialog
        window=Tk()
        window.withdraw()
        choice=filedialog.askopenfilename(title='Choose a local song for Mana',filetypes=[('Audio','*.wav *.mp3 *.flac *.ogg' if args.full else '*.wav *.mp3 *.flac *.m4a *.ogg *.mp4')])
        window.destroy()
        if not choice:
            return
        args.input=Path(choice)
    if args.full:
        if args.start is not None or args.kana or args.backing:
            parser.error('Whole-song mode uses a single local mix and automatic Japanese transcription.')
        from singing_job import run
        out=ROOT/'exports/singing'/('Japanese-full-'+str(time.time_ns()))
        print('Full cover folder:',out,flush=True)
        result=run(dict(japaneseFull=True,data_root=str(ROOT),source=str(args.input.resolve()),
                        output=str(out),voice_profile='mousey-trained-v2',whole_song=True,separate=True))
        (out/'result.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8')
        print(result['singingReview'],flush=True)
        print('Ready:',result['mix'],flush=True)
        if os.name=='nt' and sys.stdout.isatty():
            os.startfile(str(out))
        return
    start=args.start
    if start is None:
        start=float(input('Start time in seconds, near the first sung word [0]: ').strip() or '0')
    if not 0<=start<86400 or not 1.2<=args.seconds<=12:
        raise ValueError('Choose a valid start and 1.2 to 12 seconds.')
    if shutil.disk_usage(ROOT).free<20.52*2**30:
        raise RuntimeError('Keep at least 20.52 GiB free before starting.')
    import torch
    torch.set_num_threads(4)
    from singing_job import run
    out=ROOT/'exports/singing'/('Japanese-cover-'+str(time.time_ns()))
    out.mkdir(parents=True)
    print('Preview folder:',out,flush=True)
    kana=args.kana or args.input.with_suffix('.kana.txt')
    text=kana.read_text(encoding='utf-8-sig') if args.kana or kana.is_file() else ''
    with tempfile.TemporaryDirectory(dir=out) as temp:
        src=Path(temp)/'input.wav'
        clip(args.input,src,start,args.seconds)
        job=dict(data_root=str(ROOT),output=str(out),language='ja',previewOnly=True,
                 learnRecording=True,source=str(src),separate=not args.backing,kana=text)
        if args.backing:
            backing=Path(temp)/'instrumental.wav'
            clip(args.backing,backing,start,args.seconds)
            job['coverBacking']=str(backing)
        result=run(job)
    (out/'result.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8')
    print('Ready:',result['mix'],flush=True)
    if os.name=='nt' and sys.stdout.isatty():
        os.startfile(str(out))


if __name__=='__main__':
    main()
