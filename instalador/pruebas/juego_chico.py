# Arma un juego de mentira: <salida> <version> [MB] [ejecutable que se copia como «Kids & Hero.exe»]
import sys, os, random, zipfile, hashlib, struct, shutil
out, ver = sys.argv[1], int(sys.argv[2]); mb = int(sys.argv[3]) if len(sys.argv) > 3 else 300; exe = sys.argv[4] if len(sys.argv) > 4 else None
os.makedirs(out, exist_ok=True); J = os.path.join(out, 'juego%d' % ver); shutil.rmtree(J, ignore_errors=True)
def esc(rel, data): p = os.path.join(J, rel); os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(data)
r = random.Random(5)
def rb(n): return b''.join(r.randbytes(min(1 << 20, n - i)) for i in range(0, n, 1 << 20))
esc('TrasSusPasos/Content/Paks/base.pak', bytearray(rb(mb * 700000))); esc('TrasSusPasos/Content/Paks/global.ucas', rb(mb * 300000))
for i in range(60): esc('TrasSusPasos/Content/Data/ñandú %d.json' % i, r.randbytes(1000 + i * 977))
esc('TrasSusPasos/Content/vacio.txt', b''); esc('TrasSusPasos/Binaries/Win64/TrasSusPasos-Win64-Shipping.exe', rb(3000000)); esc('version.txt', b'%d\n' % ver)
esc('Kids & Hero.exe', open(exe, 'rb').read() if exe else r.randbytes(170000))
if ver > 1:
    p = os.path.join(J, 'TrasSusPasos/Content/Paks/base.pak'); d = bytearray(open(p, 'rb').read()); d[5000000:5001000] = r.randbytes(1000); open(p, 'wb').write(d)
zp = os.path.join(out, 'KidsHero_TrasSusPasos.zip'); z = zipfile.ZipFile(zp, 'w', zipfile.ZIP_STORED); L = ['V\t%d' % ver]; F = []
for root, _, fs in os.walk(J):
    for f in sorted(fs): p = os.path.join(root, f); rel = os.path.relpath(p, J).replace(os.sep, '/'); z.write(p, 'KidsHero/' + rel); F.append((rel, p))
z.close(); z = zipfile.ZipFile(zp); fz = open(zp, 'rb')
for rel, p in F:
    i = z.getinfo('KidsHero/' + rel); fz.seek(i.header_offset); h = fz.read(30); a, b = struct.unpack('<HH', h[26:30]); base = i.header_offset + 30 + a + b; d = open(p, 'rb').read(); L.append('F\t%s\t%d' % (rel, len(d)))
    for o in range(0, len(d), 2097152): c = d[o:o + 2097152]; L.append('C\t%d\t%s\t%d' % (len(c), hashlib.sha256(c).hexdigest()[:40], base + o))
open(os.path.join(out, 'kh-manifiesto.txt'), 'w', encoding='utf-8', newline='\n').write('\n'.join(L) + '\n')
print('version', ver, len(F), 'archivos', os.path.getsize(zp) // 1000000, 'MB')
