const $=id=>document.getElementById(id)||document.createElement('div');
if(!window.L){$('map').textContent='O mapa não carregou. Verifique a internet e recarregue a página.';throw new Error('Leaflet indisponível')}
const map=L.map('map').setView([-8.055,-34.886],13);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap contributors',maxZoom:19}).addTo(map);
addEventListener('load',()=>map.invalidateSize());
if(window.ResizeObserver)new ResizeObserver(()=>map.invalidateSize()).observe($('map'));
const layer=L.layerGroup().addTo(map);
let point=null,selected=null,known=null,byId=new Map(),rowsAll=[],filtro='todas';
const names={buraco:'Buraco na via',iluminacao:'Iluminação pública',lixo:'Lixo acumulado',alagamento:'Alagamento',poste_caido:'Poste caído',outro:'Outro problema'};
const colors={emergencia:'#e5484d',alta:'#f08c1a',normal:'#2f7fd1'};
const labels={emergencia:'Emergência',alta:'Prioridade alta',normal:'Normal'};
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n};
function toast(msg){const t=$('toast');t.textContent=msg;t.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('show'),3800)}
function pulse(lat,lng,color){const m=L.marker([lat,lng],{icon:L.divIcon({className:'pulse',html:`<i style="--c:${color}"></i>`,iconSize:[40,40],iconAnchor:[20,20]}),interactive:false}).addTo(map);setTimeout(()=>m.remove(),3200)}

function select(lat,lng){
  point={lat,lng};if(selected)selected.remove();
  selected=L.circleMarker([lat,lng],{radius:10,color:'#fff',weight:3,fillColor:'#198957',fillOpacity:1}).addTo(map);
  $('coords').textContent=`Local confirmado: ${lat.toFixed(5)}, ${lng.toFixed(5)}`;$('coords').classList.add('ok');
}
map.on('click',e=>select(e.latlng.lat,e.latlng.lng));
$('gps').onclick=()=>{
  if(!navigator.geolocation)return toast('Geolocalização indisponível. Clique no mapa.');
  navigator.geolocation.getCurrentPosition(p=>{select(p.coords.latitude,p.coords.longitude);map.setView([point.lat,point.lng],16)},()=>toast('Não foi possível obter a localização. Clique no mapa.'));
};
$('demo').onclick=()=>{
  $('relato').value='Poste caído na calçada, com fios expostos e risco para pedestres.';
  $('bairro').value='Boa Vista';select(-8.0578,-34.8829);map.setView([-8.0578,-34.8829],15);
  if(!$('foto').files.length)toast('Exemplo preenchido. Falta adicionar a foto.');
};
$('foto').onchange=()=>{
  const file=$('foto').files[0];
  if(file){if($('preview').src.startsWith('blob:'))URL.revokeObjectURL($('preview').src);$('preview').src=URL.createObjectURL(file);$('preview').hidden=false}
};

// Ditado por voz (Chrome/Edge)
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
if(SR){
  const rec=new SR();rec.lang='pt-BR';rec.interimResults=false;let on=false;
  rec.onresult=e=>{const t=[...e.results].map(r=>r[0].transcript).join(' ').trim();$('relato').value=($('relato').value+' '+t).trim()};
  rec.onend=()=>{on=false;$('mic').classList.remove('rec');$('mic').textContent='🎤 Ditar'};
  rec.onerror=()=>toast('Não foi possível usar o microfone.');
  $('mic').onclick=()=>{if(on)return rec.stop();on=true;$('mic').classList.add('rec');$('mic').textContent='● Ouvindo…';try{rec.start()}catch{}};
}else $('mic').hidden=true;

// Reduz a foto antes de enviar (envio mais rápido, evita o limite de 6 MB)
async function comprimir(file){
  const bmp=await createImageBitmap(file),s=Math.min(1,1280/Math.max(bmp.width,bmp.height));
  const c=document.createElement('canvas');c.width=Math.round(bmp.width*s);c.height=Math.round(bmp.height*s);
  c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);
  return new Promise(r=>c.toBlob(r,'image/jpeg',.85));
}

