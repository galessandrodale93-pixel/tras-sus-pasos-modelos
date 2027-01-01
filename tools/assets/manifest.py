# genera app/assets.json: lista de archivos por calidad (para "Descargar mundo completo") y su peso
import os,json,glob,sys
R=sys.argv[1] if len(sys.argv)>1 else '.'
os.chdir(R)
def L(*pats): out=[]; [out.extend(sorted(glob.glob(p))) for p in pats]; return [p for p in out if os.path.isfile(p)]
core=L('app/game.js','app/walk3d.js','app/walk3d.css','hero/gltf.js','hero/fx.js','hero/basis/*','hero/hero_anims*.glb','hero/hero_m.glb','hero/hero_f2.glb','app/lobby/*','app/flora/*','app/tex/*.jpg','app/tex/*.png','app/tex/pbr/*.webp','ph/*.glb')  # la voz (1452 mp3, 32 MB) se pide sola al hablar cada personaje: no va en la descarga inicial
# lo que ninguna parte del código nombra no se baja (fotos viejas de la sala, texturas y modelos que se dejaron de usar): eran 6 MB de espera antes de jugar.
# Se compara el nombre sin la extensión y sin los finales que el código arma solo (_diff, _nor, _1k, _hd…). Los archivos quedan en el repositorio.
import re
cod=''.join(open(f,encoding='utf8').read() for f in L('app/*.js','app/*.css','app/story/*.js','app/flora/*.json','hero/*.js'))
def usado(p): n=re.sub(r'\.[a-z0-9]+$','',os.path.basename(p)); return n in cod or re.sub(r'(_(diff|nor|rough|arm|1k|2k|4k|hd))+$','',n) in cod
# piezas chicas que llegan mientras se juega: no vale la pena hacer esperar por ellas en la sala
JUGANDO={'app/flora/rana.glb','ph/cheiridopsis_succulent.glb','ph/crystalline_iceplant.glb','ph/didelta_spinosa.glb','ph/food_apple_01.glb','ph/othonna_cerarioides.glb','ph/root_cluster_02.glb','ph/single_root.glb','ph/yellow_onion.glb'}
va=lambda p: usado(p) and p not in JUGANDO
lazy=[p for p in core if p.startswith('ph/')]
sky={'1k':L('app/sky/*_1k.webp'),'2k':L('app/sky/*_2k.webp'),'4k':L('app/sky/*_4k.webp')}
tex={'1k':L('tex/1k/*.ktx2'),'2k':L('tex/2k/*_diff.ktx2')+L('tex/1k/*_nor.ktx2')+L('tex/1k/*_rough.ktx2'),'4k':L('hd/4k/*.ktx2')}
hdav=L('hero/*_hd.glb')
T={'bajo':core+sky['1k']+tex['1k'],'medio':core+sky['2k']+tex['1k'],'alto':core+sky['2k']+tex['1k']+tex['2k'],'ultra':core+hdav+sky['1k']+sky['2k']+sky['4k']+tex['1k']+tex['2k']+tex['4k']}
fuera=sorted({p for v in T.values() for p in v if not usado(p)})
T={k:sorted(p for p in set(v) if va(p)) for k,v in T.items()}
size={p:os.path.getsize(p) for t in T.values() for p in t}
mb={k:sum(size[p] for p in v)/1048576 for k,v in T.items()}
initial={k:sum(size[p] for p in v if p not in lazy)/1048576 for k,v in T.items()}
abs_=[['https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js',1250000]]
json.dump({'tiers':T,'size':size,'mb':mb,'initialMb':initial,'abs':abs_},open('app/assets.json','w'),separators=(',',':'))
print(json.dumps({'mb':{k:round(v,1) for k,v in mb.items()},'initialMb':{k:round(v,1) for k,v in initial.items()},'files':{k:len(v) for k,v in T.items()},'sin uso':fuera},indent=1))
