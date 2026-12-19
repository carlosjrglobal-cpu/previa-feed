'use strict';
const $=i=>document.getElementById(i),enc=new TextEncoder(),GUARDA='previa-feed';
let chave,base,arq,perfil,admin,atual=null,rolagem=0;const urls=new Map();
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const svg=d=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');for(const x of d){const p=document.createElementNS(s.namespaceURI,'path');p.setAttribute('d',x);s.append(p)}return s};
const IC={carrossel:['M8 8V4h12v12h-4','M4 8h12v12H4z'],video:['M4 5h16v14H4z','M10 9l5 3-5 3z'],curtir:['M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z'],comentar:['M20 12a8 8 0 1 0-3 6l3 1-1-3a8 8 0 0 0 1-4z'],enviar:['M21 3L3 10l7 3 3 7z','M21 3L10 13'],salvar:['M6 4h12v16l-6-5-6 5z'],ant:['M15 4l-8 8 8 8'],prox:['M9 4l8 8-8 8']};

async function abrir(nome){const ch=chave,r=await fetch(base+nome);if(!r.ok)throw Error('rede');const b=new Uint8Array(await r.arrayBuffer());
  return crypto.subtle.decrypt({name:'AES-GCM',iv:b.subarray(0,12),additionalData:enc.encode(nome)},ch,b.subarray(12))}
const url=(nome,tipo)=>{if(!urls.has(nome))urls.set(nome,abrir(nome).then(b=>URL.createObjectURL(new Blob([b],{type:tipo}))).catch(e=>{urls.delete(nome);throw e}));return urls.get(nome)};
const img=(nome,alt)=>{const i=el('img');i.alt=alt;i._f=nome;return i};
const carrega=e=>{if(e._f){const f=e._f;e._f=null;url(f,e.tagName=='VIDEO'?'video/mp4':'image/jpeg').then(u=>e.src=u).catch(()=>{e._f=f})}};
const olho=new IntersectionObserver(v=>v.forEach(x=>{if(x.isIntersecting)carrega(x.target)}),{rootMargin:'900px'});
const toca=new IntersectionObserver(v=>v.forEach(x=>{if(x.intersectionRatio<.5)x.target.pause()}),{threshold:[0,.5]});

async function entrar(login,senha){
  const id=hex(await crypto.subtle.digest('SHA-256',enc.encode(login))).slice(0,24);base=`f/${id}/`;
  const r=await fetch(base+'chave.json',{cache:'no-store'});
  if(r.status==404)throw Error('dados');if(!r.ok)throw Error('rede');
  const c=await r.json();arq=c.p;const m=await crypto.subtle.importKey('raw',enc.encode(senha),'PBKDF2',false,['deriveBits']);
  const k=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:b64(c.s),iterations:c.i},m,256);
  await usar(k);try{sessionStorage.setItem(GUARDA,JSON.stringify({base,arq,k:hex(k)}))}catch{}}
const bytes=h=>Uint8Array.from(h.match(/../g),x=>parseInt(x,16));
async function usar(k){chave=await crypto.subtle.importKey('raw',k,'AES-GCM',false,['decrypt']);
  let b;try{b=await abrir(arq)}catch(e){throw Error(e.message=='rede'?'rede':'dados')}
  const d=JSON.parse(new TextDecoder().decode(b));if(d.admin){admin=d;listar()}else{perfil=d;desenhar()}}
function listar(){atual=null;$('entrar').hidden=$('perfil').hidden=$('lista').hidden=$('voltar').hidden=true;$('app').hidden=$('clientes').hidden=false;document.querySelectorAll('video').forEach(v=>v.pause());
  document.title='Clientes';$('t-usuario').textContent='Admin';$('c-msg').textContent=admin.clientes.length?'Escolha um cliente para ver o feed.':'Nenhum cliente com postagem ainda.';
  $('c-lista').replaceChildren(...admin.clientes.map((c,i)=>{const b=el('button','cli'),s=el('span');s.append(el('b','',c.nome),el('small','',`${c.posts} ${c.posts==1?'publicação':'publicações'} · ${c.no_ar?'no ar':'ainda não publicado'}`));
    b.append(el('div','avatar',c.nome.slice(0,1).toUpperCase()),s,svg(IC.prox));b.onclick=()=>cliente(i,true);return b}));scrollTo(0,0)}
async function cliente(i,novo){const c=admin.clientes[i];$('c-msg').textContent='Abrindo...';
  try{base=c.base;arq=c.arq;rolagem=0;await usar(bytes(c.k));atual=i;if(novo)history.pushState({c:i},'','#cliente')}
  catch{$('c-msg').textContent=c.no_ar?'Não foi possível abrir agora. Confira a internet e tente de novo.':`O feed de ${c.nome} ainda não foi publicado. Publique pelo painel para abrir aqui.`}}

function avatar(d){d.replaceChildren();if(perfil.avatar){const i=img(perfil.avatar,'');d.append(i);carrega(i)}else d.textContent=perfil.nome.slice(0,1).toUpperCase()}
function desenhar(){
  $('entrar').hidden=$('clientes').hidden=true;$('app').hidden=false;document.title=`Prévia do feed · ${perfil.nome}`;
  $('t-usuario').textContent=perfil.usuario;$('nome').textContent=perfil.nome;$('bio').textContent=perfil.bio;avatar($('avatar'));
  const n=perfil.posts.length;$('qtd').textContent=n;$('qtd-t').textContent=n==1?'publicação':'publicações';
  $('aviso').textContent=`Esta é uma prévia, nada foi publicado ainda. Toque em uma arte para ver a legenda. Atualizado em ${perfil.atualizado}.`;
  const g=$('grade');g.replaceChildren();
  perfil.posts.forEach((p,i)=>{const b=el('button'),t=p.midias[0].video?'video':p.midias.length>1?'carrossel':'';
    b.setAttribute('aria-label',`Abrir publicação ${i+1} de ${n}`+(t?t=='video'?', vídeo':', carrossel':''));
    const m=img(p.mini,'');b.append(m);olho.observe(m);if(t)b.append(svg(IC[t]));
    b.onclick=()=>{rolagem=scrollY;history.pushState({c:atual,i},'','#publicacoes');ver(i)};g.append(b)});
  $('lista').replaceChildren(...perfil.posts.map(artigo));perfilVista()}
