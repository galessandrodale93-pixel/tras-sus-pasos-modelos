/* SOLO PARA CAPTURAS: no es el juego */
const ARM=[[1,'Poniendo el suelo',18,1500],[2,'Levantando las casas',38,2500],[3,'Plantando olivos',58,2500],[4,'Despertando a la gente',76,2500],[5,'Encendiendo las lámparas',90,2500],[6,'Último paso',99,2500]];
export function enter(){const kid=window.GAME.branch!=='ados',ov=document.createElement('div');ov.className='v3lobby';ov.innerHTML='<button class="lb-go" hidden></button>';document.body.appendChild(ov);const note={_t:'',get textContent(){return this._t;},set textContent(v){this._t=v;}};
 const U={ov,note,go:ov.querySelector('.lb-go'),et:0,prog(){},arm(n){this.etapa=ARM[n];},close(){ov.remove();document.body.insertAdjacentHTML('beforeend','<div id="mundoFalso" style="position:fixed;inset:0;z-index:9;background:#486;color:#fff;display:grid;place-items:center;font:800 22px Nunito">Acá abre el mundo · modo: '+JSON.stringify(window.KHMODO)+'</div>');}};
 import('./pesca/pesca.js').then(async m=>{const pz=m;pz.une(U,kid?'kids':'hero',!Object.keys(window.GAME.P().done||{}).length);const lento=+(new URLSearchParams(location.search).get('lento')||1);const z=s=>new Promise(r=>setTimeout(r,s*lento));const q=new URLSearchParams(location.search);
  if(q.get('falla')){U.prog(.3,'');await z(1500);U.go.hidden=false;U.go.textContent='Reintentar';note.textContent='Faltan 12 archivos (se cortó la conexión). Tocá «Reintentar».';U.go.dataset.x=1;return;}
  for(let i=0;i<=10;i++){U.prog(i/10,'');await z(500);}for(let i=0;i<6;i++){U.arm(i);await z(ARM[i][3]);}U.close();});}
window.W3={salir(){},stageShots(){}};
