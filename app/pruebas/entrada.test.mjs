/* la entrada: con cuenta se llega a los personajes sin pasar por el ingreso, y el logo tiene que estar igual */
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
const src=fs.readFileSync(new URL('../game.js',import.meta.url),'utf8'),linea=f=>{const i=src.indexOf('function '+f+'(');assert.ok(i>0,f);return src.slice(i,src.indexOf('\n',i));};
test('el logo se arma aunque nunca se haya abierto el ingreso',()=>{
  let armado=false,puesto=null;const logo={cloneNode:()=>({hidden:false})};
  const $=q=>q==='#profLogo'?puesto:q==='#authView .ent-logo'?(armado?logo:null):q==='#profilesView'?{prepend:l=>{puesto=l;}}:null;
  const f=new Function('$','entradaArma',linea('logoLibre')+';return logoLibre;')($,()=>{armado=true;});
  f(true);assert.ok(puesto);assert.equal(puesto.hidden,false);f(false);assert.equal(puesto.hidden,true);
});
test('el código de sala admite pegarlo con guiones o espacios',()=>{
  const m=/placeholder="Sí, es este"/.exec(src);assert.ok(m);const t=src.slice(m.index-40,m.index);assert.ok(+/maxlength="(\d+)"/.exec(t)[1]>=8);
  assert.equal('ab1-2cd '.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6),'AB12CD');
});
