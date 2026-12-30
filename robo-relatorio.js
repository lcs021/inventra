/* Robô de relatórios de avaria: recebe os argumentos e escreve descrição, constatação e conclusão.
   Só usa o que foi informado; o que faltar volta em "faltas" e nunca é inventado. */
(function(){
  const ETAPAS=[['receb','Recebimento','durante o recebimento'],['armaz','Armazenagem','na armazenagem'],['separ','Separação','durante a separação'],
    ['embal','Embalagem','durante a embalagem'],['exped','Expedição','na expedição'],['transp','Transporte','durante o transporte'],['devol','Devolução','na conferência da devolução']];
  const EMBS=[['integra','Íntegra','A embalagem estava íntegra.'],['danif','Danificada','A embalagem estava danificada.'],['viol','Violada','A embalagem estava violada.'],['sem','Sem embalagem','O material estava sem embalagem.']];
  const DESTS=[['semvenda','Sem condição de venda','o material não apresenta condição de venda e deve ser retirado do estoque disponível'],
    ['conserto','Vai para conserto','o material deve ser encaminhado para conserto e só deve retornar ao estoque após nova conferência'],
    ['garantia','Garantia do fornecedor','o material deve ser separado e encaminhado para análise de garantia do fornecedor'],
    ['estoque','Volta ao estoque','o material pode retornar ao estoque disponível para venda']];
  const limpa=s=>String(s==null?'':s).replace(/\*/g,'').replace(/\s+/g,' ').trim();
  const frase=s=>limpa(s).replace(/[.;,\s]+$/,'');
  const acha=(L,k)=>L.find(x=>x[0]===k);
  function gerar(a){
    const dano=frase(a.dano),causa=frase(a.causa),quem=limpa(a.quem),ped=limpa(a.ped),sku=limpa(a.sku),produto=limpa(a.produto);
    if(!dano)return{erro:'Diga ao robô o que aconteceu com a peça.'};
    const q=/^\d+$/.test(String(a.qtd||'').trim())?parseInt(a.qtd,10):0,canal=a.tipo==='Mercado Livre'?'do Mercado Livre':a.tipo==='Shopee'?'da Shopee':'';
    const dt=/^(\d{4})-(\d{2})-(\d{2})$/.exec(a.data||''),et=acha(ETAPAS,a.etapa),em=acha(EMBS,a.emb),de=acha(DESTS,a.dest);
    const prod=[sku,produto].filter(Boolean).join(' - ');
    const alvo=(q?`${q} ${q===1?'unidade':'unidades'} do material`:'material')+(prod?' '+prod:'');
    let oc=(dt?`No dia ${dt[3]}/${dt[2]}/${dt[1]}, foi`:'Foi')+` identificada avaria em ${alvo}`;
    if(et)oc+=', '+et[2];
    oc+='.';
    if(canal)oc+=` Ocorrência referente à operação ${canal}${ped?`, pedido nº ${ped}`:''}.`;
    if(quem)oc+=` Quem identificou: *${quem}*.`;
    oc+=` Relato: ${dano}.`;
    const cons=[`Constatou-se a seguinte condição do material: ${dano}.`,em?em[2]:'',causa?`Causa informada: ${causa}.`:'A causa da avaria não foi informada neste registro.'].filter(Boolean).join(' ');
    const conc=de?`Diante do que foi constatado, ${de[2]}.`:'Diante do que foi constatado, o material deve permanecer separado até a definição do seu destino.';
    const faltas=[!sku&&'código da peça',!dt&&'data',!q&&'quantidade',!et&&'onde foi percebido',canal&&!ped&&'nº do pedido',!quem&&'quem identificou',!em&&'embalagem',!causa&&'causa',!de&&'destino da peça'].filter(Boolean);
    return{oc,cons,conc,caso:dano.charAt(0).toUpperCase()+dano.slice(1),faltas};
  }
  window.ROBO={gerar,ETAPAS,EMBS,DESTS};
})();
