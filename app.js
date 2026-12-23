'use strict';
// Atualize somente se for criada OUTRA implantação. Nova versão na mesma implantação preserva a URL.
const API='https://script.google.com/macros/s/AKfycbx1V7D_zzqmHy6oN31O7H1RIWFlpBb7DUwq9jJfddFk4TNbmvGDS4jlmbYn0lGkW4S29w/exec';
const $=id=>document.getElementById(id); const money=n=>Number(n).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
let current='',generation=0,controller=null,installPrompt=null;
function el(tag,text,cls){const x=document.createElement(tag);if(text!=null)x.textContent=String(text);if(cls)x.className=cls;return x;}
function add(parent,...nodes){parent.append(...nodes);return parent;}
function line(label,value){return add(el('div',null,'line'),el('span',label),el('b',value));}
function section(title){return add(el('section'),el('h2',title));}
function metric(label,value,green){return add(el('div',null,'metric'),el('small',label),el('strong',money(value),green?'green':''));}
function reset(){ $('detail').replaceChildren();$('detail').hidden=true;$('fallback').hidden=true;$('status').textContent='';}
function failure(message){$('status').textContent='';$('detail').replaceChildren();$('detail').hidden=true;$('fallback').hidden=false;$('failure').textContent=message;$('direct').href=API+(current?'?unidade='+encodeURIComponent(current):'');}
async function request(type,id){ if(!navigator.onLine)throw new Error('Sem conexão. Conecte-se à internet para consultar os dados atualizados.');controller=new AbortController();const localController=controller;const timer=setTimeout(()=>localController.abort(),25000);try{const url=new URL(API);url.searchParams.set('api',type);if(id)url.searchParams.set('unidade',id);url.searchParams.set('_',Date.now());const res=await fetch(url,{method:'GET',mode:'cors',credentials:'omit',cache:'no-store',redirect:'follow',signal:localController.signal});if(!res.ok)throw new Error('Resposta indisponível.');const data=await res.json();if(!data.ok||data.versao!=='4.2')throw new Error(data.mensagem||'O portal precisa da implantação V4.2.');return data;}finally{clearTimeout(timer);}}
function start(){if(controller)controller.abort();return ++generation;}
async function loadList(){const token=start();current='';reset();$('home').hidden=false;$('unit').replaceChildren(new Option('Carregando…',''));$('unit').disabled=true;$('consult').disabled=true;$('status').textContent='Consultando participantes…';try{const data=await request('lista');if(token!==generation)return;$('unit').replaceChildren(new Option('Selecione aqui…',''));for(const u of data.unidades)$('unit').add(new Option(u.rotulo,u.id));$('unit').disabled=false;$('status').textContent='';}catch(e){if(token===generation)failure(!navigator.onLine?'Sem internet. Os dados não são armazenados no aparelho.':'Não foi possível carregar a lista. Tente novamente ou abra o portal diretamente.');}}
function render(d){const familiar=d.integrantes.length>1;const out=$('detail');const s=section(familiar?'Unidade familiar de '+d.responsavel:'Olá, '+d.responsavel+'!');if(familiar)s.append(el('p','Integrantes: '+d.integrantes.join(', '),'muted'));s.append(add(el('div',null,'grid'),metric(familiar?'Total previsto da família':'Valor previsto',d.previsto),metric('Total pago',d.pago,true)),el('p',d.saldo<0?'Crédito previsto':(familiar?'Saldo a pagar da família':'Saldo a pagar'),'muted'),el('div',money(Math.abs(d.saldo)),d.saldo<=0?'balance green':'balance'));if(d.previsto>0){const pct=d.pago/d.previsto*100;const fill=el('div',null,'fill');fill.style.width=Math.max(0,Math.min(100,pct))+'%';s.append(add(el('div',null,'bar'),fill),el('small',pct.toLocaleString('pt-BR',{maximumFractionDigits:1})+'% do previsto pago','muted'));}s.append(el('p',d.saldo===0?'Quitado conforme a previsão atual':d.situacao));out.append(s);const pay=section(familiar?'Pagamentos do grupo':'Meus pagamentos');if(d.pagamentos.length)for(const r of d.pagamentos)pay.append(line(r.data,money(r.valor)));else pay.append(el('p','Nenhum pagamento registrado.','muted'));if(!d.pagamentosConferidos)pay.append(el('p','A lista de lançamentos está em conferência.','muted'));out.append(pay);if(familiar){const members=section('Participantes da família');for(const m of d.pedidos)members.append(line(m.nome,m.total));out.append(members);}for(const m of d.pedidos){const q=section('Pedido de '+m.nome);q.append(el('h3','Roupa'),line('Tipo',m.tipo));if(m.tipo==='Só festa')q.append(el('p','Participação somente na festa, sem pedido de roupa.','muted'));else if(m.tipo==='Só camisa')q.append(el('p','Pedido de camisa, sem saia ou calça.','muted'));else{q.append(line('Comprimento (cintura ao tornozelo)',m.comprimento));if(m.mostrarQuadril)q.append(line('Quadril',m.quadril));if(m.mostrarCintura)q.append(line('Cintura',m.cintura));if(m.tipo!=='Saia')q.append(line('Tamanho estimado da calça',m.tamanhoCalca));q.append(line('Metragem de tecido',m.tecido));}q.append(el('h3','Camisa'),line('Tamanho da camisa',m.camisa),line('Nome nas costas (caso queira tem acréscimo de 5 reais)',m.nomeCostas),el('h3','Detalhamento previsto'),line('Camisa',m.valorCamisa),line('Tecido',m.valorTecido),line('Costura',m.costura),line('Total de vestuário',m.vestuario),line('Contribuição da festa',m.festa),line('Total individual previsto',m.total),el('h3','Situação do pedido'),el('p',m.pendencias));if(m.edicao)q.append(botaoEditar(m,d.responsavel));out.append(q);}out.append(el('p','Consultado em '+d.consultado+' (horário de Brasília).','muted hint'));const note=section('Precisa alterar alguma informação?');note.classList.add('notice');note.append(el('p','Medidas, tamanhos e metragens podem ser estimados. Use Editar pedido para corrigir suas medidas e a camisa. Para mudar o tipo de roupa ou a metragem, fale com a organização.'));out.append(note);const back=el('button','← Voltar à seleção','secondary');back.addEventListener('click',loadList);out.append(back);out.hidden=false;}
async function loadDetail(id){if(!id)return;const token=start();current=id;reset();$('home').hidden=true;$('status').textContent='Atualizando pedido e pagamentos…';try{const d=await request('pedido',id);if(token!==generation)return;render(d);$('status').textContent='';window.scrollTo(0,0);}catch(e){if(token===generation)failure(!navigator.onLine?'Sem internet. Conecte-se para consultar seu pedido.':'Não foi possível consultar o pedido. Tente novamente ou abra o portal diretamente.');}}
// O seletor nativo continua acessível; o rótulo visível pode ocupar várias linhas.
function syncUnitDisplay(){const unit=$('unit'),display=$('unit-display');if(!display)return;display.textContent=unit.selectedOptions[0]?.textContent||'Selecione aqui…';$('unit-picker').classList.toggle('is-disabled',unit.disabled);}
new MutationObserver(syncUnitDisplay).observe($('unit'),{childList:true,subtree:true,attributes:true,attributeFilter:['disabled']});
syncUnitDisplay();
$('unit').addEventListener('change',()=>{syncUnitDisplay();$('consult').disabled=!$('unit').value;});$('consult').addEventListener('click',()=>loadDetail($('unit').value));$('refresh').addEventListener('click',()=>current?loadDetail(current):loadList());$('retry').addEventListener('click',()=>current?loadDetail(current):loadList());window.addEventListener('offline',()=>{start();$('unit').replaceChildren(new Option('Sem internet',''));$('unit').disabled=true;$('consult').disabled=true;failure('Sem internet. Nenhum saldo ou pedido é mantido para consulta offline.');});window.addEventListener('online',()=>current?loadDetail(current):loadList());
const standalone=()=>window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;if(!standalone())$('install').hidden=false;});window.addEventListener('appinstalled',()=>{$('install').hidden=true;$('install-help').hidden=true;installPrompt=null;});$('install').addEventListener('click',async()=>{if(installPrompt){await installPrompt.prompt();installPrompt=null;$('install').hidden=true;}else{$('install-help').hidden=false;}});if(!standalone()){const ios=/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);$('install-help').textContent=ios?'No Safari, toque em Compartilhar → Adicionar à Tela de Início (e Abrir como App da Web, se disponível).':'Para instalar, use o botão Instalar aplicativo quando disponível ou o menu do navegador → Instalar app / Adicionar à tela inicial.';$('install-help').hidden=false;}
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});loadList();


