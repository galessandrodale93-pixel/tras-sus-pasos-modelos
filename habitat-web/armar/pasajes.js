// Leer la Biblia, entender una cita escrita a mano y repartir un pasaje en varios días
const DB={},trae=u=>DB[u]??=fetch(u).then(r=>{if(!r.ok)throw Error(u);return r.json()}).catch(e=>{delete DB[u];throw e});
// los 66 libros van en 21 archivos: en cuál está cada uno. De cada libro, b = el texto por capítulo y x = otros pasajes que lo dicen
const EN=[0,1,2,3,4,4,5,5,5,6,6,7,7,8,8,8,8,9,10,11,11,11,12,13,13,14,14,15,15,15,15,15,15,15,15,15,15,15,15,16,16,17,17,18,18,18,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,20];
const biblia=async b=>WEB?trae(`/armar/b/${b}.json`):(await trae(`t/${EN[b]}.json`))[b].b;
const lin=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const ABR={gn:0,ex:1,lv:2,nm:3,dt:4,jos:5,jue:6,sal:18,salmo:18,sl:18,pr:19,prov:19,ec:20,cant:21,is:22,jer:23,lam:24,ez:25,dn:26,mt:39,mr:40,mc:40,lc:41,jn:42,hch:43,ro:44,rm:44,ga:47,ef:48,flp:49,fil:49,col:50,tit:55,heb:57,stg:58,jud:64,ap:65,apoc:65};
const UNO=[30,56,62,63,64];
const libro=s=>{const q=lin(s);if(!q)return -1;let i=LIB.findIndex(x=>lin(x)===q);if(i>=0)return i;if(q in ABR)return ABR[q];return q.replace(/^\d/,'').length>1?LIB.findIndex(x=>lin(x).startsWith(q)):-1};
const TERC={primera:1,segunda:2,tercera:3,'1ra':1,'2da':2,'3ra':3};
// «Salmo 23», «jn 3.16», «Filipenses», «Juan 13-17», «1ra de Corintios 13:4-8» → {b,c,a,e,c2}
function cita(s){let t=String(s).trim().replace(/[.;,]+$/,'').replace(/[–—]/g,'-').replace(/\s+/g,' ').replace(/^(?:san|sn) ?(?=mateo|marcos|lucas|juan)/i,'').replace(/^(primera|segunda|tercera|1ra|2da|3ra)\.? (?:de |a )?(?:los |las )?/i,(m,a)=>TERC[a.toLowerCase()]+' ').replace(/,? ?\bcap(?:[ií]tulos?)?\.? ?(?=\d)/i,' ').replace(/,? ?\b(?:vers[ií]culos?|vv?)\.? ?(?=\d)/i,':').replace(/ (?:al?|hasta) (?=\d)/gi,'-');
 const m=t.match(/^(\d?\s*[a-zñáéíóúü.]+(?:\s+[a-zñáéíóúü.]+)*)\s*(?:(\d+)(?:\s*[:.,]\s*(\d+)(?:\s*-\s*(\d+))?|\s*-\s*(\d+))?)?\s*$/i);if(!m)return null;const b=libro(m[1]);if(b<0)return null;
 const nc=CAP[b].length;let c=+m[2]||0,a=+m[3]||0,e=+m[4]||0,c2=+m[5]||0;
 if(UNO.includes(b)&&c&&!a){a=c;e=c2||c;c=1;c2=0}
 if(!c)return {b,c:1,c2:nc,a:0,e:0};if(c>nc)return null;
 if(c2)return {b,c,c2:Math.min(nc,Math.max(c,c2)),a:0,e:0};
 const nv=CAP[b][c-1];if(a>nv)return null;if(a&&!e)e=a;if(e&&e<a)[a,e]=[e,a];return {b,c,c2:c,a,e:Math.min(e,nv)}}
const nomL=b=>b===18?'Salmo':LIB[b];
const refP=p=>{const[b,c,a,e]=p,t=a===1&&e===CAP[b][c-1];return `${nomL(b)} ${UNO.includes(b)?'':c}${t&&!UNO.includes(b)?'':(UNO.includes(b)?'':':')+a+(e>a?'-'+e:'')}`};
const refH=d=>`${nomL(d.p[0])} ${UNO.includes(d.p[0])?'':d.p[1]+':'}${d.h[0]}${d.h[1]>d.h[0]?'-'+d.h[1]:''}`;
const aP=s=>{const x=cita(s);return x&&[x.b,x.c,x.a||1,x.e||CAP[x.b][x.c-1]]};
// en los salmos el título viene pegado al versículo 1: en la foto va sin él
const sinTit=(b,v,t)=>{if(b!==18)return t;t=t.replace(/ [A-ZÁÉÍÓÚ]{3,}$/,'').replace(/^[A-ZÁÉÍÓÚ]{3,} (?=[A-ZÁÉÍÓÚ¡¿])/,'');if(v!==1)return t;for(let i=0;i<3;i++){const n=t.replace(/^(?:(?:Para el|Al) (?:director|músico)|(?:Un )?(?:Salmo|Cántico|Canto|Canción|Oración|Alabanza|Poema|Masquil|Mictam)|De (?:David|Salomón|Asaf))\b[^.]*\. ?(?=\S)/,'');if(n===t)break;t=n}return t};
const frase=async d=>{const B=await biblia(d.p[0]),o=[];for(let v=d.h[0];v<=d.h[1];v++)o.push(sinTit(d.p[0],v,B[d.p[1]][v-1]||''));return o.join(' ').trim()};
// un capítulo por día si alcanza; si son menos capítulos que días, se reparten los versículos cortando donde termina una oración
async function reparte(x,n){const caps=[];for(let c=x.c;c<=x.c2;c++)caps.push(c);const B=await biblia(x.b);
 if(caps.length>=n)return caps.slice(0,n).map(c=>[x.b,c,1,CAP[x.b][c-1]]);
 const r=caps.map(c=>({c,a:x.a||1,e:x.e||CAP[x.b][c-1]})),tot=r.reduce((s,z)=>s+z.e-z.a+1,0);if(tot<n)return Array.from({length:n},()=>[x.b,r[0].c,r[0].a,r[0].e]);
 const k=r.map(()=>1);for(let q=n-r.length;q>0;q--){let j=0,mx=-1;r.forEach((z,i)=>{const w=(z.e-z.a+1)/k[i];if(w>mx&&z.e-z.a+1>k[i]){mx=w;j=i}});k[j]++}
 const o=[];r.forEach((z,i)=>{const L=B[z.c],m=k[i],len=z.e-z.a+1;let a=z.a;for(let j=1;j<=m;j++){let e=j===m?z.e:Math.round(z.a-1+len*j/m);if(j<m){const ok=v=>v>=a&&v<=z.e-(m-j)&&/[.?!]["”»’)]*$/.test(L[v-1]||'');for(const q of[0,1,-1,2,-2])if(ok(e+q)){e+=q;break}e=Math.min(Math.max(e,a),z.e-(m-j))}o.push([x.b,z.c,a,e]);a=e+1}});return o}
