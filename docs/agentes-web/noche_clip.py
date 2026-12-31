import sys, os, base64, time
R='/home/claude/tras-sus-pasos-modelos/docs/agentes-web/medir.py'
src=open(R,encoding='utf-8').read(); src=src[:src.rfind("if __name__ == '__main__'")]
__file__=R; exec(compile(src,R,'exec'))
SAL=sys.argv[1]; N=int(sys.argv[2]); PASO=int(sys.argv[3]); AP=sys.argv[4]; ANC,ALT=(405,720) if sys.argv[5]=='v' else (844,390)
ARMA="""(()=>{const S=__dbg.S(),I=W3._i(),T=I.THREE,a=S.av.position,h=(x,z)=>S.W.hAt(x,z);
 const tx=(st)=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);st.forEach(([p,k])=>g.addColorStop(p,k));x.fillStyle=g;x.fillRect(0,0,128,128);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;};
 const G1=tx([[0,'rgba(255,240,200,1)'],[.12,'rgba(255,205,120,.6)'],[.4,'rgba(255,150,60,.16)'],[1,'rgba(255,120,40,0)']]);
 const spr=(s,o,col)=>{const m=new T.Sprite(new T.SpriteMaterial({map:G1,color:col||'#FFFFFF',transparent:true,opacity:o,depthWrite:false,blending:T.AdditiveBlending,fog:false}));m.scale.set(s,s,1);S.scene.add(m);return m;};
 const piso=(x,z,r)=>{const g=new T.PlaneGeometry(r*2,r*2,14,14);g.rotateX(-Math.PI/2);const P=g.attributes.position;for(let i=0;i<P.count;i++)P.setY(i,h(x+P.getX(i),z+P.getZ(i))+.06-h(x,z));const m=new T.Mesh(g,new T.MeshBasicMaterial({map:G1,color:'#FF9A40',transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,fog:false}));m.position.set(x,h(x,z),z);m.renderOrder=3;S.scene.add(m);return m;};
 const mt=new T.MeshStandardMaterial({color:'#5E666C',roughness:1}),mc=new T.MeshStandardMaterial({color:'#8A5A3A',roughness:.9}),st=new T.BoxGeometry(.5,.24,.42),pl=new T.SphereGeometry(.17,10,6,0,6.283,1.35,1.6);
 const z0=a.z,all=S.allPts.filter(p=>p[1]<z0-2&&p[1]>z0-75).sort((p,q)=>q[1]-p[1]);const L=[];let u=[a.x,z0+3];
 for(const p of all){if(Math.hypot(p[0]-u[0],p[1]-u[1])<6)continue;u=p;const s=L.length%2?1:-1,x=p[0]+s*2.1,z=p[1],y=h(x,z);for(let i=0;i<4;i++){const b=new T.Mesh(st,mt);b.position.set(x+(i%2?.03:-.03),y+.1+i*.235,z+(i%2)*.03);b.rotation.set((i%2)*.04,i*.9+x,(i%3)*.03);const e=1.12-i*.1;b.scale.set(e,1,e);S.scene.add(b);}const c=new T.Mesh(pl,mc);c.position.set(x,y+1.04,z);S.scene.add(c);
  L.push({x,y,z,on:0,g:spr(0,0),n:spr(0,0),p:piso(x,z,4.4)});}
 const f=S.yaw;let hx=0,hz=0,hy=-99;for(let d=150;d<330;d+=8)for(let k=-.1;k<.2;k+=.03){const x=a.x+Math.sin(f+k)*d,z=a.z+Math.cos(f+k)*d,y=h(x,z)-d*.02;if(y>hy){hy=y;hx=x;hz=z;}}const yy=Math.max(h(hx,hz)+2.5,a.y+19);
 const B=[spr(34,.9,'#FFC870'),spr(7,1,'#FFE9B0')];B.forEach(b=>b.position.set(hx,yy,hz));
 const luz=new T.PointLight('#FFAA55',10,14,1.5);S.scene.add(luz);const mano=spr(1.1,.85),sue=piso(a.x,a.z,3.2);
 const nR=1100,p=new Float32Array(nR*6),R0=[];for(let i=0;i<nR;i++)R0.push([(Math.random()-.5)*22,Math.random()*10,4-Math.random()*26]);const gR=new T.BufferGeometry();gR.setAttribute('position',new T.BufferAttribute(p,3));const ll=new T.LineSegments(gR,new T.LineBasicMaterial({color:'#9FC0E6',transparent:true,opacity:.2,depthWrite:false}));ll.frustumCulled=false;S.scene.add(ll);
 const W=S.W,u2=W.sky.material.uniforms;
 window.__esc=(t,dt)=>{const a=S.av.position,f=S.yaw,sx=Math.sin(f),cz=Math.cos(f);
  W.sunL.intensity=.5;W.sunL.color.set('#6FA0D8');W.hemi.intensity=.2;W.hemi.color.set('#3A6488');W.hemi.groundColor.set('#0A1014');S.scene.fog.color.set('#0B1C28');S.scene.fog.density=.014;u2.top.value.set('#02060C');u2.mid.value.set('#081722');u2.hor.value.set('#1A3A48');u2.gnd.value.set('#0B1C28');u2.kb.value=.15;u2.stars.value=0;u2.tnt.value.setRGB(.6,.95,1.1);S.renderer.toneMappingExposure=1.05;{const q=t-3.1,z=q>0&&q<.5?(q<.07?1:q<.13?.15:q<.2?.8:Math.max(0,.6-(q-.2)*2)):0;if(z){W.sunL.intensity+=3.2*z;W.sunL.color.set('#CFE4FF');W.hemi.intensity+=1.1*z;u2.kb.value+=.5*z;S.scene.fog.density=.014-.006*z;}}
  const fl=.92+Math.sin(t*13)*.05+Math.sin(t*7.3)*.04;luz.position.set(a.x+sx*.55+cz*.45,a.y+1.15,a.z+cz*.55-sx*.45);luz.intensity=9*fl;mano.position.copy(luz.position);mano.visible=false;sue.position.set(a.x+sx*.6,h(a.x,a.z)+.02,a.z+cz*.6);sue.material.opacity=.32*fl;
  for(const l of L){if(!l.on&&Math.hypot(l.x-a.x,l.z-a.z)<7.5&&t>1)l.on=t;const e=l.on?t-l.on:0,k=l.on?Math.min(1,e/.22):0,b=l.on?1+Math.exp(-e*3.2)*1.5:0,q=fl*(1+Math.sin(t*9+l.x)*.04);l.g.position.set(l.x,l.y+1.2,l.z);l.g.scale.setScalar(Math.max(.001,2.6*k*b*q));l.g.material.opacity=.9*k;l.n.position.set(l.x,l.y+1.16,l.z);l.n.scale.setScalar(Math.max(.001,.5*k*q));l.n.material.opacity=k;l.p.material.opacity=.6*k*Math.min(1.7,b);}
  B[0].scale.setScalar(36+Math.sin(t*1.1)*3);for(let i=0;i<nR;i++){const r=R0[i];r[1]-=dt*11;if(r[1]<-.3)r[1]+=10;const x=a.x+r[0],y=a.y+r[1],z=a.z+r[2];p.set([x,y,z,x+.03,y-.34,z],i*6);}gR.attributes.position.needsUpdate=true;
  S.scene.children.forEach(o=>{if(o===W.sky||o===S.av||o.userData.__ok)return;const q=o.position;if(o.visible&&Math.hypot(q.x-a.x,q.z-a.z)<16){let sk=0;o.traverse(m=>{if(m.isSkinnedMesh)sk=1;});if(sk)o.visible=false;}if(o.isSprite&&!B.includes(o)&&!L.some(l=>l.g===o||l.n===o)&&o!==mano)o.visible=false;if(o.isMesh&&o.geometry.type==='CylinderGeometry'&&o.material.transparent&&o.geometry.parameters.height>=3)o.visible=false;if(q.y>a.y+7&&Math.hypot(q.x-a.x,q.z-a.z)>25&&!B.includes(o)&&!o.userData.terrain)o.visible=false;});
  ((S.sv&&S.sv.picks)||[]).forEach(g=>g.visible=false);if(S.belenStar)S.belenStar.visible=false;if(S.wpObj)S.wpObj.visible=false;if(S.wpArrow)S.wpArrow.visible=false;(S.doors&&Array.isArray(S.doors)?S.doors:[]).forEach(d=>{const g=d.g||d.grp;if(g)g.visible=false;});if(S.stair&&S.stair.g)S.stair.g.visible=false;Object.values(S.markers).forEach(m=>m.visible=false);
  const c=S.camera,bx=Math.sin(t*4.2)*.03,by=Math.abs(Math.sin(t*4.2))*.035;c.fov=%d;c.position.set(a.x-sx*3.3-cz*.75+bx,a.y+1.45+by,a.z-cz*3.3+sx*.75);{const d=Math.hypot(hx-a.x,hz-a.z),gx=(hx-a.x)/d,gz=(hz-a.z)/d;c.lookAt(a.x+(sx*.45+gx*.55)*18,a.y+(innerWidth<innerHeight?3.3:2.7),a.z+(cz*.45+gz*.55)*18);};c.updateProjectionMatrix();};return {lamparas:L.length,colina:[hx,yy,hz].map(Math.round),yo:[a.x,a.z].map(Math.round)};})()""".replace("c.fov=%d", "c.fov=" + str(58 if ANC<ALT else 46))
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        ctx=await b.new_context(viewport={'width':ANC,'height':ALT},device_scale_factor=2,is_mobile=True,has_touch=True); await ctx.route('**/*',servir); await ctx.add_init_script(INI%json.dumps(APAR[AP])); pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
        print('entró',await entrar1(pg,'hero')); await pg.evaluate(APAGAR); await pg.evaluate("__dbg.S().moodForce=['night',1];0"); await pg.evaluate(ADELANTAR)
        for _ in range(8): await pg.evaluate(LIMPIAR); await pg.wait_for_timeout(500)
        # sale de la plataforma del inicio, sigue el camino
        await pg.evaluate("(()=>{const S=__dbg.S(),a=S.av.position,Q=S.allPts.filter(p=>p[1]<a.z-5).sort((p,q)=>q[1]-p[1]),q=Q[0],r=Q.find(p=>p[1]<q[1]-14);a.x=q[0];a.z=q[1];a.y=S.W.hAt(a.x,a.z);S.gy=null;S.yaw=Math.atan2(r[0]-q[0],r[1]-q[1]);S.camYaw=0;})()")
        print(await pg.evaluate(ARMA),flush=True)
        await pg.evaluate("(()=>{window.requestAnimationFrame=()=>0;window.__c=performance.now();performance.now=()=>window.__c;})()"); t0=time.time()
        for i in range(N):
            d=await pg.evaluate("""([i,paso])=>{const S=__dbg.S();const dt=1/24;for(let q=0;q<paso;q++){window.__c+=1000*dt;S.last=window.__c-1000*dt;S.camYaw=0;const Q=S.allPts,a=S.av.position;let m=null;for(const p of Q)if(p[1]<a.z-3&&(!m||p[1]>m[1]))m=p;const w=Math.atan2(m[0]-a.x,m[1]-a.z);let e=w-S.yaw;while(e>Math.PI)e-=6.2832;while(e<-Math.PI)e+=6.2832;S.yaw+=e*.08;S.joy.y=-.62;S.joy.x=0;const x0=a.x,z0=a.z;W3.loop(window.__c);{const P=S.av.position,v=4.6*dt,k=window.__k||0;if(k>.7&&Math.hypot(P.x-x0,P.z-z0)<v*.6){P.x=x0+Math.sin(S.yaw)*v;P.z=z0+Math.cos(S.yaw)*v;P.y=S.W.hAt(P.x,P.z);}}try{__dbg.GUIA.cur=null}catch(e){}window.__esc((window.__k=(window.__k||0)+dt),dt);}
              const R=S.renderer;S.scene.updateMatrixWorld();window.__R.call(R,S.scene,S.camera);return R.domElement.toDataURL('image/jpeg',.93);}""",[i,PASO])
            open(f'{SAL}/{i:04d}.jpg','wb').write(base64.b64decode(d.split(',')[1]))
            if i in(0,N//2): print(i,round(time.time()-t0),flush=True)
        print('listo',round(time.time()-t0),errs); await b.close()
asyncio.run(main())
