# Servidor de prueba del instalador: entrega partes (Range) y, si se le pide, corta, corrompe y se cae a propósito.
# servidor.py <carpeta> <puerto> [corta=0.1] [rompe=0.05] [cae=seg:seg] [lento=MB/s]
import sys, os, random, time, re
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
D, PORT = sys.argv[1], int(sys.argv[2]); O = dict(a.split('=') for a in sys.argv[3:]); T0 = time.time(); random.seed(7)
corta, rompe, lento = float(O.get('corta', 0)), float(O.get('rompe', 0)), float(O.get('lento', 0)); cae = [float(x) for x in O.get('cae', '0:0').split(':')]
class H(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    def log_message(self, *a): pass
    def do_GET(self):
        t = time.time() - T0
        if cae[0] < t < cae[1]:
            import socket; self.connection.shutdown(socket.SHUT_RDWR); self.close_connection = True; return
        p = os.path.join(D, os.path.basename(self.path.split('?')[0]))
        if not os.path.exists(p): self.send_response(404); self.send_header('Content-Length', '0'); self.end_headers(); return
        n = os.path.getsize(p); m = re.match(r'bytes=(\d+)-(\d+)', self.headers.get('Range', ''))
        a, b = (int(m.group(1)), min(int(m.group(2)), n - 1)) if m else (0, n - 1)
        with open(p, 'rb') as f: f.seek(a); d = bytearray(f.read(b - a + 1))
        if m and random.random() < rompe: d[len(d) // 2] ^= 255
        self.send_response(206 if m else 200); self.send_header('Content-Length', str(len(d)))
        if m: self.send_header('Content-Range', 'bytes %d-%d/%d' % (a, b, n))
        self.end_headers()
        if m and random.random() < corta: self.wfile.write(d[:len(d) // 3]); self.close_connection = True; return
        if lento:
            for i in range(0, len(d), 1 << 18): self.wfile.write(d[i:i + (1 << 18)]); time.sleep(0.25 / lento)
        else: self.wfile.write(d)
ThreadingHTTPServer(('127.0.0.1', PORT), H).serve_forever()