async function resolver(id){
  try{const r=await fetch(`/api/ocorrencias/${id}/resolver`,{method:'POST'});if(!r.ok)throw 0;toast('Chamado marcado como resolvido.')}
  catch{toast('Não foi possível resolver. Adicione o endpoint no server.js.')}
}

function render(rows){
  rowsAll=rows;
  const open=rows.filter(r=>r.status!=='resolvido');
  if(known){const fresh=open.filter(r=>!known.has(r.id));if(fresh.length){const r=fresh[0];toast(`Nova ocorrência: ${names[r.categoria]||r.categoria} em ${r.bairro}`);pulse(r.lat,r.lng,colors[r.gravidade]||'#888')}}
  known=new Set(open.map(r=>r.id));byId=new Map(rows.map(r=>[r.id,r]));
  draw();
}
function draw(){
  const open=rowsAll.filter(r=>r.status!=='resolvido');
  $('total').textContent=open.length;
  $('urgentes').textContent=open.filter(r=>r.gravidade==='emergencia').length;
  $('altas').textContent=open.filter(r=>r.gravidade==='alta').length;
  // Barras por categoria
  const cnt={};open.forEach(r=>cnt[r.categoria]=(cnt[r.categoria]||0)+1);
  const max=Math.max(1,...Object.values(cnt));$('cats').replaceChildren();
  for(const [k,v] of Object.entries(cnt).sort((a,b)=>b[1]-a[1])){
    const row=el('div','cat'),bar=el('div','bar'),i=el('i');i.style.width=(v/max*100)+'%';bar.append(i);
    row.append(el('span',null,names[k]||k),bar,el('b',null,v));$('cats').append(row);
  }
  if(!open.length)$('cats').replaceChildren(el('p','muted','Sem dados ainda.'));
  // Mapa e lista, com filtro
  layer.clearLayers();$('list').replaceChildren();
  const rows=open.filter(r=>filtro==='todas'||r.gravidade===filtro);
  for(const r of [...rows].sort((a,b)=>String(b.criadoEm).localeCompare(String(a.criadoEm)))){
    const c=colors[r.gravidade]||'#888';
    const node=el('div','item');node.style.setProperty('--c',c);
    const title=el('b',null,names[r.categoria]||r.categoria);
    const chip=el('span','chip',labels[r.gravidade]||r.gravidade);chip.style.setProperty('--c',c);title.append(chip);
    const meta=el('span',null,`${r.bairro} · ${r.secretaria} · #${String(r.id).slice(0,8)}`);
    const btn=el('button','res','Marcar como resolvido');btn.type='button';btn.onclick=ev=>{ev.stopPropagation();resolver(r.id)};
    node.append(title,meta,btn);$('list').append(node);
    const popup=el('div');popup.append(title.cloneNode(true),document.createElement('br'),meta.cloneNode(true));
    const m=L.circleMarker([r.lat,r.lng],{radius:10,color:'#fff',weight:2,fillColor:c,fillOpacity:1}).addTo(layer).bindPopup(popup);
    node.onclick=()=>{map.flyTo([r.lat,r.lng],16);m.openPopup();$('map').scrollIntoView({behavior:'smooth',block:'center'})};
  }
  if(!rows.length)$('list').replaceChildren(el('p','empty',open.length?'Nenhum chamado neste filtro.':'Nenhuma ocorrência registrada ainda. Envie a primeira pelo formulário.'));
}
document.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{filtro=b.dataset.f;document.querySelectorAll('[data-f]').forEach(x=>x.classList.toggle('on',x===b));draw()});
$('fit').onclick=()=>{const pts=rowsAll.filter(r=>r.status!=='resolvido').map(r=>[r.lat,r.lng]);pts.length?map.fitBounds(pts,{padding:[40,40],maxZoom:16}):toast('Ainda não há ocorrências.')};
$('csv').onclick=()=>{
  const cols=['id','categoria','gravidade','bairro','secretaria','lat','lng','status','criadoEm'];
  const cell=v=>{v=String(v??'');if(/^[=+\-@]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'};
  const csv=[cols.join(','),...rowsAll.map(r=>cols.map(k=>cell(r[k])).join(','))].join('\n');
  const a=el('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv'}));a.download='ocorrencias-alo-cidade.csv';a.click();URL.revokeObjectURL(a.href);
};