// V4.3 — campos específicos por peça; nenhuma edição de valores financeiros.
function botaoEditar(m,unidade){
  const b=el('button','Editar pedido de '+m.nome,'secondary edit-button');b.type='button';
  b.addEventListener('click',()=>abrirEdicao(m,unidade,b));return b;
}
function abrirEdicao(m,unidade,b){
  if(b.nextElementSibling?.classList.contains('edit-form'))return;
  const ed=m.edicao,orig=ed.valores,form=el('form',null,'edit-form');b.hidden=true;
  const fields={};
  form.append(el('h3','Editar pedido de '+m.nome),el('p',ed.tipo==='Só camisa'?'Confira o tamanho da camisa e a personalização.':'Confira as medidas em centímetros. Altere somente o que precisar corrigir.','muted hint'));
  function campo(k,rotulo){const label=el('label',rotulo),input=el('input');input.type='number';input.min='0.01';input.max='300';input.step='0.01';input.inputMode='decimal';input.placeholder='A definir';input.value=orig[k]??'';label.append(input);form.append(label);fields[k]=input;}
  if(ed.tipo!=='Só camisa'){campo('comprimento','Comprimento (cintura ao tornozelo) — cm');campo('quadril','Quadril — cm');}if(ed.tipo==='Calça')campo('cintura','Cintura — cm');
  const ls=el('label','Tamanho da camisa'),shirt=el('select');shirt.add(new Option('A definir',''));for(const s of (ed.tipo==='Só camisa'?['PP','P','M','G','GG','EG','G1','G2','G3']:['PP','P','M','G','GG','EG','G1','G2','G3','-']))shirt.add(new Option(s==='-'?'Não solicitada':s,s));shirt.value=orig.camisa;ls.append(shirt);form.append(ls);
  const ln=el('label','Nome nas costas (caso queira tem acréscimo de 5 reais)'),name=el('select');for(const [v,t] of [['','A definir'],['Sim','Sim'],['-','Não']])name.add(new Option(t,v));name.value=orig.nomeCostas;ln.append(name);form.append(ln);
  const update=()=>{ln.hidden=!shirt.value||shirt.value==='-';name.disabled=ln.hidden;if(shirt.value==='-')name.value='-';};shirt.addEventListener('change',()=>{if(['','-'].includes(orig.camisa)&&shirt.value&&shirt.value!=='-')name.value='';update();});update();
  const msg=el('p','','form-message');msg.setAttribute('role','status');msg.setAttribute('aria-live','polite');
  const save=el('button','Salvar alterações');save.type='submit';const cancel=el('button','Cancelar','secondary');cancel.type='button';cancel.addEventListener('click',()=>{form.remove();b.hidden=false;});form.append(msg,add(el('div',null,'actions'),save,cancel));
  b.after(form);
  form.addEventListener('submit',async ev=>{
    ev.preventDefault();msg.textContent='';
    const changes={};for(const [k,input] of Object.entries(fields)){if(input.value===''){if(orig[k]!=null){msg.textContent='Para remover uma medida já cadastrada, fale com a organização.';return;}continue;}const v=input.valueAsNumber;if(!Number.isFinite(v)||v<=0||v>300){msg.textContent='Informe medidas válidas em centímetros.';return;}if(v!==orig[k])changes[k]=v;}
    if(ed.tipo==='Só camisa'&&!shirt.value){msg.textContent='Informe o tamanho da camisa.';return;}
    if(shirt.value!==orig.camisa){if(!shirt.value){msg.textContent='Para deixar uma camisa já definida em aberto, fale com a organização.';return;}changes.camisa=shirt.value;}
    if(shirt.value&&shirt.value!=='-'){
      if(['','-'].includes(orig.camisa)&&!name.value){msg.textContent='Escolha se deseja nome nas costas.';return;}
      if(name.value!==orig.nomeCostas){if(!name.value){msg.textContent='Escolha Sim ou Não para nome nas costas.';return;}changes.nomeCostas=name.value;}
      else if(Object.hasOwn(changes,'camisa')&&['','-'].includes(orig.camisa))changes.nomeCostas=name.value;
    }
    if(!Object.keys(changes).length){msg.textContent='Nenhuma alteração para salvar.';return;}
    const labels={comprimento:'Comprimento',quadril:'Quadril',cintura:'Cintura',camisa:'Camisa',nomeCostas:'Nome nas costas (caso queira tem acréscimo de 5 reais)'};
    const desc=Object.entries(changes).map(([k,v])=>labels[k]+': '+(k==='nomeCostas'&&v==='-'?'Não':k==='camisa'&&v==='-'?'Não solicitada':v)).join('\n');
    if(!window.confirm('Confirmar as alterações de '+m.nome+'?\n\n'+desc+'\n\nOs valores poderão ser recalculados.'))return;
    if(!navigator.onLine){msg.textContent='Sem internet. Nada foi enviado.';return;}
    const controls=[...form.querySelectorAll('input,select,button')];controls.forEach(x=>x.disabled=true);msg.textContent='Salvando na planilha…';
    const operation=globalThis.crypto?.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
    const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),45000);
    try{
      // text/plain evita preflight; a resposta ainda depende do CORS/redirect do Apps Script.
      const response=await fetch(API,{method:'POST',mode:'cors',credentials:'omit',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({acao:'editarPedido',unidade,participante:m.nome,revisao:ed.revisao,id:operation,mudancas:changes}),signal:abort.signal});
      if(!response.ok)throw new Error('Resposta não confirmada');const result=await response.json();
      if(!result.ok){msg.textContent=result.mensagem||'Não foi possível salvar.';if(result.conflito||result.conferir){save.hidden=true;}return;}
      await loadDetail(unidade);if(current===unidade&&!$('detail').hidden){$('status').textContent=result.alterados?'Pedido atualizado.':'Nenhuma alteração necessária.';}
    }catch(err){msg.textContent='Não foi possível confirmar se a alteração foi salva. Atualize a consulta e confira os dados antes de enviar novamente.';save.hidden=true;}
    finally{clearTimeout(timer);controls.forEach(x=>x.disabled=false);update();}
  });
}
