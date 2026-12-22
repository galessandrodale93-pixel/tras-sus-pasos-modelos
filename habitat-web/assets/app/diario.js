/* Mi diario espiritual: escribir, buscar, editar y descargar. Se usa en la página del diario y en la solapa «Mi diario» de Tiempo con Dios.
   Cada persona ve solo lo suyo (colección CampusDiario). */
(function () {
var A=window.HabitatAuth,X=window.CampusExtra,esc=X.esc,HTML='<form class="dy-new" id="dyF"><h2 id="dyH">Nueva entrada</h2><input id="dyT" maxlength="160" placeholder="Título (por ejemplo: Lo que aprendí hoy)"><div class="dy-row"><input id="dyC" maxlength="80" placeholder="Cita bíblica (ej. Juan 15:5)"><input id="dyV" maxlength="600" placeholder="Versículo o frase que te marcó"></div><textarea id="dyX" placeholder="Escribí con libertad…" required></textarea><div class="qa-r"><small id="dyM" role="status"></small><span><button class="btn-s" type="button" id="dyCancel" hidden>Cancelar</button><button class="btn-done" type="submit">Guardar</button></span></div></form><div class="dy-side"><input id="dyS" type="search" placeholder="Buscar en mi diario…"><div id="dyL"><p class="cx-empty">Cargando tu diario…</p></div></div>';
var L=[],edit=null,$=function(i){return document.getElementById(i);};
function card(e){var f=e.f?X.fecha(e.f)+' '+e.f.getFullYear():'';return '<article class="dy-it" data-id="'+esc(e._id)+'"><small>'+esc(f)+(e.clase?' · '+esc(e.clase):'')+'</small><b>'+esc(e.title||'Sin título')+'</b>'+(e.cita||e.versiculo?'<blockquote>'+esc(e.versiculo||'')+(e.cita?' <cite>'+esc(e.cita)+'</cite>':'')+'</blockquote>':'')+'<p>'+esc(e.texto||'').replace(/\n/g,'<br>')+'</p><div class="dy-a"><button type="button" data-a="e">Editar</button><button type="button" data-a="d">Borrar</button></div></article>';}
function draw(){var t=($('dyS').value||'').toLowerCase();var F=L.filter(function(e){return !t||[e.title,e.texto,e.cita,e.versiculo,e.clase].join(' ').toLowerCase().indexOf(t)>=0;});$('dyL').innerHTML=F.length?F.map(card).join(''):'<p class="cx-empty">'+(L.length?'No encontramos entradas con esa búsqueda.':'Tu diario está vacío. Escribí tu primera entrada, o anotá algo en la pestaña “Mi diario” de cualquier clase.')+'</p>';}
async function load(){try{L=await X.diary(200);}catch(e){$('dyL').innerHTML='<p class="cx-empty">No pudimos cargar tu diario.</p>';return;}draw();}
function reset(){edit=null;$('dyF').reset();$('dyH').textContent='Nueva entrada';$('dyCancel').hidden=true;}
function montar(el){
if(!A||!A.loggedIn()){el.innerHTML='<p class="cx-empty" style="text-align:center">Tu diario se guarda en tu cuenta y solo lo ves vos.</p><p style="text-align:center"><a class="btn" href="/ingresar.html?ret='+encodeURIComponent('/intimidad.html')+'">Ingresar</a></p>';return;}
if($('dyF')){load();return;}
el.classList.add('dy');el.innerHTML=HTML;
$('dyS').addEventListener('input',draw);
$('dyCancel').onclick=reset;
$('dyF').addEventListener('submit',async function(ev){ev.preventDefault();$('dyM').textContent='Guardando…';
 try{await X.saveEntry({_id:edit&&edit._id,title:$('dyT').value,cita:$('dyC').value,versiculo:$('dyV').value,texto:$('dyX').value,programId:edit&&edit.programId,stepId:edit&&edit.stepId,clase:edit&&edit.clase,f:edit&&edit.f});$('dyM').textContent='Guardado.';reset();load();}catch(e){$('dyM').textContent='No se pudo guardar. Probá de nuevo.';}});
$('dyL').addEventListener('click',async function(ev){var b=ev.target.closest('button');if(!b)return;var id=b.closest('.dy-it').dataset.id,e=L.find(function(x){return x._id===id;});if(!e)return;
 if(b.dataset.a==='e'){edit=e;$('dyT').value=e.title||'';$('dyC').value=e.cita||'';$('dyV').value=e.versiculo||'';$('dyX').value=e.texto||'';$('dyH').textContent='Editar entrada';$('dyCancel').hidden=false;window.scrollTo({top:$('dyF').getBoundingClientRect().top+scrollY-(document.querySelector('.nt-nav')?170:90),behavior:'smooth'});}
 if(b.dataset.a==='d'){if(b.dataset.ok!=='1'){b.dataset.ok='1';b.textContent='¿Seguro? Tocá de nuevo';return;}try{await X.removeEntry(id);L=L.filter(function(x){return x._id!==id;});draw();}catch(e){b.textContent='No se pudo borrar';}}});
load();
}
function descargar(){var t='MI DIARIO ESPIRITUAL · HABITAT\n\n'+L.slice().reverse().map(function(e){return (e.f?X.fecha(e.f)+' '+e.f.getFullYear():'')+(e.clase?' · '+e.clase:'')+'\n'+(e.title||'')+'\n'+(e.versiculo?'«'+e.versiculo+'» '+(e.cita||'')+'\n':e.cita?e.cita+'\n':'')+'\n'+(e.texto||'')+'\n\n— — —\n';}).join('\n');
 var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'text/plain;charset=utf-8'}));a.download='mi-diario-habitat.txt';document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},500);}
window.HabitatDiario={montar:montar,descargar:descargar};
})();
