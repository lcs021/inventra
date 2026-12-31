/* =========================================================
   MENU LATERAL
   As páginas vêm de PAGS, SUBS e CATEG, no controle-avarias.html;
   quem pode ver cada uma vem de pags() e subs(). Aqui fica só o
   desenho e o comportamento.
   Três formatos, conforme a largura da janela:
     mais de 1000px  fixo, aberto ou compacto (a escolha fica guardada)
     761 a 1000px    compacto; aberto, passa por cima do conteúdo
     até 760px       gaveta lateral
   ========================================================= */
const MENU_CEL=760,MENU_TAB=1000;
let menuGav=false,navSg='',navPg='',voaT=0;
const menuMin=()=>innerWidth<=MENU_CEL?false:innerWidth<=MENU_TAB?!menuGav:(ls.get('menu')||(innerWidth<=1180?'min':'max'))==='min';
/* o que a pessoa abriu ou fechou no menu fica guardado neste aparelho */
const guarda=(k,v)=>{const l=new Set((ls.get(k)||'').split(',').filter(Boolean));if(v!==undefined){const [x,tem]=v;tem?l.add(x):l.delete(x);ls.set(k,[...l].join(','))}return l};

/* ---------- componentes ---------- */
const MIco={
  recolhe:'<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M9 4.5v15M16 9.5 13.5 12l2.5 2.5"/>',
  expande:'<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M9 4.5v15M13.5 9.5 16 12l-2.5 2.5"/>',
  aparencia:'<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17M12 7.5h7.2M12 12h8.5M12 16.5h7.2"/>',
  opcoes:'<path d="m8 9.5 4-4 4 4M8 14.5l4 4 4-4"/>',
  aparelhos:'<rect x="3" y="4.5" width="13" height="10" rx="1.5"/><path d="M7 19h5M9.5 14.5V19"/><rect x="16.5" y="9.5" width="5" height="10" rx="1.2"/>'};
const MenuContagem=()=>'<span class="mn-ct" hidden></span>';
/* s: [atributo, valor, texto, com contagem] */
const Submenu=(id,titulo,s,papel='')=>`<div class="mn-sub${s.length?'':' so'}" id="${id}"><div class="mn-sb-in"><span class="mn-sbt">${titulo}</span>${s.length?`<div class="mn-lista"${papel?` role="${papel}" aria-label="${titulo}"`:''}>${s.map(x=>`<button type="button" class="mn-sb" data-${x[0]}="${x[1]}"${papel?' role="radio"':''}><span>${x[2]}</span>${x[3]?MenuContagem():''}</button>`).join('')}</div>`:''}</div></div>`;
const MenuItem=({k,ico,tx,sub=[],papel})=>`<div class="mn-item" data-g="${k}"><div class="mn-lin"><button type="button" class="mn-bt" data-pag="${k}">${ico}<span class="mn-tx">${tx}</span>${MenuContagem()}</button>${sub.length?`<button type="button" class="mn-seta" data-abre="${k}" aria-controls="ms-${k}" aria-label="Mostrar ou esconder as opções de ${tx}">${I.chev}</button>`:''}</div>${Submenu('ms-'+k,tx,sub,papel)}</div>`;
const MenuGroup=(c,titulo,itens)=>itens?`<section class="mn-gr" data-c="${c}"><button type="button" class="mn-tit" data-cat><span>${titulo}</span>${I.chev}</button><div class="mn-cx"><div>${itens}</div></div></section>`:'';
const UserProfile=()=>`<div class="mn-conta" id="umenu" role="menu" aria-label="Conta" hidden></div><button type="button" class="mn-usr" id="ubt" aria-haspopup="menu" aria-expanded="false" aria-label="Opções da conta"><span class="mn-av" id="euAv"></span><span class="mn-id"><b id="euNome"></b><small id="euCargo"></small></span>${ic(MIco.opcoes)}</button>`;
const Sidebar=()=>`<div class="mn-cab"><span class="mn-logo" data-logo></span><b>Controle de Relatórios</b><button type="button" class="mn-rec" id="menuRec"></button></div><nav class="mn-corpo" id="navs" aria-label="Menu principal"></nav><div class="mn-pe">${UserProfile()}</div>`;

/* ---------- montagem ---------- */
function montaNav(){const L=pags(),item=k=>{const p=L.find(x=>x[0]===k);return p?MenuItem({k,ico:p[2],tx:p[1],sub:subs(k).map(x=>['sub',k+':'+x[0],x[1],x[0]==='entregas'])}):''};
  $('navs').innerHTML=item('i-geral')+CATEG.map(c=>MenuGroup(c[0],c[1],c[2].map(item).join(''))).join('')
    +MenuGroup('pr','Preferências',MenuItem({k:'aparencia',ico:ic(MIco.aparencia),tx:'Aparência',papel:'radiogroup',sub:[['tema','light','Tema claro'],['tema','dark','Tema escuro']]}))}
