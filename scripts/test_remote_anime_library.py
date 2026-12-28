import io, json, tempfile, threading, unittest, wave, http.client
from http.server import BaseHTTPRequestHandler, HTTPServer
from unittest.mock import patch
from pathlib import Path
import remote_anime_library as lib

class Library(unittest.TestCase):
 def test_transfer(self):
    raw=io.BytesIO()
    with wave.open(raw,'wb') as w:
        w.setparams((1,2,16000,0,'NONE','NONE'))
        w.writeframes(bytes(64000))
    audio=raw.getvalue()
    entries=[dict(id='7',title='雨',duration=2,suffix='wav',size=len(audio))]
    calls=[]
    class Handler(BaseHTTPRequestHandler):
        def log_message(self,*args): pass
        def do_GET(self):
            name=self.path.split('?')[0]
            calls.append(name)
            assert 'password' not in self.path
            payload=audio if name=='/rest/download.view' else json.dumps({'subsonic-response':{'status':'ok','playlist':{'id':'9','entry':entries}}}).encode()
            self.send_response(200)
            self.send_header('Content-Length',str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
    with HTTPServer(('127.0.0.1',0),Handler) as server, tempfile.TemporaryDirectory() as d, patch.object(http.client,'HTTPSConnection',http.client.HTTPConnection):
        threading.Thread(target=server.serve_forever,daemon=True).start()
        try:
            conf=(f'https://127.0.0.1:{server.server_port}','test','password','9')
            def run(key=''): return lib.acquire(conf,key,Path(d))
            key=run()[0]['id']
            with patch.object(lib.shutil,'disk_usage') as disk:
                disk.return_value.free=20*2**30
                with self.assertRaises(ValueError):run(key)
            self.assertNotIn('/rest/download.view',calls)
            path=run(key)['path']
            with wave.open(path) as w:self.assertEqual(w.getnframes(),88200)
            self.assertEqual(run(key)['path'],path)
            self.assertEqual(calls.count('/rest/download.view'),1)
            entries.clear()
            with self.assertRaises(KeyError):run(key)
        finally:server.shutdown()
if __name__=='__main__':unittest.main()
