/* Robô de relatórios de avaria.
   MEMÓRIA: lê os relatórios de avaria já feitos (só na tela, nada é gravado), acha os casos parecidos com o que a
   pessoa contou e escreve com as frases dela. Nome, data, quantidade, pedido e peça do caso antigo são trocados pelos
   novos (ou viram ____). Frase que afirma um fato que não foi informado agora é descartada. */
(function(){
  const ETAPAS=[['receb','Recebimento','durante o recebimento'],['armaz','Armazenagem','na armazenagem'],['separ','Separação','durante a separação'],
    ['embal','Embalagem','durante a embalagem'],['exped','Expedição','na expedição'],['transp','Transporte','durante o transporte'],['devol','Devolução','na conferência da devolução']];
  const EMBS=[['integra','Íntegra','A embalagem estava íntegra.'],['danif','Danificada','A embalagem estava danificada.'],['viol','Violada','A embalagem estava violada.'],['sem','Sem embalagem','O material estava sem embalagem.']];
  const DESTS=[['semvenda','Sem condição de venda','o material não apresenta condição de venda e deve ser retirado do estoque disponível'],
    ['conserto','Vai para conserto','o material deve ser encaminhado para conserto e só deve retornar ao estoque após nova conferência'],
    ['garantia','Garantia do fornecedor','o material deve ser separado e encaminhado para análise de garantia do fornecedor'],
    ['estoque','Volta ao estoque','o material pode retornar ao estoque disponível para venda']];
  const FURO='____';
  const limpa=s=>String(s==null?'':s).replace(/\*/g,'').replace(/\s+/g,' ').trim();
  const frase=s=>limpa(s).replace(/[.;,\s]+$/,'');
  const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
  const acha=(L,k)=>L.find(x=>x[0]===k);
  const escRe=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');

  /* ---------- palavras ---------- */
  const sem=s=>String(s==null?'':s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const PARADAS=new Set('que com por para pra dos das nos nas uma uns umas mais mas foi foram ser sido sera era esta este esse essa isso isto estava estavam estao sua seu suas seus ele ela eles elas pelo pela pelos pelas como quando onde qual ate apos entre sobre sob tem ter tinha teve havia nao sem dia ano hoje mesmo mesma tambem muito cada'.split(' '));
  /* palavras diferentes para o mesmo fato */
  const IGUAIS={caiu:'queda',caida:'queda',caido:'queda',cair:'queda',derru:'queda',tomba:'queda',racha:'trinc',umida:'molha',agua:'molha',enfer:'ferru',oxida:'ferru',arran:'risca',risco:'risca',incom:'falta',empen:'torto',torta:'torto',entor:'torto',violo:'viola',furo:'furad',vazou:'vazan',vazam:'vazan',desca:'desca'};
  const raiz=w=>{const r=w.length>5?w.slice(0,5):w.replace(/s$/,'');return IGUAIS[r]||r};
  const toks=s=>(sem(s).match(/[a-z]{3,}/g)||[]).filter(w=>!PARADAS.has(w)).map(raiz);
  /* fatos: só entram no texto se a pessoa informou agora */
  const FATOS=new Set('queda trinc molha ferru risca falta torto viola furad vazan amass quebr rasga danif defei queim manch solda folga troca rouba furto extra impac bateu batid empil embal caixa receb armaz separ expe exped trans devol descar desco cobra adver punid culpa negli impru causa causo testa teste'.split(' '));
  const DECISAO=new Set(['separ','descar','devol','troca','embal','trans','exped']); // aceitos na conclusão: quem manda ali é o destino
  const GERAL=new Set(['peca','mater','produ','unida','item']);
  const CANAIS=new Set(['merca','livre','shope','mlv']);
  const NAO_NOME=new Set('mercado livre shopee mlv relatorio avaria inventario estoque recebimento expedicao separacao conferencia garantia gerente gerencia conferente comprador fornecedor fabricante loja matriz filial galpao deposito setor cliente transportadora correios nota fiscal pedido janeiro fevereiro marco abril maio junho julho agosto setembro outubro novembro dezembro segunda terca quarta quinta sexta sabado domingo'.split(' '));

  const frases=s=>String(s||'').replace(/\r/g,'').split(/(?<=[.!?])\s+(?=[*"“]?[A-ZÀ-Ý0-9*])|\n+/).map(x=>x.trim()).filter(Boolean);
  const semCor=s=>s.replace(/\*(?:(?:amarelo|verde|azul|rosa|laranja|vermelho):)?([^*\n]+)\*/g,'$1');
  const destDe=t=>{t=sem(t);if(/consert|repar(o|ad)|retific/.test(t))return'conserto';
    if(/garantia/.test(t)&&!/(sem|nao (tem|ha|possui|cobre)|fora d[ae]) (a )?garantia/.test(t))return'garantia';
    if(/(retorn|volt|devolv|reintegr)\w* (o material |a peca )?(ao|para o|no) (estoque|saldo)/.test(t)&&!/nao (pode|deve)/.test(t))return'estoque';
    if(/sem (a )?(condic|possibil)|descart|sucata|inutiliz|nao .{0,40}(venda|vendid|comerc)|improp/.test(t))return'semvenda';return''};

  /* ---------- memória ---------- */
  const NOME=/[A-ZÀ-Ý][a-zà-ÿ]+(?:\s+(?:d[aeo]s?\s+)?[A-ZÀ-Ý][a-zà-ÿ]+)*/g;
  function memoria(rows){
    const docs=[],minus=new Set(),df=new Map();
    (rows||[]).forEach(o=>{const d=o.dados||{},oc=String(d.oc||''),cons=String(d.cons||''),conc=String(d.conc||'');
      if(!(oc+cons+conc).trim())return;
      if(/^(Constatou-se a seguinte condição do material:|Após conferência, constatou-se que o material apresenta a seguinte condição:)/.test(cons))return; // texto padrão do robô: não é exemplo de escrita
      const tudo=[oc,cons,conc].join('\n'),letras=tudo.replace(/[^A-Za-zÀ-ÿ]/g,'');
      docs.push({id:o.id,ref:String(d.ref||''),tipo:d.tipo||'Avaria',sku:limpa(o.sku),produto:limpa(o.produto),caso:limpa(d.caso),oc,cons,conc,dest:destDe(conc),
        caps:letras.replace(/[^A-ZÀ-Ý]/g,'').length>letras.length*.6});
      (semCor(tudo).match(/(?<![A-Za-zÀ-ÿ])[a-zà-ÿ]{2,}/g)||[]).forEach(w=>minus.add(sem(w)))});
    const cont=new Map(),nomeOk=(n,d)=>{const w=sem(n).split(/\s+/).filter(x=>!/^d[aeo]s?$/.test(x));
      return w.length&&w.length<5&&w.every(x=>/^[a-z]{3,}$/.test(x)&&!minus.has(x)&&!NAO_NOME.has(x))&&!w.some(x=>sem(d.produto).split(/[^a-z]+/).includes(x))};
    docs.forEach(d=>{const L=new Set(),t=[d.oc,d.cons,d.conc].join('\n');
      for(const m of t.matchAll(/\*(?:(?:amarelo|verde|azul|rosa|laranja|vermelho):)?([^*\n]+)\*/g))if(/^[A-ZÀ-Ý]/.test(m[1].trim())&&nomeOk(m[1].trim(),d))L.add(m[1].trim());
      if(!d.caps)frases(semCor(t)).forEach(f=>{for(const m of f.matchAll(NOME))if(m.index>0&&nomeOk(m[0],d))L.add(m[0])});
      d.nomes=[...L];d.nomes.forEach(n=>cont.set(n,(cont.get(n)||0)+1));
      const pr=new Set(toks(d.produto));d.pr=pr;
      d.tk=new Map();toks(d.caso+' '+d.caso+' '+semCor(d.oc+' '+d.cons)).forEach(r=>{if(!pr.has(r))d.tk.set(r,(d.tk.get(r)||0)+1)});
      new Set([...toks(semCor(t)),...d.tk.keys()]).forEach(r=>df.set(r,(df.get(r)||0)+1))});
    const N=docs.length,idf=r=>Math.log(1+N/(1+(df.get(r)||0)));
    docs.forEach(d=>{let s=0;d.tk.forEach((q,r)=>{s+=((1+Math.log(q))*idf(r))**2});d.norma=Math.sqrt(s)||1});
    const casos=new Map();docs.forEach(d=>{const k=sem(d.caso);if(!k)return;const c=casos.get(k)||{t:d.caso,n:0};c.n++;casos.set(k,c)});
    const comeco=(k,re)=>{const c={};docs.forEach(d=>{const m=re.exec(semCor(d[k]).trim());if(m){const t=cap(m[1].toLowerCase());c[t]=(c[t]||0)+1}});const m=Object.entries(c).sort((a,b)=>b[1]-a[1])[0];return m&&m[1]>1?m[0]:''};
    const abreCons=comeco('cons',/^((?:foi |foram )?(?:constatad[oa]|verificad[oa]|identificad[oa]|constatou-se|verificou-se|constatamos|verificamos))\s+que\b/i),abreConc=comeco('conc',/^(diante d[a-zà-ÿ]+(?: [a-zà-ÿ]+){1,3}|(?:sendo|dessa|desta) (?:assim|forma)|portanto|com isso),/i);
    const porTipo={};docs.forEach(d=>porTipo[d.tipo]=(porTipo[d.tipo]||0)+1);
    return{n:N,abreCons,abreConc,docs,idf,minus,comum:r=>(df.get(r)||0)>=Math.max(2,N*.1),nomes:[...cont].sort((a,b)=>b[1]-a[1]).map(x=>x[0]),casos:[...casos.values()].sort((a,b)=>b.n-a.n),porTipo}}

  function parecidos(M,a,max){if(!M||!M.n)return[];const q=new Map();toks([a.dano,a.dano,a.causa].join(' ')).forEach(r=>q.set(r,(q.get(r)||0)+1));if(!q.size)return[];
    let nq=0;q.forEach((n,r)=>{nq+=((1+Math.log(n))*M.idf(r))**2});nq=Math.sqrt(nq)||1;
    return M.docs.filter(d=>d.id!==a.fora).map(d=>{let s=0;q.forEach((n,r)=>{const t=d.tk.get(r);if(t)s+=(1+Math.log(n))*(1+Math.log(t))*M.idf(r)**2});s/=nq*d.norma;
      return{d,p:s<.06?0:s+(d.tipo===(a.tipo||'Avaria')?.08:0)+(a.sku&&d.sku===limpa(a.sku)?.06:0)}}).filter(x=>x.p).sort((x,y)=>y.p-x.p).slice(0,max||8)}

  /* ---------- troca os dados do caso antigo pelos de agora ---------- */
  const MES='janeiro|fevereiro|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro';
  function adapta(f,d,a,v){const guarda=[],poe=x=>'\uE000'+String.fromCharCode(0xE100+guarda.push(x)-1)+'\uE001';let t=f;
    const prod=[v.sku,v.produto].filter(Boolean).join(' - ');
    if(d.produto.length>3){const p=escRe(d.produto).replace(/ /g,'\\s+');if(d.sku)t=t.replace(new RegExp(escRe(d.sku)+'\\s*[-–:]\\s*'+p,'gi'),()=>poe(prod||FURO));t=t.replace(new RegExp(p,'gi'),()=>poe(v.produto||prod||FURO))}
    if(d.sku)t=t.replace(new RegExp((d.sku.length<4?'((?:c[óo]d(?:igo)?\\.?|sku|material|pe[çc]a|produto|item)\\s*(?:n[ºo°.]*\\s*)?:?\\s*)':'()(?<![\\w/])')+escRe(d.sku)+'(?![\\w/])','gi'),(_,x)=>x+poe(v.sku||FURO));
    let dia='';const data=(x)=>{const k=x.replace(/\D/g,'').slice(0,4);if(!dia)dia=k;return poe(k===dia&&v.data?v.data:FURO)};
    t=t.replace(/(?<![\d/])(\d{1,2})[/.](\d{1,2})(?:[/.](\d{4}|\d{2}))?(?![\d/])/g,(x,p,q)=>+p&&+p<32&&+q&&+q<13?data(x):x);
    t=t.replace(new RegExp('(?<!\\d)\\d{1,2}º? de (?:'+MES+')(?: de \\d{4})?','gi'),x=>data(x));
    t=t.replace(/(?<![\w/])\d{1,5}\s*(?:\([^)]*\)\s*)?(unidades?|unid\.?|un\.?|peças?|pçs?\.?)(?![a-zà-ÿ])/gi,(x,u)=>poe(v.q?v.q+' '+(/^p/i.test(u)?(v.q===1?'peça':'peças'):(v.q===1?'unidade':'unidades')):FURO+' '+u));
    t=t.replace(/R\$\s*[\d.,]*\d/g,()=>poe('R$ '+FURO));
    t=t.replace(/((?:pedido|venda|compra)\s*(?:n[ºo°.]*\s*|número\s*)?:?\s*#?)([A-Z0-9-]*\d[A-Z0-9-]*)/gi,(_,x)=>x+poe(v.ped||FURO));
    [...v.nomes(d)].sort((x,y)=>y.length-x.length).forEach(n=>{t=t.replace(new RegExp('(?<![A-Za-zÀ-ÿ])'+escRe(n)+'(?![A-Za-zÀ-ÿ])','g'),()=>poe(v.pessoa(n)))});
    t=t.replace(/[A-Za-z]*\d[\w.,/:-]*\d|[A-Za-z]*\d[A-Za-z]*/g,()=>poe(FURO));
    const furos=guarda.filter(x=>x.includes(FURO)).length;
    return{cru:t.replace(/\uE000.\uE001/g,' '),furos,texto:t.replace(/\uE000(.)\uE001/g,(_,c)=>guarda[c.charCodeAt(0)-0xE100])}}

  /* a frase só passa se não afirmar nada que não foi informado */
  function serve(M,d,cru,v,conc,fixo){const ts=toks(semCor(cru));if(ts.length<2)return false;let fora=0;
    const ini=/^[*"“\s]*([A-ZÀ-Ý][a-zà-ÿ]+)/.exec(semCor(cru));
    if(ini){const w=sem(ini[1]);if(!M.minus.has(w)&&!M.comum(raiz(w))&&!v.tem.has(raiz(w))&&!PARADAS.has(w)&&w.length>2)return false}
    for(const r of ts){if(v.tem.has(r))continue;
      if(d.pr.has(r)||CANAIS.has(r)&&!v.canal.has(r))return false;
      if(FATOS.has(r)&&!(conc&&DECISAO.has(r)))return false;
      if(!M.comum(r))fora++}
    const neg=sem(semCor(cru)).match(/\b(nao|sem|nenhum\w*)\s+(?:\w+\s+){0,2}?(\w{4,})/g)||[];
    if(!conc&&neg.some(n=>toks(n).some(r=>FATOS.has(r)))&&!/\b(nao|sem)\b/.test(v.dito))return false;
    return fora<=(d.caps?0:ts.length*(fixo?.6:.34))}

  function gerar(a,M){
    const dano=frase(a.dano),causa=frase(a.causa),quem=limpa(a.quem),ped=limpa(a.ped),sku=limpa(a.sku),produto=limpa(a.produto);
    if(!dano)return{erro:'Diga ao robô o que aconteceu com a peça.'};
    const q=/^\d+$/.test(String(a.qtd||'').trim())?parseInt(a.qtd,10):0,tipo=a.tipo||'Avaria',canal=tipo==='Mercado Livre'?'do Mercado Livre':tipo==='Shopee'?'da Shopee':'';
    const dt=/^(\d{4})-(\d{2})-(\d{2})$/.exec(a.data||''),et=acha(ETAPAS,a.etapa),em=acha(EMBS,a.emb),de=acha(DESTS,a.dest),data=dt?`${dt[3]}/${dt[2]}/${dt[1]}`:'';
    const longo=dano.split(' ').length>9,danoFim=/^[A-ZÀ-Ý][a-zà-ÿ]/.test(dano)&&!longo&&!(M&&M.nomes.some(n=>dano.startsWith(n)))?dano.charAt(0).toLowerCase()+dano.slice(1):dano;
    const cobre=(t,x)=>{const T=new Set(toks(t)),X=toks(x).filter(r=>!GERAL.has(r));return!X.length||X.filter(r=>T.has(r)).length>=X.length*.65};
    const dito=[dano,causa,et&&et[2],em&&em[2]].filter(Boolean).join(' '),tem=new Set(toks(dito+' '+produto+' avaria material peca produto unidade'));
    const nova=d=>{const mapa=new Map();return{sku,produto,data,q,ped,tem,dito:sem(dito),canal:new Set(tipo==='Mercado Livre'?['merca','livre','mlv']:tipo==='Shopee'?['shope']:[]),nomes:()=>new Set([...d.nomes,...M.nomes]),
      pessoa:n=>{const k=[...mapa.keys()].find(x=>x===n||x.split(' ')[0]===n.split(' ')[0]);if(k)return mapa.get(k);const val=quem&&!mapa.size?quem:FURO;mapa.set(n,val);return val}}};
    const lista=M?parecidos(M,{dano,causa,tipo,sku,fora:a.fora},10):[],fixo=M&&a.mod&&M.docs.find(d=>d.id===a.mod);
    const fila=fixo?[fixo]:lista.map(x=>x.d),usadas=new Set();
    const pega=(d,campo,v)=>frases(d[campo]).map(f=>{const x=adapta(f,d,a,v);return x.furos<3&&serve(M,d,x.cru,v,campo==='conc',!!fixo)?x.texto:''}).filter(Boolean);

    /* descrição */
    const falta=/\b(falt|incomplet|ausen|veio sem|sem )/.test(sem(dano));
    const alvo=(q?`${q} ${q===1?'unidade':'unidades'} do material`:'material')+([sku,produto].filter(Boolean).length?' '+[sku,produto].filter(Boolean).join(' - '):'');
    const nucleo=(data?`No dia ${data}, `:'')+(quem?`*${quem}* identificou`:'foi identificada')+(et?`, ${et[2]},`:'')+` ${falta?'irregularidade':'avaria'} ${q?'em':'no'} ${alvo}`+(longo?`. ${cap(dano)}.`:`: ${danoFim}.`);
    const base=cap(nucleo);let oc='';
    for(const d of fila.slice(0,4)){let L=pega(d,'oc',nova(d));if(!L.length)continue;let t=L.join(' ');
      const completo=(!data||t.includes(data))&&(!q||new RegExp('\\b'+q+' (unid|peça)').test(t))&&(!quem||t.includes(quem))&&(!et||cobre(t,et[2]));
      if(!completo){L=L.filter(f=>!(data&&f.includes(data))&&!f.includes(FURO)&&!(quem&&f.includes(quem)));if(!L.length)continue;t=base+' '+L.join(' ')}
      if(!cobre(t,dano))t+=longo?` ${cap(dano)}.`:` Foi verificado: ${danoFim}.`;
      oc=t;usadas.add(d);break}
    if(!oc)oc=base;
    if(canal&&(!new RegExp(canal.slice(3),'i').test(oc)||ped&&!oc.includes(ped)))oc+=` Ocorrência referente à operação ${canal}${ped?`, pedido nº ${ped}`:''}.`;
    if(causa&&!cobre(oc,causa))oc+=` Causa informada: ${causa}.`;

    /* constatação */
    let cons='';
    for(const d of fila.slice(0,6)){let L=pega(d,'cons',nova(d));if(em)L=L.filter(f=>!/embalag|caixa/.test(sem(f)));if(!L.length)continue;cons=L.join(' ');usadas.add(d);break}
    if(!cobre(cons,dano))cons=(`${M&&M.abreCons||'Após conferência, constatou-se'} que o material apresenta a seguinte condição: ${danoFim}. `+cons).trim();
    if(em)cons+=' '+em[2];

    /* conclusão: o destino marcado manda; sem destino, vale o mais usado nos casos parecidos */
    let conc='',destSug='';let alvoD=de?de[0]:'';
    if(!alvoD&&fila.length){const voto={};(fixo?[{d:fixo,p:1}]:lista).forEach(x=>{if(x.d.dest)voto[x.d.dest]=(voto[x.d.dest]||0)+x.p});const m=Object.entries(voto).sort((x,y)=>y[1]-x[1])[0];if(m){alvoD=m[0];destSug=alvoD}}
    const fc=M&&alvoD?[...fila.filter(d=>d.dest===alvoD),...(de?M.docs.filter(d=>d.dest===alvoD&&d.id!==a.fora&&!fila.includes(d)).slice(0,40):[])]:[];
    for(const d of fc){const L=pega(d,'conc',nova(d));if(!L.length||destDe(L.join(' '))!==alvoD)continue;conc=L.join(' ');usadas.add(d);break}
    if(!conc){const D=acha(DESTS,alvoD);const ini=M&&M.abreConc||'Diante do que foi constatado';conc=D?`${ini}, ${D[2]}.`:ini+', o material deve permanecer separado até a definição do seu destino.'}

    const caso=cap(longo?frase(dano.split(/[,;.]/)[0]).split(' ').slice(0,9).join(' '):dano);
    const faltas=[!sku&&'código da peça',!dt&&'data',!q&&'quantidade',!et&&'onde foi percebido',canal&&!ped&&'nº do pedido',!quem&&'quem identificou',!em&&'embalagem',!causa&&'causa',!de&&'destino da peça'].filter(Boolean);
    return{oc,cons,conc,caso,faltas,furos:(oc+cons+conc).split(FURO).length-1,destSug:destSug?acha(DESTS,destSug)[1]:'',fontes:[...usadas].map(d=>({id:d.id,ref:d.ref,caso:d.caso}))};
  }
  window.ROBO={gerar,memoria,parecidos:(M,a,n)=>parecidos(M,a,n).map(x=>x.d),ETAPAS,EMBS,DESTS};
})();