function pintaNav(){
  const at=pagMenu(),sb=subAt(),rail=menuMin(),sg=pags().map(p=>p[0]).join()+podeRegistrar+podeResumo;
  if(sg!==navSg){navSg=sg;montaNav()}
  /* mudou de módulo: abre o dele e fecha os outros */
  if(at!==navPg){navPg=at;ls.set('menu_ab',at);const c=CATEG.find(c=>c[2].includes(at));if(c)guarda('menu_fe',[c[0],false])}
  const ab=guarda('menu_ab'),fe=guarda('menu_fe'),pend=regs.filter(o=>sit(o)===0).length,tema=temaAt();
  document.querySelectorAll('.mn-gr').forEach(g=>{const f=fe.has(g.dataset.c)&&!rail;g.classList.toggle('fe',f);const b=g.querySelector('[data-cat]');b.setAttribute('aria-expanded',String(!f));b.tabIndex=rail?-1:0});
  document.querySelectorAll('.mn-item').forEach(g=>{const k=g.dataset.g,b=g.querySelector('.mn-bt'),x=g.querySelector('.mn-seta'),on=k===at;g.classList.toggle('ab',ab.has(k));g.classList.toggle('on',on);
    if(on)b.setAttribute('aria-current',x?'true':'page');else b.removeAttribute('aria-current');
    if(x){x.setAttribute('aria-expanded',String(ab.has(k)));x.tabIndex=rail?-1:0}
    g.querySelectorAll('[data-sub]').forEach(n=>{if(on&&n.dataset.sub===k+':'+sb)n.setAttribute('aria-current','page');else n.removeAttribute('aria-current')});
    g.querySelectorAll('[data-tema]').forEach(n=>n.setAttribute('aria-checked',String(n.dataset.tema===tema)));
    if(k==='i-Avaria')g.querySelectorAll('.mn-ct').forEach(c=>{c.hidden=!pend;c.textContent=pend;c.title=pend+(pend===1?' pendente':' pendentes')+' de entrega'})});
  return pend}
function pintaMenu(){const m=menuMin(),cel=innerWidth<=MENU_CEL,h=document.documentElement;if(innerWidth>MENU_TAB)menuGav=false;
  h.dataset.menu=m?'min':'max';h.toggleAttribute('data-gaveta',menuGav);
  const b=$('menuRec'),t=cel?'Fechar menu':m?'Expandir menu':'Recolher menu';b.innerHTML=cel?I.x:ic(m?MIco.expande:MIco.recolhe);b.setAttribute('aria-label',t);b.title=cel?t:t+' (Ctrl+B)';
  /* gaveta aberta: o que está atrás não recebe toque nem teclado */
  document.querySelectorAll('.main,#mnav').forEach(e=>e.inert=menuGav);$('menu').inert=cel&&!menuGav;
  if(!m)voa(null);return m}

/* ---------- abrir e recolher ---------- */
function abreGav(on){if(menuGav===on)return;menuGav=on;fechaU();pintaMenu();pintaNav();
  if(innerWidth<=MENU_CEL)(on?$('menuRec'):$('menuAbre')).focus({preventScroll:true})}
function alternaMenu(){if(innerWidth<=MENU_TAB)return abreGav(!menuGav);
  ls.set('menu',menuMin()?'max':'min');fechaU();pintaCab();invAltura();setTimeout(invAltura,220)}

/* compacto: as páginas do módulo aparecem ao lado do ícone */
function voa(g){clearTimeout(voaT);document.querySelectorAll('.mn-item.voa').forEach(x=>{if(x!==g)x.classList.remove('voa')});
  if(!g||!menuMin())return;const s=g.querySelector('.mn-sub'),r=g.querySelector('.mn-bt').getBoundingClientRect();g.classList.add('voa');
  s.style.top=Math.max(8,Math.min(s.classList.contains('so')?r.top+(r.height-s.offsetHeight)/2:r.top-6,innerHeight-s.offsetHeight-8))+'px'}

/* ---------- conta ---------- */
function fechaU(){$('umenu').hidden=true;$('ubt').setAttribute('aria-expanded','false')}
function abreU(){const u=$('umenu');if(!u.hidden)return fechaU();voa(null);
  u.innerHTML=`<div class="mn-quem"><b>${esc(eu.nome||'')}</b><small>${esc($('euCargo').textContent)}</small></div>`+[['todos',ic(MIco.aparelhos),'Sair de todos os aparelhos'],['sair',I.sair,'Sair do sistema']].map(x=>`<button type="button" role="menuitem" data-u="${x[0]}">${x[1]}<span>${x[2]}</span></button>`).join('');
  u.hidden=false;$('ubt').setAttribute('aria-expanded','true');u.querySelector('button').focus()}