function perfilVista(){document.querySelectorAll('video').forEach(v=>v.pause());$('lista').hidden=true;$('perfil').hidden=false;$('voltar').hidden=!admin;$('voltar').setAttribute('aria-label','Voltar aos clientes');scrollTo(0,rolagem)}
function ver(i){$('perfil').hidden=true;$('lista').hidden=false;$('voltar').hidden=false;$('voltar').setAttribute('aria-label','Voltar ao perfil');const a=$('lista').children[i];if(a)a.scrollIntoView();
  a?.querySelectorAll('.leg').forEach(medir);$('lista').querySelectorAll('.leg').forEach(medir)}
function medir(l){const m=l.nextElementSibling;if(l.classList.contains('curta')&&m)m.hidden=l.scrollHeight<=l.clientHeight+2}

function artigo(p,i){
  const a=el('article');a.setAttribute('aria-label',`Publicação ${i+1}`);
  const q=el('div','quem'),av=el('div','avatar');avatar(av);q.append(av,perfil.usuario);
  const palco=el('div','palco'),tr=el('div','trilho'),n=p.midias.length,m0=p.midias[0];
  tr.style.aspectRatio=Math.max(m0.w/m0.h,m0.video?9/16:3/4);
  p.midias.forEach((m,k)=>{const s=el('div','slide');let e;
    if(m.video){e=el('video');e.controls=true;e.playsInline=true;e.loop=true;e.preload='metadata';e._f=m.video;url(m.img,'image/jpeg').then(u=>e.poster=u).catch(()=>{});toca.observe(e)}
    else e=img(m.img,`Arte ${k+1} de ${n} da publicação ${i+1}`);
    olho.observe(e);s.append(e);tr.append(s)});
  palco.append(tr);a.append(q,palco);
  if(n>1){const c=el('div','conta',`1/${n}`),pts=el('div','pontos');p.midias.forEach((_,k)=>pts.append(el('i',k?'':'on')));
    const ir=d=>tr.scrollBy({left:d*tr.clientWidth,behavior:'smooth'}),s=(k,d,r)=>{const b=el('button','seta '+k);b.setAttribute('aria-label',r);b.append(svg(IC[k=='a'?'ant':'prox']));b.onclick=()=>ir(d);return b};
    const A=s('a',-1,'Arte anterior'),P=s('p',1,'Próxima arte');A.disabled=true;
    tr.addEventListener('scroll',()=>{const k=Math.round(tr.scrollLeft/tr.clientWidth);c.textContent=`${k+1}/${n}`;[...pts.children].forEach((x,j)=>x.className=j==k?'on':'');A.disabled=!k;P.disabled=k==n-1},{passive:true});
    palco.append(c,A,P);a.append(pts)}
  const ac=el('div','acoes');for(const k of ['curtir','comentar','enviar','salvar'])ac.append(svg(IC[k]));a.append(ac);
  if(p.legenda){const l=el('div','leg curta'),b=el('b','',perfil.usuario+' ');l.append(b,p.legenda);const m=el('button','mais','Ver legenda inteira');
    m.onclick=()=>{l.classList.remove('curta');m.hidden=true};a.append(l,m)}
  return a}

addEventListener('popstate',async e=>{const s=e.state||{};
  if(admin){if(s.c==null)return listar();if(s.c!==atual){await cliente(s.c);if(atual!==s.c)return}}
  if(perfil)s.i!=null?ver(s.i):perfilVista()});
$('voltar').onclick=()=>history.back();
$('sair').onclick=()=>{try{sessionStorage.removeItem(GUARDA)}catch{}location.replace(location.pathname)};
$('ver').onclick=()=>{const s=$('senha'),v=s.type=='password';s.type=v?'text':'password';$('ver').textContent=v?'Ocultar':'Mostrar';$('ver').setAttribute('aria-pressed',v)};
$('form').onsubmit=async e=>{e.preventDefault();const l=$('login').value.normalize('NFD').replace(/[\u0300-\u036f\s]/g,'').toLowerCase(),s=$('senha').value.trim();
  if(!l||!s){$('erro').textContent='Preencha o login e a senha.';return}
  $('erro').textContent='';$('ok').disabled=true;$('ok').textContent='Entrando...';
  try{await entrar(l,s)}catch(x){$('erro').textContent=x.message=='dados'?'Login ou senha incorretos. Confira e tente de novo.':!window.isSecureContext?'Abra esta página pelo endereço que começa com https.':'Não foi possível carregar agora. Confira a internet e tente de novo.'}
  $('ok').disabled=false;$('ok').textContent='Entrar'};
(async()=>{if(location.hash)history.replaceState(null,'',location.pathname);
  try{const g=JSON.parse(sessionStorage.getItem(GUARDA));if(g?.arq){base=g.base;arq=g.arq;await usar(bytes(g.k));return}}catch{}
  $('entrar').hidden=false})();
