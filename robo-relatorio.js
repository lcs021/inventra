/* Robô de relatórios de avaria.
   1. LÊ todas as avarias já feitas (só na tela, nada é gravado) e transforma cada frase em molde: nome, data, quantidade,
      peça, pedido, etapa e o problema da peça viram lacunas.
   2. APRENDE o padrão de cada tipo (normal, Mercado Livre, Shopee) pelo que mais se repete.
   3. ESCREVE uma versão a partir de cada avaria do tipo, RELÊ e dá nota (segue o padrão? usou tudo? sobrou dado antigo?)
      e fica com a melhor. Fato que não foi informado não entra, a não ser que esteja em mais da metade das avarias do tipo;
      nesse caso o robô avisa para conferir. */
(function(){
  const ETAPAS=[['receb','Recebimento','durante o recebimento'],['armaz','Armazenagem','na armazenagem'],['separ','Separação','durante a separação'],
    ['embal','Embalagem','durante a embalagem'],['exped','Expedição','na expedição'],['transp','Transporte','durante o transporte'],['devol','Devolução','na conferência da devolução']];
  const EMBS=[['integra','Íntegra','A embalagem estava íntegra.'],['danif','Danificada','A embalagem estava danificada.'],['viol','Violada','A embalagem estava violada.'],['sem','Sem embalagem','O material estava sem embalagem.']];
  const DESTS=[['semvenda','Sem condição de venda','o material não apresenta condição de venda e deve ser retirado do estoque disponível'],
    ['conserto','Vai para conserto','o material deve ser encaminhado para conserto e só deve retornar ao estoque após nova conferência'],
    ['garantia','Garantia do fornecedor','o material deve ser separado e encaminhado para análise de garantia do fornecedor'],
    ['estoque','Volta ao estoque','o material pode retornar ao estoque disponível para venda']];
  const TIPOS=['Avaria','Mercado Livre','Shopee'],FURO='____';
  const limpa=s=>String(s==null?'':s).replace(/\*/g,'').replace(/\s+/g,' ').trim();
  const frase=s=>limpa(s).replace(/[.;,\s]+$/,'');
  const cap=s=>s.replace(/^([*"“\s]*)([a-zà-ÿ])/,(_,a,b)=>a+b.toUpperCase());
  const acha=(L,k)=>L.find(x=>x[0]===k);
  const escRe=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const L_='A-Za-zÀ-ÿ',INI='(?<!['+L_+'])',FIMP='(?!['+L_+'])';

  /* ---------- palavras ---------- */
  const sem=s=>String(s==null?'':s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const PARADAS=new Set('que com por para pra dos das nos nas uma uns umas mais mas foi foram ser sido sera era esta este esse essa isso isto estava estavam estao sua seu suas seus ele ela eles elas pelo pela pelos pelas como quando onde qual ate apos entre sobre sob tem ter tinha teve havia nao sem dia ano hoje mesmo mesma tambem muito cada'.split(' '));
  const IGUAIS={caiu:'queda',caida:'queda',caido:'queda',cair:'queda',derru:'queda',tomba:'queda',racha:'trinc',umida:'molha',agua:'molha',enfer:'ferru',oxida:'ferru',arran:'risca',risco:'risca',incom:'falta',empen:'torto',torta:'torto',entor:'torto',violo:'viola',furo:'furad',vazou:'vazan',vazam:'vazan',solta:'solto',suja:'sujo'};
  const raiz=w=>{if(/^descart/.test(w))return'descar';const r=w.length>5?w.slice(0,5):w.replace(/s$/,'');return IGUAIS[r]||r};
  const toks=s=>(sem(s).match(/[a-z]{3,}/g)||[]).filter(w=>!PARADAS.has(w)).map(raiz);
  /* problemas de peça: é o pedaço da frase que muda de um caso para outro */
  const DANO=new Set('trinc molha ferru risca falta torto viola furad vazan amass quebr rasga danif defei queim manch solto folga rompi parti estou estra sujo lasca desca desco'.split(' '));DANO.delete('desco');
  const FATOS=new Set([...DANO,...'queda solda troca rouba furto extra impac bateu batid empil embal caixa receb armaz separ expe exped trans devol descar desco cobra adver punid culpa negli impru causa causo testa teste clien'.split(' ')]);
  const DUROS=new Set('desco cobra adver punid culpa negli impru rouba furto extra'.split(' ')); // acusação ou desconto nunca entra sozinho
  const DECISAO=new Set(['separ','descar','devol','troca','embal','trans','exped']);
  const GERAL=new Set(['peca','mater','produ','unida','item']);
  const CANAIS=new Set(['merca','livre','shope','mlv']);
  const NAO_NOME=new Set('mercado livre shopee mlv relatorio avaria inventario estoque recebimento expedicao separacao conferencia garantia gerente gerencia conferente comprador fornecedor fabricante loja matriz filial galpao deposito setor cliente colaborador colaboradora funcionario funcionaria transportadora correios nota fiscal pedido janeiro fevereiro marco abril maio junho julho agosto setembro outubro novembro dezembro segunda terca quarta quinta sexta sabado domingo'.split(' '));
  const frases=s=>String(s||'').replace(/\r/g,'').split(/(?<=[.!?])\s+(?=[*"“]?[A-ZÀ-Ý0-9*])|\n+/).map(x=>x.trim()).filter(Boolean);
  const semCor=s=>s.replace(/\*(?:(?:amarelo|verde|azul|rosa|laranja|vermelho|roxo|cinza):)?([^*\n]+)\*/g,'$1');
  const destDe=t=>{t=sem(t);if(/\bnao (?:\w+ ){0,2}?(?:retorn|volt|reintegr)\w* (?:\w+ ){0,3}?(?:estoque|saldo|venda)/.test(t)&&!/consert|reparo|garantia/.test(t))return'semvenda';if(/consert|repar(o|ad)|retific/.test(t))return'conserto';
    if(/garantia/.test(t)&&!/(sem|nao (tem|ha|possui|cobre)|fora d[ae]) (a )?garantia/.test(t))return'garantia';
    if(/(retorn|volt|devolv|reintegr)\w* (o material |a peca )?(ao|para o|no) (estoque|saldo)/.test(t)&&!/nao (pode|deve)/.test(t))return'estoque';
    if(/sem (a )?(condic|possibil)|descart|sucata|inutiliz|nao .{0,40}(venda|vendid|comerc)|improp/.test(t))return'semvenda';return''};

  /* ---------- português do problema: "lente trincada" -> "a lente estava trincada" / "com a lente trincada" ---------- */
  const NAO_ADJ=new Set('lado entrada saida tecido pedido entradas saidas lados chegada mercado cuidado estado resultado segundo sentido embalado'.split(' '));
  const adj=w=>{const s=sem(w);return!NAO_ADJ.has(s)&&(/^[a-z]{3,}(ad|id)[oa]s?$/.test(s)||/^(tort|solt|incomplet|abert|suj|velh|errad|rot|mort|trocad|descobert|gast|sec|cur|froux)[oa]s?$/.test(s))};
  const verbo=w=>/^(caiu|veio|vieram|voltou|voltaram|chegou|chegaram|estava|estavam|esta|foi|foram|ficou|tinha|havia|faltou|partiu|rompeu|cairam)$/.test(sem(w))||/^[a-z]{3,}(ou|aram)$/.test(sem(w));
  function forma(x){let t=frase(x).replace(/^(?:o|a|os|as|um|uma)\s+(?=\S)/i,m=>/^(um|uma)/i.test(m)?'':m);
    const p0=t.split(' ')[0]||'';if(/^[A-ZÀ-Ý][a-zà-ÿ]*$/.test(p0))t=t.charAt(0).toLowerCase()+t.slice(1);
    const s=sem(t);
    const cab=/^(\S+)\s+(com\s+.+)$/i.exec(t);if(cab&&GERAL.has(raiz(sem(cab[1]))))t=cab[2];
    const cm=/^com\s+((?:o|a|os|as)\s+.+)$/i.exec(t);if(cm){const z=forma(cm[1]);if(/ estavam? /.test(z.C)&&!/^o material /.test(z.C))return{C:z.C,N:t}}
    if(/^(com|sem) /i.test(t))return{C:'o material estava '+t,N:t};
    if(/^faltando /.test(s))return{C:'o material estava '+t,N:t};
    if(/^falta(m)? /.test(s)){const r=t.replace(/^\S+\s+(de\s+)?/,'');return{C:'o material estava com falta de '+r,N:'com falta de '+r}}
    if(/^nao /.test(s))return{C:'o material '+t,N:', que '+t};
    const w=t.split(' ');
    if(w.length>1&&GERAL.has(raiz(sem(w[0])))&&adj(w[1])){const f=/as?$/.test(sem(w[1])),pl=/s$/.test(w[1]);return{C:`${f?'a':'o'}${pl?'s':''} ${w[0]} estava${pl?'m':''} ${w.slice(1).join(' ')}`,N:w.slice(1).join(' ')}}
    if(adj(w[0])){const f=/as?$/.test(sem(w[0])),pl=/s$/.test(w[0]);return{C:(f?(pl?'as peças estavam ':'a peça estava '):(pl?'os materiais estavam ':'o material estava '))+t,N:t}}
    if(/^(veio|voltou|chegou|retornou|estava|esta|ficou)$/.test(sem(w[0]))&&w.length>1){const z=forma(w.slice(1).join(' '));if(z.N)return{C:'o material '+t,N:z.N}}
    if(verbo(w[0]))return{C:'o material '+t,N:', que '+t};
    /* cada "nome + defeito" ligado por vírgula ou "e" */
    const art=/^(o|a|os|as)$/i.test(w[0])?w[0].toLowerCase():'';
    const partes=t.split(/\s*,\s*|\s+e\s+(?=\S+(?:\s+\S+){0,3})/),um=p=>{const q=p.split(' ');let a='';if(/^(o|a|os|as)$/i.test(q[0]))a=q.shift().toLowerCase();
      const i=q.findIndex((y,k)=>k>0&&k<5&&adj(y));if(i<1||q.slice(0,i).some(verbo))return null;
      const f=/as?$/.test(sem(q[i])),pl=/s$/.test(q[i]),A=a||(f?'a':'o')+(pl?'s':'');return{C:`${A} ${q.slice(0,i).join(' ')} estava${pl?'m':''} ${q.slice(i).join(' ')}`,N:`${A} ${q.join(' ')}`}};
    if(!w.some((y,k)=>k>0&&verbo(y))||partes.every(p=>um(p))){const U=partes.map(um);
      if(U[0]){const j=k=>{let r='';partes.forEach((p,i)=>{const y=U[i]?U[i][k]:p;r+=i?(i===partes.length-1?' e ':', ')+y:y});return r};return{C:j('C'),N:'com '+j('N')}}
      if(!w.some(verbo))return{C:'o material apresentava '+t,N:'com '+t}}
    return{C:art||w.length>9?t:(/^\S+a$/.test(w[0])&&!/ma$/.test(w[0])?'a ':/^\S+s$/.test(w[0])||/^[A-ZÀ-Ý]/.test(w[0])||PARADAS.has(sem(w[0]))?'':'o ')+t,N:'',solta:true}}

  /* ---------- entende o relato escrito do jeito da pessoa ---------- */
  const NUMS={um:1,uma:1,dois:2,duas:2,tres:3,quatro:4,cinco:5,seis:6,sete:7,oito:8,nove:9,dez:10};
  function entende(txt,M,hoje){let t=' '+limpa(txt)+' ';const r={};const tira=(re,fn)=>{const m=re.exec(t);if(!m||fn(m)===false)return false;t=t.slice(0,m.index)+' '+t.slice(m.index+m[0].length);return true};
    const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`,H=hoje?new Date(hoje+'T12:00:00'):new Date(),
      dataOk=(y,m,d)=>{const z=new Date(y,m-1,d,12);return z.getMonth()===m-1&&z.getDate()===+d?z:null};
    tira(/(?:[,\s](?:no|em|do))?(?:\s+dia)?\s(\d{1,2})\/(\d{1,2})(?:\/(\d{4}|\d{2}))?(?!\d|\/)/i,m=>{let y=m[3]?+(m[3].length===2?'20'+m[3]:m[3]):H.getFullYear(),z=dataOk(y,+m[2],+m[1]);if(z&&!m[3]&&z>H)z=dataOk(y-1,+m[2],+m[1]);if(!z)return false;r.data=iso(z)})||
    tira(/\s(anteontem|ontem|hoje)(?=[\s,.])/i,m=>{const z=new Date(H);z.setDate(z.getDate()-({anteontem:2,ontem:1,hoje:0})[m[1].toLowerCase()]);r.data=iso(z)});
    tira(/[,\s](?:d[oa]\s+|n[oa]\s+)?(?:pedido|venda)\s*(?:n[ºo°.]*\s*|número\s*|numero\s*)?:?\s*#?([A-Z0-9-]*\d[A-Z0-9-]{3,})/i,m=>{r.ped=m[1]});
    tira(/\s(\d{1,5}|um|uma|dois|duas|tr[êe]s|quatro|cinco|seis|sete|oito|nove|dez)\s+(?:unidades?|unid\.?|un\.?|pe[çc]as?|p[çc]s?|itens|item)(?=[\s,.])(?:\s+d[eo](?=\s))?/i,m=>{r.qtd=String(NUMS[sem(m[1])]||+m[1])});
    /* quem percebeu: só com verbo de perceber; "Fulano derrubou" não vira "quem identificou" */
    const VE='(?:achou|identificou|viu|percebeu|encontrou|notou|verificou|constatou|avisou|informou)(?:\\s+que)?';
    tira(new RegExp('\\s(?:[oOaA]\\s+)?(?:colaboradora?\\s+|conferente\\s+|funcion[aá]ri[oa]\\s+)?([A-ZÀ-Ý][a-zà-ÿ]+(?:\\s+(?:d[aeo]s?\\s+)?[A-ZÀ-Ý][a-zà-ÿ]+){0,3})\\s+'+VE+'(?=\\s)'),m=>{if(NAO_NOME.has(sem(m[1])))return false;r.quem=m[1]});
    if(!r.quem&&M)for(const n of M.nomes)if(tira(new RegExp('\\s(?:[oa]\\s+)?(?:colaboradora?\\s+)?'+escRe(n)+'\\s+'+VE+'(?=\\s)','i'),()=>{r.quem=n}))break;
    tira(/[,\s]+(?:(?:e|a peça|o material|ela|ele)\s+)*(?:vai|foi|mandar|manda|enviar|encaminhar|segue|deve ir|separar)\s+(?:pra|para|p\/)\s+(?:a\s+|o\s+)?(garantia|conserto|reparo|descarte|estoque|sucata)(?:\s+do\s+fornecedor)?/i,m=>{const k=sem(m[1]);r.dest=k==='garantia'?'garantia':/consert|repar/.test(k)?'conserto':k==='estoque'?'estoque':'semvenda'})||
    tira(/[,\s]+(?:e\s+)?(?:volta|voltou|pode voltar|retorna)\s+(?:pro|para o|ao)\s+estoque/i,()=>{r.dest='estoque'})||
    tira(/[,\s]+(?:e\s+)?(?:est[áa]\s+|ficou\s+)?(?:sem\s+condi[çc](?:[ãa]o|[õo]es)\s+(?:de|para)\s+(?:a\s+)?venda|n[ãa]o\s+d[áa]\s+(?:pra|para)\s+vender)/i,()=>{r.dest='semvenda'});
    tira(/[,\s]+(?:(?:por\s+causa|devido)\s+(?:d[eoa]s?|a[os]?|à)|porque|pois|causa:)\s+([^,.;]+)/i,m=>{r.causa=m[1].trim()});
    const antes=t;
    if(!tira(/[,\s]+(?:(?:e|com|mas)\s+)?(?:a\s+)?(?:embalagem|caixa)\s+(?:estava\s+|est[áa]\s+|veio\s+)?([íi]ntegra|intacta|boa|perfeita|ok|amassada|danificada|rasgada|molhada|violada|aberta)(?:\s+e\s+(?:amassada|danificada|rasgada|molhada|violada|aberta|riscada|suja|furada))?(?=[\s,.])/i,m=>{const k=sem(m[1]);if(!m.index&&!/^(integra|intacta|boa|perfeita|ok)$/.test(k))return false;r.emb=/^(integra|intacta|boa|perfeita|ok)$/.test(k)?'integra':/violada|aberta/.test(k)?'viol':'danif'}))
      tira(/[,\s]+(?:e\s+)?sem\s+(?:a\s+)?(?:embalagem|caixa)(?=[\s,.])/i,()=>{r.emb='sem'});
    if(r.emb&&!toks(t).some(x=>DANO.has(x))){t=antes;delete r.emb} // a embalagem é o próprio problema
    tira(/\s(?:o\s+)?cliente\s+(?:devolveu|retornou)(?:\s+(?:o material|a pe[çc]a|o produto))?(?=\s)/i,()=>{r.etapa='devol'});
    const ET=[['receb','recebimento|receber|chegada'],['armaz','armazenagem|estocagem|armazenamento'],['separ','separa[çc][ãa]o|separar'],['embal','embala[gr]\\w*'],['exped','expedi[çc][ãa]o'],['transp','transporte'],['devol','devolu[çc][ãa]o']];
    for(const [k,p] of ET)if(tira(new RegExp('[,\\s]+(?:(?:na|no)\\s+(?:hora|momento|conferência|conferencia|processo)\\s+d[eao]|durante\\s+[oa]|n[ao]|ao)\\s+(?:'+p+')(?=[\\s,.])','i'),()=>{r.etapa=k}))break;
    t=t.replace(/\s+/g,' ').replace(/\s+([,.;])/g,'$1').replace(/([,.;])(?:\s*[,.;])+/g,'$1').replace(/^[\s,.;]+|[\s,.;]+$/g,'').replace(/^(?:e|que|o|a)\s+(?=com |sem )/i,'').replace(/\s+(?:e|com|que|de|na|no|o|a)$/i,'').replace(/^(?:e|que|de)\s+/i,'');
    r.dano=toks(t).length?t:frase(txt);return r}

  /* ---------- lacunas ---------- */
  const S={data:'\uE010',outra:'\uE011',q:'\uE012',qp:'\uE013',sku:'\uE014',prod:'\uE015',cod:'\uE016',ped:'\uE017',furo:'\uE018',C:'\uE01A',N:'\uE01B',et:'\uE01C',solo:'\uE01D',V:'\uE01E'},P0=0xE020;
  const TEM=/[\uE010-\uE02F]/,MES='janeiro|fevereiro|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro';
  const CORTE=/\s*(?:[,.;:!?]|$)|\s+(?:e\s+)?(?:sem\s+(?:condi|possib)|n[ãa]o\s|ficando\s|ficou\s|impossib|impedindo|tornando|o\s+que\s)/i;
  function molde(f,d,nomesRe){let t=f,dia='',m;const pess=[];
    if(d.produto.length>3){const p=escRe(d.produto).replace(/ /g,'\\s+');if(d.sku)t=t.replace(new RegExp(escRe(d.sku)+'\\s*[-–:]?\\s*'+p,'gi'),S.cod);t=t.replace(new RegExp(p,'gi'),S.prod)}
    if(d.sku)t=t.replace(new RegExp((d.sku.length<4?'((?:c[óo]d(?:igo)?\\.?|sku|material|pe[çc]a|produto|item)\\s*(?:n[ºo°.]*\\s*)?:?\\s*)':'()(?<![\\w/])')+escRe(d.sku)+'(?![\\w/])','gi'),(_,x)=>x+S.sku);
    const data=x=>{const k=x.replace(/\D/g,'').slice(0,4);if(!dia)dia=k;return k===dia?S.data:S.outra};
    t=t.replace(/(?<![\d/])(\d{1,2})[/.](\d{1,2})(?:[/.](\d{4}|\d{2}))?(?![\d/])/g,(x,p,q)=>+p&&+p<32&&+q&&+q<13?data(x):x)
      .replace(new RegExp('(?<!\\d)\\d{1,2}º? de (?:'+MES+')(?: de \\d{4})?','gi'),x=>data(x))
      .replace(/(?<![\w/])(?:\d{1,5}|uma?(?= unid)|duas(?= unid)|tr[êe]s(?= unid))\s*(?:\([^)]*\)\s*)?(unidades?|unid\.?|un\.?|peças?|pçs?\.?)(?![a-zà-ÿ])/gi,(x,u)=>/^p/i.test(u)?S.qp:S.q)
      .replace(/R\$\s*[\d.,]*\d/g,'R$ '+S.furo)
      .replace(/((?:pedido|venda|compra)\s*(?:n[ºo°.]*\s*|número\s*)?:?\s*#?)([A-Z0-9-]*\d[A-Z0-9-]*)/gi,(_,x)=>x+S.ped);
    if(nomesRe)t=t.replace(nomesRe,n=>{let i=pess.findIndex(x=>x===n||x.split(' ')[0]===n.split(' ')[0]);if(i<0)i=pess.push(n)-1;return String.fromCharCode(P0+Math.min(i,15))});
    t=t.replace(/[A-Za-z]*\d[\w.,/:-]*\d|[A-Za-z]*\d[A-Za-z]*/g,S.furo);
    /* "do farol" -> "do material": o nome curto da peça antiga não pode sobrar */
    const p1=(d.produto.match(/[A-Za-zÀ-ÿ]{4,}/)||[''])[0];
    if(p1)t=t.replace(new RegExp(INI+'(o|a|do|da|no|na|ao|à|pelo|pela)\\s+'+escRe(p1)+FIMP,'gi'),(x,a)=>a+(/a$|à$/i.test(a)?' peça':' material'));
    /* o problema da peça */
    const dr=new Set(toks(d.caso).filter(r=>!GERAL.has(r)&&!d.pr.has(r)&&!CANAIS.has(r)&&!/^(separ|receb|devol|exped|trans|armaz|embal|mater|unida)$/.test(r))),eD=s=>toks(s).some(r=>DANO.has(r)||dr.has(r));
    const troca=(re,slot,rel)=>{re.lastIndex=0;while((m=re.exec(t))){const a=m.index+m[0].length,resto=t.slice(a),c=CORTE.exec(resto),seg=resto.slice(0,c?c.index:resto.length);if(!seg||!eD(seg)||seg.split(' ').length>18){re.lastIndex=m.index+Math.max(1,m[0].length);continue}
        const u=Math.max(...[...seg].map((ch,i)=>TEM.test(ch)?i:-1));
        if(u>=0){const z=/^([*\s]*)(?:que\s+)?((?:estava|veio|chegou|voltou|encontrava-se)m?|vieram|chegaram|voltaram)?\s*(.*)$/i.exec(seg.slice(u+1));if(!z||!eD(z[3])){re.lastIndex=a;continue}
          t=t.slice(0,a)+seg.slice(0,u+1)+(z[1].includes('*')?'*':'')+' '+(z[2]?S.V+' ':'')+S.N+resto.slice(seg.length);return true}
        const vb=/^(estava|veio|chegou|voltou|vieram|chegaram|est[áa]|ficou|apresenta)/i.test(seg);
        t=t.slice(0,m.index)+(rel&&vb?S.N:m[1]+slot)+resto.slice(seg.length);return true}return false};
    const curta=t.replace(/[.!]+$/,'').split(' ').length<6&&eD(t)&&!TEM.test(t);
    if(curta)t=S.solo+'.';
    else troca(new RegExp(INI+'(que\\s+)','gi'),S.C,true)||troca(new RegExp(INI+'()(?:com|apresentando|apresentava|apresenta|por\\s+estar|devido\\s+a)\\s+','gi'),S.N)||
      troca(new RegExp('()'+INI+'(?:o|a|os|as)\\s+(?:[^\\s,.;]+\\s+){1,6}?(?:estavam?|est[áa]|veio|vieram|chegou|chegaram|voltou|voltaram|encontra(?:va)?-se)\\s+','gi'),S.C);
    /* etapa: lacuna que some quando não foi informada */
    t=t.replace(/(,?\s*)(?:durante|n[ao])\s+(?:[oa]\s+)?(?:(?:processo|hora|momento|conferência)\s+d[eao]\s+)?(recebimento|armazenagem|separação|embalagem|expedição|transporte|devolução)(?:\s+(?:do|dos)\s+(?:material|materiais|produto|pedido(?!\s*\uE017)))?(?![A-Za-zÀ-ÿ])/i,(x,v)=>S.et+(v.includes(',')?'':''));
    return t.replace(/[ \t]+/g,' ').trim()}

  /* ---------- memória ---------- */
  const NOME=/[A-ZÀ-Ý][a-zà-ÿ]+(?:\s+(?:d[aeo]s?\s+)?[A-ZÀ-Ý][a-zà-ÿ]+)*/g,CAMPOS=['oc','cons','conc'];
  /* frases dos robôs antigos: não são exemplo do jeito da pessoa */
  const DE_ROBO=/apresenta a seguinte condição|constatou-se a seguinte condição|causa informada:|ocorrência referente à operação|foi verificado: |^\s*relato: |deve permanecer separado até a definição do seu destino|só deve retornar ao estoque após nova conferência|deve ser retirado do estoque disponível|separado e encaminhado para análise de garantia|pode retornar ao estoque disponível para venda/i;
  const pares=t=>{const w=(sem(t).match(/[a-z]+|[\ue010-\ue02f]/g)||[]);const L=['^ '+(w[0]||'')];for(let i=1;i<w.length;i++)L.push(w[i-1]+' '+w[i]);return[...new Set(L)]};
  function memoria(rows){
    const docs=[],minus=new Set(),df=new Map();let robo=0;
    (rows||[]).forEach((o,ord)=>{const d=o.dados||{},x={};let sujo=false;CAMPOS.forEach(k=>{x[k]=String(d[k]||'').replace(/\*#[0-9a-f]{6}:/g,'*').trim();if(DE_ROBO.test(x[k]))sujo=true});if(sujo){robo++;return}
      const tudo=[x.oc,x.cons,x.conc].join('\n');if(!tudo.trim())return;const letras=tudo.replace(/[^A-Za-zÀ-ÿ]/g,'');
      docs.push({id:o.id,ord,ref:String(d.ref||''),tipo:TIPOS.includes(d.tipo)?d.tipo:'Avaria',sku:limpa(o.sku),produto:limpa(o.produto),caso:limpa(d.caso),...x,dest:destDe(x.conc),
        caps:letras.replace(/[^A-ZÀ-Ý]/g,'').length>letras.length*.6});
      (semCor(tudo).match(/(?<![A-Za-zÀ-ÿ])[a-zà-ÿ]{2,}/g)||[]).forEach(w=>minus.add(sem(w)))});
    const cont=new Map(),nomeOk=(n,d)=>{const w=sem(n).split(/\s+/).filter(x=>!/^d[aeo]s?$/.test(x));
      return w.length&&w.length<5&&w.every(x=>/^[a-z]{3,}$/.test(x)&&!minus.has(x)&&!NAO_NOME.has(x))&&!w.some(x=>sem(d.produto).split(/[^a-z]+/).includes(x))};
    docs.forEach(d=>{const L=new Set(),t=[d.oc,d.cons,d.conc].join('\n');
      for(const m of t.matchAll(/\*(?:(?:amarelo|verde|azul|rosa|laranja|vermelho|roxo|cinza):)?([^*\n]+)\*/g))if(/^[A-ZÀ-Ý]/.test(m[1].trim())&&nomeOk(m[1].trim(),d))L.add(m[1].trim());
      const c=semCor(t);for(const m of c.matchAll(/(?:colaboradora?|conferente|funcion[aá]ri[oa])\s+([A-ZÀ-Ý][a-zà-ÿ]+(?:\s+[A-ZÀ-Ý][a-zà-ÿ]+)*)/g))if(nomeOk(m[1],d))L.add(m[1]);
      if(!d.caps)frases(c).forEach(f=>{for(const m of f.matchAll(NOME))if(m.index>0&&nomeOk(m[0],d))L.add(m[0])});
      d.nomes=[...L];d.nomes.forEach(n=>cont.set(n,(cont.get(n)||0)+1));
      d.pr=new Set(toks(d.produto));
      d.tk=new Map();toks(d.caso+' '+d.caso+' '+semCor(d.oc+' '+d.cons)).forEach(r=>{if(!d.pr.has(r))d.tk.set(r,(d.tk.get(r)||0)+1)});
      new Set([...toks(c),...d.tk.keys()]).forEach(r=>df.set(r,(df.get(r)||0)+1))});
    const N=docs.length,idf=r=>Math.log(1+N/(1+(df.get(r)||0)));
    docs.forEach(d=>{let s=0;d.tk.forEach((q,r)=>{s+=((1+Math.log(q))*idf(r))**2});d.norma=Math.sqrt(s)||1});
    const nomes=[...cont].sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
    const re=nomes.length?new RegExp(INI+'(?:'+[...nomes].sort((a,b)=>b.length-a.length).map(escRe).join('|')+')'+FIMP,'g'):null;
    /* "a colaboradora Fulana": guarda como cada nome costuma ser tratado */
    const gen=new Map();if(re)docs.forEach(d=>{for(const m of semCor([d.oc,d.cons,d.conc].join('\n')).matchAll(new RegExp('(?:'+INI+'(?:pel|d)?([oa])\\s+)(?:colaboradora?\\s+|conferente\\s+|funcion[aá]ri[oa]\\s+)?('+re.source+')','gi'))){const n=m[2].split(' ')[0];gen.set(n,(gen.get(n)||0)+(m[1].toLowerCase()==='a'?1:-1))}});
    /* moldes e o quanto cada pedaço se repete dentro do tipo */
    const est={},porTipo={};docs.forEach(d=>{porTipo[d.tipo]=(porTipo[d.tipo]||0)+1;d.T={};CAMPOS.forEach(k=>{const E=est[d.tipo+k]||(est[d.tipo+k]={n:0,b:new Map(),f:new Map()});
      const T=d.T[k]=frases(d[k]).map(f=>{const t=molde(f,d,re);return{t,b:pares(t),s:sem(t).replace(/[^a-z\ue010-\ue02f]+/g,' ').trim()}});if(!T.length)return;E.n++;
      new Set(T.flatMap(x=>x.b)).forEach(b=>E.b.set(b,(E.b.get(b)||0)+1));new Set(T.map(x=>x.s)).forEach(s=>E.f.set(s,(E.f.get(s)||0)+1))})});
    docs.forEach(d=>CAMPOS.forEach(k=>{const E=est[d.tipo+k];d.T[k].forEach(x=>{x.tip=x.b.reduce((s,b)=>s+E.b.get(b),0)/x.b.length/E.n;x.fixa=E.n>=3&&(E.f.get(x.s)/E.n>=.5||x.tip>=.62)})}));
    const M={n:N,robo,docs,idf,minus,gen,porTipo,comum:r=>(df.get(r)||0)>=Math.max(2,N*.1),nomes};return M}

  function pontos(M,a){const R=new Map();if(!M||!M.n)return R;const q=new Map();toks([a.dano,a.dano,a.causa].join(' ')).forEach(r=>q.set(r,(q.get(r)||0)+1));if(!q.size)return R;
    let nq=0;q.forEach((n,r)=>{nq+=((1+Math.log(n))*M.idf(r))**2});nq=Math.sqrt(nq)||1;
    M.docs.forEach(d=>{if(d.id===a.fora)return;let s=0;q.forEach((n,r)=>{const t=d.tk.get(r);if(t)s+=(1+Math.log(n))*(1+Math.log(t))*M.idf(r)**2});s/=nq*d.norma;if(s>=.06)R.set(d,s+(d.tipo===(a.tipo||'Avaria')?.3:0)+(a.sku&&d.sku===limpa(a.sku)?.06:0))});return R}
  const parecidos=(M,a,n)=>[...pontos(M,a)].sort((x,y)=>y[1]-x[1]||x[0].ord-y[0].ord).slice(0,n||8).map(x=>x[0]);

  /* ---------- preenche o molde ---------- */
  function enche(t,v){let furos=0;const F=x=>{if(x)return x;furos++;return FURO};
    t=t.replace(/(^|[^A-Za-zÀ-ÿ])(pel|d|)([oa])\s+colaboradora?(?=\s+\*?\uE020)/i,(x,a,p,g)=>{if(!v.quem||!v.gen)return x;const f=v.gen==='f',c=p+(p?'':g)===(p+(p?'':g)).toUpperCase()&&/[A-ZÀ-Ý]/.test(p||g);const r=p+(f?'a':'o');return a+(c?r.charAt(0).toUpperCase()+r.slice(1):r)+(f?' colaboradora':' colaborador')});
    t=t.replace(/(,?\s*)\uE01C(,?)/g,(x,a,b)=>v.et?(a.includes(',')||b?', ':' ')+v.et+(b||''):b);
    t=t.replace(/[\uE010-\uE02F]/g,c=>{switch(c){case S.data:return F(v.data);case S.q:return v.q?v.q+(v.q===1?' unidade':' unidades'):F('')+' unidades';case S.qp:return v.q?v.q+(v.q===1?' peça':' peças'):F('')+' peças';
      case S.sku:return F(v.sku);case S.prod:return F(v.produto||v.sku);case S.cod:return F([v.sku,v.produto].filter(Boolean).join(' - '));case S.ped:return F(v.ped);case S.C:return v.D.C;case S.N:return v.D.N||'com avaria';case S.solo:return cap(v.dano);case S.V:return v.q===1?'estava':'estavam';
      case'\uE020':return F(v.quem);default:return F('')}});
    /* "3 unidades quebradas" */
    t=t.replace(/(unidade|peça)(s?) ([a-zà-ÿ]+(?:ad|id|t|os)[oa])s?(?=[\s,.])/gi,(x,u,s,w)=>adj(w)?u+s+' '+w.replace(/[oa]$/,'a')+s:x);
    if(v.q)t=t.replace(/\b(foi|foram|Foi|Foram)\s+([a-zà-ÿ]+[ds][oa])s?(?=\s+(\d+)\s+(?:unid|peça))/g,(x,f,p,n)=>{const c=f[0]==='F';return(+n===1?(c?'Foi':'foi'):(c?'Foram':'foram'))+' '+p.replace(/o$/,'a')+(+n===1?'':'s')});
    if((t.match(/\*/g)||[]).length%2)t=t.replace(/\*/g,'');
    return{t:cap(t.replace(/\s+/g,' ').replace(/\s+([,.;:!?])/g,'$1').replace(/,\s*,/g,',').replace(/^,\s*/,'').trim()),furos}}
  /* a frase só passa se não afirmar nada que não foi informado; devolve 2 quando passou só por ser padrão do tipo */
  function serve(M,d,x,v,campo,fixo){const cru=semCor(x.t).replace(/[\uE010-\uE02F]/g,' '),conc=campo==='conc',ts=toks(cru);if(!ts.length)return TEM.test(x.t)?1:0;
    const ini=/^[*"“\s]*([A-ZÀ-Ý][a-zà-ÿ]+)/.exec(semCor(x.t));if(ini){const w=sem(ini[1]);if(!M.minus.has(w)&&!M.comum(raiz(w))&&!v.tem.has(raiz(w))&&!PARADAS.has(w)&&w.length>2)return 0}
    let fora=0,novo=false;
    for(const r of ts){if(v.tem.has(r))continue;if(DUROS.has(r))return 0;if(CANAIS.has(r)&&!v.canal.has(r))return 0;if(d.pr.has(r)&&!M.comum(r))return 0;
      if(FATOS.has(r)&&!(conc&&DECISAO.has(r)))novo=true;else if(!M.comum(r))fora++}
    if(!conc&&!x.t.includes(S.C)&&!x.t.includes(S.N)){const neg=sem(cru).match(/\b(nao|sem|nenhum\w*)\s+(?:\w+\s+){0,2}?(\w{4,})/g)||[];if(neg.some(n=>toks(n).some(r=>FATOS.has(r)))&&!/\b(nao|sem)\b/.test(v.dito))novo=true}
    if(novo)return x.fixa?2:0;
    return x.fixa||fora<=(d.caps?0:ts.length*(fixo?.6:.34))?1:0}

  function gerar(a,M){
    if(!frase(a.dano))return{erro:'Diga ao robô o que aconteceu com a peça.'};if(M&&!M.n)M=null;
    const E=entende(a.dano,M,a.hoje),dano=frase(E.dano),causa=frase(a.causa),quem=limpa(a.quem),ped=limpa(a.ped),sku=limpa(a.sku),produto=limpa(a.produto),tipo=a.tipo||'Avaria',canal=tipo==='Mercado Livre'?'do Mercado Livre':tipo==='Shopee'?'da Shopee':'';
    const q=/^\d+$/.test(String(a.qtd||'').trim())?parseInt(a.qtd,10):0,dt=/^(\d{4})-(\d{2})-(\d{2})$/.exec(a.data||''),data=dt?`${dt[3]}/${dt[2]}/${dt[1]}`:'';
    const et=acha(ETAPAS,a.etapa),em=acha(EMBS,a.emb),de=acha(DESTS,a.dest),D=forma(dano),dito=[dano,causa,et&&et[2],em&&em[2]].filter(Boolean).join(' ');
    const g0=M&&quem?M.gen.get(quem.split(' ')[0]):0;
    const v={data,q,quem,ped,sku,produto,dano,D,et:et?et[2]:'',gen:g0>0?'f':g0<0?'m':'',dito:sem(dito),tem:new Set(toks(dito+' '+produto+' avaria material peca produto unidade')),canal:new Set(tipo==='Mercado Livre'?['merca','livre','mlv']:tipo==='Shopee'?['shope']:[])};
    if(a.etapa==='devol')v.tem.add('clien');if(canal&&(!a.etapa||a.etapa==='devol'))v.tem.add('devol').add('receb');
    const cobre=(t,x)=>{const T=new Set(toks(t)),X=toks(x).filter(r=>!GERAL.has(r));return!X.length||X.filter(r=>T.has(r)).length>=X.length*.65};
    const P=pontos(M,{dano,causa,tipo,sku,fora:a.fora}),fixo=M&&a.mod&&M.docs.find(d=>d.id===a.mod)||null,max=Math.max(.001,...P.values());
    const todos=M?M.docs.filter(d=>d.id!==a.fora):[],doTipo=todos.filter(d=>d.tipo===tipo),usadas=new Set(),confira=[];let lidas=0;
    /* escreve uma versão por avaria do tipo, relê e dá nota */
    function melhor(campo,filtro){let pool=(fixo?[fixo]:doTipo).filter(d=>d.T[campo].length&&(!filtro||filtro(d)));
      if(!pool.length)pool=todos.filter(d=>d!==fixo&&d.T[campo].length&&(!filtro||filtro(d)));if(!pool.length)return null;
      if(pool.length>300)pool=[...pool].sort((x,y)=>(P.get(y)||0)-(P.get(x)||0)||x.ord-y.ord).slice(0,300);
      let b=null;for(const d of pool){const F=[],avisos=[];let furos=0,cai=0,tip=0,peso=0,abre=true;
        d.T[campo].forEach((x,i)=>{let s=serve(M,d,x,v,campo,!!fixo);if(s&&campo==='cons'&&em&&/embalag|caixa/.test(sem(x.t)))s=0;const r=s?enche(x.t,v):null;
          if(!r||r.furos>2||F.includes(r.t)){cai++;if(!i)abre=false;return}F.push(r.t);furos+=r.furos;tip+=x.tip;peso++;if(s===2)avisos.push(r.t)});
        if(!F.length)continue;lidas++;const M_=d.T[campo].map(x=>x.t).join(' '),tem=c=>M_.includes(c),t=F.join(' ');
        let n=3*tip/peso+2*(P.get(d)||0)/max-.8*furos-1.2*cai/d.T[campo].length-(abre?0:2)-d.ord/M.docs.length*.15-.1*avisos.length;
        const D_=tem(S.C)||tem(S.N)||tem(S.solo);
        if(campo==='oc'&&!D_&&!tem(S.cod)&&!tem(S.prod)&&!tem(S.sku)&&!tem(S.q)&&!tem(S.qp))continue; // relatório incompleto não serve de modelo
        if(campo==='oc')n+=(data?tem(S.data)?1:-.5:0)+(q&&(tem(S.q)||tem(S.qp))?1:0)+(quem?tem('\uE020')?1:-.6:0)+(tem(S.cod)||tem(S.prod)?1:0)+(ped&&t.includes(ped)?1:0)+(et&&tem(S.et)?.6:0)+(D_?1.5:cobre(t,dano)?1:0);
        if(campo==='cons')n+=D_?3:cobre(t,dano)?2:0;
        if(!b||n>b.n)b={n,t,d,avisos,abre,furos}}
      return b}
    const usa=b=>{usadas.add(b.d);b.avisos.forEach(x=>confira.push(x));return b.t};

    /* descrição */
    const alvo=(q?`${q} ${q===1?'unidade':'unidades'} do material`:'o material')+([sku,produto].filter(Boolean).length?' '+[sku,produto].filter(Boolean).join(' - '):'');
    const base=cap(((data?`No dia ${data}, `:'')+(et?et[2]+', ':'')+(quem?`*${quem}* identificou ${alvo}`:`${q>1?'foram identificadas':q?'foi identificada':'foi identificado'} ${alvo}`)+(D.N?' '+D.N+'.':`. ${cap(D.C)}.`)).replace(/\s+,/g,','));
    let b=melhor('oc'),oc=b&&b.abre&&b.furos<3?usa(b):base;
    if(!cobre(oc,dano))oc+=` ${cap(D.C)}.`;
    if(data&&!oc.includes(data))oc=/^\*/.test(oc)||quem&&oc.startsWith(quem)?`No dia ${data}, ${oc}`:`No dia ${data}, ${oc.charAt(0).toLowerCase()+oc.slice(1)}`;
    if(q&&!new RegExp('(?<!\\d)'+q+' (unid|peça)').test(oc))oc+=` Quantidade: ${q} ${q===1?'unidade':'unidades'}.`;
    if(ped&&!oc.includes(ped))oc+=` Pedido${canal?' '+canal:''}: ${ped}.`;else if(canal&&!M&&!new RegExp(canal.slice(3),'i').test(oc))oc+=` Venda ${canal}.`;
    if(causa&&!cobre(oc,causa)){const w=causa.split(' ')[0];oc+=verbo(w)?` O material ${causa.charAt(0).toLowerCase()+causa.slice(1)}.`:` A causa foi ${causa.charAt(0).toLowerCase()+causa.slice(1)}.`}

    /* constatação */
    b=melhor('cons');let cons=b?usa(b):'';
    if(!cobre(cons,dano))cons=(`Foi constatado que ${D.C}. `+cons).trim();
    if(em&&!cobre(cons,em[2]))cons+=' '+em[2];

    if(quem&&!(oc+cons).includes(quem))oc+=` Identificado por *${quem}*.`;

    /* conclusão: o destino marcado manda; sem destino, vale o dos casos parecidos e, por último, o mais comum do tipo */
    let conc='',destSug='',alvoD=de?de[0]:'';
    if(!alvoD&&M){const voto={},vota=(d,p)=>{if(d.dest)voto[d.dest]=(voto[d.dest]||0)+p};if(fixo)vota(fixo,1);else{const L=[...P].filter(x=>x[0].tipo===tipo).sort((x,y)=>y[1]-x[1]).slice(0,10);L.forEach(([d,p])=>vota(d,p));if(!Object.keys(voto).length)doTipo.forEach(d=>vota(d,1))}
      const m=Object.entries(voto).sort((x,y)=>y[1]-x[1])[0];if(m)alvoD=destSug=m[0]}
    b=M&&melhor('conc',d=>d.dest===alvoD);if(b&&destDe(b.t)===alvoD)conc=usa(b);
    if(!conc){const Z=acha(DESTS,alvoD);const c={};doTipo.forEach(d=>{const m=/^([A-ZÀ-Ý][^,.\d]{3,40}),/.exec(semCor(d.conc));if(m&&!TEM.test(d.T.conc[0].t.split(',')[0]))c[m[1]]=(c[m[1]]||0)+1});const ini=Object.entries(c).sort((x,y)=>y[1]-x[1])[0];conc=(ini&&ini[1]>1?ini[0]:'Diante dos fatos')+', '+(Z?Z[2]:'o material deve permanecer separado até a definição do seu destino')+'.'}

    const caso=cap((x=>x.replace(/^com\s+(?:(?:o|a|os|as)\s+)?/i,''))(dano.split(' ').length>9?frase(dano.split(/[,;.]/)[0]).split(' ').slice(0,9).join(' '):dano));
    const faltas=[!sku&&'código da peça',!dt&&'data',!q&&'quantidade',!et&&'onde foi percebido',canal&&!ped&&'nº do pedido',!quem&&'quem identificou',!em&&'embalagem',!causa&&'causa',!de&&'destino da peça'].filter(Boolean);
    return{oc,cons,conc,caso,faltas,confira:[...new Set(confira)],lidas,doTipo:doTipo.length,furos:(oc+cons+conc).split(FURO).length-1,destSug:destSug?acha(DESTS,destSug)[1]:'',fontes:[...usadas].map(d=>({id:d.id,ref:d.ref,caso:d.caso}))};
  }
  /* o padrão aprendido de um tipo, com as lacunas à mostra, para a pessoa conferir */
  function padrao(M,tipo){const L=M?M.docs.filter(d=>d.tipo===tipo):[];if(!L.length)return null;const r={n:L.length};
    const nome={[S.data]:'[data]',[S.outra]:'[outra data]',[S.q]:'[quantidade]',[S.qp]:'[quantidade]',[S.sku]:'[código]',[S.prod]:'[peça]',[S.cod]:'[código e peça]',[S.ped]:'[pedido]',[S.furo]:'[número]',[S.C]:'[problema]',[S.N]:'[com o problema]',[S.et]:' [etapa]',[S.solo]:'[problema]',[S.V]:'estavam','\uE020':'[quem identificou]'};
    CAMPOS.forEach(k=>{let b=null;L.forEach(d=>{const T=d.T[k];if(!T.length)return;const n=T.reduce((s,x)=>s+x.tip,0)/T.length-d.ord/M.docs.length*.05;if(!b||n>b.n)b={n,d,T}});r[k]=b?semCor(b.T.map(x=>x.t).join(' ')).replace(/[\uE010-\uE02F]/g,c=>nome[c]||'[outra pessoa]').replace(/\*/g,'').replace(/ +/g,' '):''});return r}
  window.ROBO={gerar,memoria,parecidos,entende,forma,padrao,ETAPAS,EMBS,DESTS,TIPOS};
})();