const es=new EventSource('/api/eventos');
es.onmessage=e=>render(JSON.parse(e.data));
es.onopen=()=>$('connection').textContent='● Ao vivo';
es.onerror=()=>$('connection').textContent='Reconectando…';
fetch('/api/config').then(r=>r.json()).then(r=>$('storage').textContent=r.storage).catch(()=>{});

$('form').onsubmit=async e=>{
  e.preventDefault();
  if(!point){$('map').scrollIntoView({behavior:'smooth',block:'center'});return toast('Clique no mapa para confirmar a localização.')}
  const data=new FormData(e.target);data.append('lat',point.lat);data.append('lng',point.lng);
  $('submit').disabled=true;$('submit').textContent='Gemini analisando…';
  $('result').hidden=false;$('result').className='result loading';
  $('message').textContent='Analisando a imagem e consultando as ferramentas…';
  $('trace').replaceChildren(el('div','skel'),el('div','skel'),el('div','skel'));
  try{
    const f=$('foto').files[0];if(f){try{data.set('foto',await comprimir(f),'foto.jpg')}catch{}}
    const res=await fetch('/api/analisar',{method:'POST',body:data});
    const r=await res.json();
    const found=(r.trace||[]).flatMap(t=>t.resultado?.duplicadas||[]);
    const dup=!r.registro&&found.length>0;
    $('result').className='result '+(r.erro?'err':(dup||!r.registro)?'warn':'');
    const mensagem = r.erro || r.mensagem || 'Análise finalizada.';

$('message').textContent = mensagem
    .replace(/\*\*/g, '')
    .replace(/`/g, '')
    .replace(/^\s*\*\s+/gm, '• ');
    $('trace').replaceChildren();
    if(dup){
      const d=found[0];
      $('trace').append(el('p','ok-line dup',`Já existe um chamado aberto a ${d.distancia_m} m deste ponto (#${d.id.slice(0,8)}). Nenhum duplicado foi criado.`));
      const o=byId.get(d.id);if(o){map.flyTo([o.lat,o.lng],16);pulse(o.lat,o.lng,'#f08c1a')}
    }
    if(r.registro){
      const g=r.registro.gravidade,badges=el('div','badges');
      if(r.registro.categoria)badges.append(el('span','chip plain',names[r.registro.categoria]||r.registro.categoria));
      if(g){const ch=el('span','chip',labels[g]||g);ch.style.setProperty('--c',colors[g]||'#888');badges.append(ch)}
      if(r.registro.secretaria)badges.append(el('span','chip plain',r.registro.secretaria));
      $('trace').append(badges,el('p','ok-line','✓ Registro confirmado no banco: '+r.registro.id));
      map.setView([r.registro.lat,r.registro.lng],16);
      if(selected){selected.remove();selected=null}
      $('coords').textContent='Ou clique no mapa para marcar o local.';$('coords').classList.remove('ok');point=null;
    }
    for(const t of r.trace||[]){
      const d=el('details','trace'),s=el('summary',null,'Function Calling: '+t.tool);
      d.append(s,el('pre',null,JSON.stringify(t.resultado,null,2)));$('trace').append(d);
    }
  }catch(err){
    $('result').className='result err';$('message').textContent='Erro de conexão: '+err.message;$('trace').replaceChildren();
  }finally{
    $('submit').disabled=false;$('submit').textContent='✳ Analisar e registrar';
    $('result').scrollIntoView({behavior:'smooth',block:'nearest'});
  }
};