"""Acquire a track only from the owner's authorized Japanese anime playlist."""
import hashlib, http.client, json, os, secrets, shutil, subprocess, sys, tempfile, time, wave
from pathlib import Path
from urllib.parse import urlencode, urlsplit

ROOT = Path('C:/AI/ManaAI-CV-2/exports/singing')
LIMIT = 96 * 2**20
FFMPEG = 'C:/AI/Applio/ffmpeg.exe'

def guard(root):
    if shutil.disk_usage(root).free < 20 * 2**30 + LIMIT + 108 * 2**20:
        raise ValueError('Insufficient disk reserve')

def request(server, user, password, method, entry):
    url = urlsplit(server)
    if url.scheme != 'https' or not url.hostname or url.username or url.query or url.fragment:
        raise ValueError('Use HTTPS')
    salt = secrets.token_hex(16)
    token = hashlib.md5((password+salt).encode()).hexdigest()
    params = urlencode(dict(u=user, t=token, s=salt, v='1.16.1', c='Mana', f='json', id=entry))
    conn = http.client.HTTPSConnection(url.hostname, url.port, timeout=15)
    conn.request('GET', url.path.rstrip('/')+'/rest/'+method+'.view?'+params)
    response = conn.getresponse()
    if response.status != 200:
        response.close()
        raise ValueError('Library refused request')
    return response

def acquire(config, pick, root=ROOT):
    if not all(config):
        if pick: raise ValueError('Library disconnected')
        return []
    server,user,password,playlist = config
    with request(server,user,password,'getPlaylist',playlist) as reply:
        data = json.loads(reply.read(2**20+1)[:2**20])['subsonic-response']
    if data['status']!='ok' or str(data['playlist']['id'])!=playlist:
        raise ValueError('Unapproved playlist')
    entries = {}
    for track in data['playlist'].get('entry',[]):
        fmt = track.get('suffix','').lower()
        if fmt not in ('mp3','flac','wav','ogg') or track.get('isVideo'): continue
        if not 1 <= track.get('duration',0) <= 600: continue
        key = hashlib.sha256(json.dumps([server,user,playlist,track['id'],track['title'],track.get('size')]).encode()).hexdigest()
        entries[key] = track
    if not pick:
        return [dict(id=k,title=str(t['title'])[:120],reason=str(t.get('artist',''))[:100]) for k,t in entries.items()]
    track = entries[pick]
    guard(root)
    dest = root/('library-'+pick)
    dest.mkdir(exist_ok=True)
    if dest.is_symlink() or dest.resolve().parent!=root.resolve(): raise ValueError('Invalid output')
    output = dest/'track.wav'
    if output.is_file() and not output.is_symlink(): return dict(path=str(output))
    with tempfile.TemporaryDirectory(dir=dest) as tmp:
        src = Path(tmp)/'download'
        deadline = time.monotonic()+90
        with request(server,user,password,'download',track['id']) as reply, src.open('xb') as out:
            length = int(reply.getheader('Content-Length','0'))
            if length>LIMIT: raise ValueError('Oversized')
            while chunk:=reply.read(65536):
                guard(root)
                if out.tell()+len(chunk)>LIMIT or time.monotonic()>deadline: raise ValueError('Limit')
                out.write(chunk)
            if not out.tell() or (length and out.tell()!=length) or (track.get('size') and out.tell()!=track['size']):
                raise ValueError('Incomplete transfer')
        tmpwav = Path(tmp)/'track.wav'
        subprocess.run([FFMPEG,'-nostdin','-v','error','-xerror','-protocol_whitelist','file','-f',track['suffix'].lower(),
                        '-i',str(src),'-map','0:a:0','-t','601','-ar','44100','-ac','2','-c:a','pcm_s16le',str(tmpwav)],
                       check=True,timeout=60,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
        with wave.open(str(tmpwav)) as wav:
            seconds = wav.getnframes()/wav.getframerate()
            if not 1<=seconds<=600 or abs(seconds-track['duration'])>3: raise ValueError('Wrong duration')
        guard(root)
        tmpwav.rename(output)
    return dict(path=str(output))

if __name__=='__main__':
    try:
        config = [os.getenv('MANA_SUBSONIC_'+k) for k in ('URL','USER','PASSWORD','APPROVED_JA_ANIME_PLAYLIST')]
        print(json.dumps(acquire(config,sys.argv[1] if len(sys.argv)>1 else '')))
    except Exception as exc:
        print(type(exc).__name__,file=sys.stderr)
        sys.exit(1)