async function sairTodos(){const r=await confirma({titulo:'Sair de todos os aparelhos?',texto:'<p>Sua conta será desconectada deste e de todos os outros aparelhos. Para voltar, é só entrar de novo.</p>',ok:'Sair de todos',aviso:true});if(r!=='ok')return;
  try{await sb.rpc('registrar_evento',{tipo:'logout_todos'})}catch(e){}
  try{const {error}=await sb.auth.signOut({scope:'global'});if(error)throw error}catch(e){return toast(erroMsg(e),'err','Não foi possível sair dos outros aparelhos')}
  sair()}

/* ---------- ligação dos eventos: uma vez só ---------- */
function ligaMenu(){const M=$('menu');M.innerHTML=Sidebar();
  $('menuRec').onclick=alternaMenu;$('menuAbre').onclick=()=>abreGav(true);$('menuFundo').onclick=()=>abreGav(false);$('ubt').onclick=abreU;
  $('umenu').onclick=e=>{const b=e.target.closest('[data-u]');if(!b)return;fechaU();abreGav(false);b.dataset.u==='todos'?sairTodos():sair()};
  $('navs').onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset,g=b.closest('.mn-item'),rail=menuMin();
    const alterna=k=>{guarda('menu_ab',[k,!guarda('menu_ab').has(k)]);pintaNav()};
    const foi=()=>{voa(null);abreGav(false);if(rail)b.blur()};
    if('cat' in d){const c=b.closest('.mn-gr').dataset.c;guarda('menu_fe',[c,!guarda('menu_fe').has(c)]);return pintaNav()}
    if(d.tema){poeTema(d.tema);return pintaNav()}
    if(d.abre)return alterna(d.abre);
    if(d.sub){vai(...d.sub.split(':'));return foi()}
    /* no compacto, o toque mostra as páginas; o segundo toque entra */
    if(rail&&(d.pag==='aparencia'||e.pointerType==='touch'&&SUBS[d.pag]&&!g.classList.contains('voa')))return voa(g);
    /* na gaveta, o módulo só abre e fecha; quem navega é a página escolhida */
    if(menuGav&&SUBS[d.pag])return alterna(d.pag);
    if(d.pag==='aparencia'||(d.pag===pagMenu()&&SUBS[d.pag]&&!rail&&subAt()==='lista'&&!invDet))return alterna(d.pag);
    vai(d.pag,'lista');foi()};
  M.addEventListener('pointerover',e=>{if(e.pointerType==='touch'||!menuMin())return;const g=e.target.closest('.mn-item');clearTimeout(voaT);if(g&&g.classList.contains('voa'))return;
    voaT=setTimeout(()=>voa(g),document.querySelector('.mn-item.voa')?110:40)});
  M.addEventListener('pointerleave',e=>{if(e.pointerType==='touch')return;clearTimeout(voaT);voaT=setTimeout(()=>voa(null),160)});
  M.addEventListener('focusin',e=>{const g=e.target.closest('.mn-item');if(menuMin()&&e.target.matches(':focus-visible'))voa(g)});
  M.addEventListener('focusout',e=>{if(!M.contains(e.relatedTarget)&&!M.matches(':hover'))voa(null)});
  $('navs').addEventListener('scroll',()=>voa(null),{passive:true});
  const fora=()=>{fechaU();voa(null)};
  addEventListener('pointerdown',e=>{if(!e.target.closest('.mn-pe'))fechaU();if(!e.target.closest('.mn-item'))voa(null)});addEventListener('blur',fora);
  addEventListener('keydown',e=>{if(!eu||$('tapp').hidden)return;
    if(e.key==='Escape'){if(!$('umenu').hidden){fechaU();$('ubt').focus()}else if(document.querySelector('.mn-item.voa'))voa(null);else if(menuGav)abreGav(false);return}
    if((e.key==='ArrowDown'||e.key==='ArrowUp')&&M.contains(e.target)){const c=e.target.closest('.mn-conta'),L=[...(c||M).querySelectorAll('button')].filter(b=>b.tabIndex>=0&&(c||!b.closest('.mn-conta'))&&b.checkVisibility({visibilityProperty:true})),i=L.indexOf(e.target)+(e.key==='ArrowDown'?1:-1);if(L[i]){e.preventDefault();L[i].focus()}}
    if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==='b'&&innerWidth>MENU_CEL){e.preventDefault();alternaMenu()}
    else if(e.key==='/'&&pag.startsWith('i-')&&!menuGav&&!e.target.closest('input,select,textarea,[contenteditable]')){e.preventDefault();$('invFr').focus();invPost({inv:'busca'})}});
  let faixa=()=>innerWidth<=MENU_CEL?0:innerWidth<=MENU_TAB?1:innerWidth<=1180?2:3,f0=faixa();
  addEventListener('resize',()=>{voa(null);const f=faixa();if(f===f0)return;f0=f;menuGav=false;pintaMenu();if(eu){pintaCab();invAltura()}})}
