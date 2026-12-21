'use strict';
/* =====================================================================
   Margarete Store — funcionamento da loja, da sacola e do painel
   Seções: 1 Core · 2 Marcas · 3 Estado · 4 Janelas · 5 Vitrine
           6 Sacola e pedido · 7 Painel (página única) · 8 Envio para o site · 9 Eventos · 10 Início
   ===================================================================== */

/* ===== 1. CORE (funções puras — dá para testar em Node) ===== */
/*CORE-START*/
const SEMFOTO='imagens/sem-foto.svg';
/* Endereço do repositório no GitHub — mude aqui se o repositório for transferido */
const REPO='https://github.com/margaretestore/margaretestore.github.io';
const RAMO='main';
const norm=s=>String(s==null?'':s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const brl=c=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(c/100);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const clone=o=>JSON.parse(JSON.stringify(o));
const fromCents=c=>(c/100).toFixed(2).replace('.',',');
const toCents=v=>{let s=String(v).trim().replace(/[R$\s]/g,'');if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');const n=Math.round(parseFloat(s)*100);return Number.isFinite(n)&&n>0?n:NaN};
const toCents0=v=>String(v).trim()===''?0:(/^0+([.,]0+)?$/.test(String(v).trim())?0:toCents(v));
const safeFoto=u=>/^(imagens\/[\w\-./]+|https:\/\/[^\s"'<>]+|data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+)$/.test(u||'')&&!/\.\./.test(u)?u:SEMFOTO;
const emPromo=p=>!!p.precoConfirmado&&p.precoAntigoCentavos>p.precoCentavos;
const desconto=p=>Math.round((1-p.precoCentavos/p.precoAntigoCentavos)*100);
const slug=s=>norm(s).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,50)||'produto';
const idUnico=(b,l)=>{let id=b,i=2;while(l.some(p=>p.id===id))id=b+'-'+i++;return id};
/* Chave da marca para cores e banners: "O Boticário" → "boticario" */
const marcaKey=m=>{const n=norm(m).replace(/[^a-z]/g,'');return n.includes('boticario')?'boticario':n.includes('avon')?'avon':n.includes('natura')?'natura':n.includes('eudora')?'eudora':n.includes('demillus')?'demillus':''};
/* Dados de contato com valores padrão (o catálogo pode sobrescrever) */
const CONTATO_PADRAO={instagram:'margaretesilva553',retirada:{endereco:'Rua Tom Jobim, 36 — Parque Imperial, Barueri - SP',cep:'06462-095'}};
function contato(cfg){cfg=cfg||{};const r=cfg.retirada||{};return{instagram:String(cfg.instagram||CONTATO_PADRAO.instagram).replace(/^@/,''),retirada:{endereco:r.endereco||CONTATO_PADRAO.retirada.endereco,cep:r.cep||CONTATO_PADRAO.retirada.cep}}}
const enderecoRetirada=cfg=>{const r=contato(cfg).retirada;return r.endereco+' — CEP '+r.cep};
const mapsUrl=cfg=>{const r=contato(cfg).retirada;return 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(r.endereco.replace(/\s—\s/g,', ')+', '+r.cep)};
const instaUrl=cfg=>'https://www.instagram.com/'+encodeURIComponent(contato(cfg).instagram)+'/';
function validate(c){const e=[];if(!c||typeof c!=='object'||Array.isArray(c))return{ok:false,erros:['O arquivo não é um catálogo válido.']};
 if(!Number.isInteger(c.versao))e.push('Campo "versao" ausente ou inválido.');
 if(!Array.isArray(c.produtos)||!c.produtos.length)e.push('Lista de produtos ausente ou vazia.');
 const ids=new Set();(Array.isArray(c.produtos)?c.produtos:[]).forEach((p,i)=>{const r='Produto '+(i+1)+': ';
  if(!p||typeof p!=='object'){e.push(r+'inválido.');return}
  if(!/^[a-z0-9-]{2,60}$/.test(p.id||''))e.push(r+'id inválido.');else if(ids.has(p.id))e.push(r+'id duplicado ('+p.id+').');ids.add(p.id);
  if(!String(p.nome||'').trim())e.push(r+'nome vazio.');if(!p.marca)e.push(r+'marca vazia.');if(!p.categoria)e.push(r+'categoria vazia.');
  if(!Number.isInteger(p.precoCentavos)||p.precoCentavos<=0)e.push(r+'preço deve ser um número inteiro de centavos maior que zero.');
  if(p.precoAntigoCentavos!=null&&(!Number.isInteger(p.precoAntigoCentavos)||p.precoAntigoCentavos<=p.precoCentavos))e.push(r+'preço anterior deve ser maior que o atual.');
  if(typeof p.emEstoque!=='boolean')e.push(r+'"emEstoque" deve ser true ou false.')});
 (Array.isArray(c.cupons)?c.cupons:[]).forEach((k,i)=>{if(!k||!/^[A-Z0-9]{3,20}$/.test(k.codigo||'')||!['percentual','fixo'].includes(k.tipo)||!(k.valor>0)||(k.tipo==='percentual'&&k.valor>100))e.push('Cupom '+(i+1)+' inválido (código A–Z/0–9, tipo e valor).')});
 if(!c.config||!/^\d{12,13}$/.test(String(c.config.whatsapp||'')))e.push('WhatsApp inválido em "config".');
 else if(!c.config.beneficio||!Number.isInteger(c.config.beneficio.minimoCentavos))e.push('Benefício ausente em "config".');
 else{if(c.config.instagram!=null&&!/^@?[A-Za-z0-9._]{1,30}$/.test(String(c.config.instagram)))e.push('Instagram inválido em "config".');
  if(c.config.retirada!=null&&(typeof c.config.retirada!=='object'||!String(c.config.retirada.endereco||'').trim()))e.push('Endereço de retirada inválido em "config".')}
 return{ok:!e.length,erros:e}}
function aplicaCupom(k,sub,hoje){hoje=hoje||new Date().toISOString().slice(0,10);
 if(!k||!k.ativo)return{ok:false,msg:'Cupom inválido ou inativo.'};if(k.validade&&hoje>k.validade)return{ok:false,msg:'Este cupom venceu.'};
 if(sub<(k.minimoCentavos||0))return{ok:false,msg:'Este cupom exige compra mínima de '+brl(k.minimoCentavos)+'.'};
 const d=k.tipo==='percentual'?Math.round(sub*k.valor/100):k.valor;return{ok:true,desconto:Math.min(d,sub)}}
function totais(cart,prods,cupom){const m=new Map(prods.map(p=>[p.id,p])),linhas=[],bloq=[];let sub=0;
 for(const it of cart){const p=m.get(it.id);if(!p)continue;
  if(!p.emEstoque)bloq.push(p.nome+' está esgotado. Remova para continuar.');
  if(!p.precoConfirmado)bloq.push(p.nome+' está com preço a confirmar. Remova para continuar.');
  linhas.push({p,qtd:it.qtd,total:p.precoCentavos*it.qtd});sub+=p.precoCentavos*it.qtd}
 let desc=0,cupomMsg='';if(cupom&&linhas.length){const r=aplicaCupom(cupom,sub);if(r.ok)desc=r.desconto;else cupomMsg=r.msg}
 return{linhas,sub,desc,total:sub-desc,bloq,cupomMsg,itens:linhas.reduce((s,l)=>s+l.qtd,0)}}
function validaPedido(d){const e={},ok=v=>String(v||'').trim().length>=2;
 if(!ok(d.nome))e.nome='Informe seu nome (mínimo 2 letras).';if(!ok(d.sobrenome))e.sobrenome='Informe seu sobrenome (mínimo 2 letras).';
 if(!['Entrega','Retirada'].includes(d.modo))e.modo='Escolha entrega ou retirada.';
 if(d.modo==='Entrega'){if(String(d.cep||'').replace(/\D/g,'').length!==8)e.cep='O CEP deve ter 8 números.';if(!ok(d.cidade))e.cidade='Informe a cidade.';if(!ok(d.bairro))e.bairro='Informe o bairro.';if(!ok(d.rua))e.rua='Informe a rua ou avenida.';if(!String(d.numero||'').trim())e.numero='Informe o número (ou S/N).'}
 if(!['Pix','Cartão','Dinheiro'].includes(d.pag))e.pag='Escolha a forma de pagamento.';return e}
/* Valida só os campos de uma etapa do pedido: "entrega" ou "dados" */
const CAMPOS_ETAPA={entrega:['modo','cep','cidade','bairro','rua','numero'],dados:['nome','sobrenome','pag']};
function validaEtapa(d,etapa){const e=validaPedido(d),r={};CAMPOS_ETAPA[etapa].forEach(k=>{if(e[k])r[k]=e[k]});return r}
/* Número curto do pedido, ex.: MS-1042 (gerado no aparelho da cliente) */
function numeroPedido(usados,rnd){rnd=rnd||Math.random;usados=usados||[];for(let i=0;i<50;i++){const n='MS-'+(1000+Math.floor(rnd()*9000));if(!usados.includes(n))return n}return 'MS-'+Date.now().toString().slice(-6)}
function mensagem(cfg,t,d,cupom,num){const L=['*Pedido'+(num?' #'+num:'')+' — '+cfg.loja+'*','','*Itens*'];
 t.linhas.forEach(l=>L.push(l.qtd+'x '+l.p.nome+' ('+l.p.marca+') - '+brl(l.total)+(l.qtd>1?' ('+brl(l.p.precoCentavos)+' cada)':'')));
 L.push('','Subtotal: '+brl(t.sub));if(t.desc)L.push('Cupom '+cupom.codigo+': -'+brl(t.desc));L.push('*Total: '+brl(t.total)+'*','');
 L.push('*Cliente:* '+String(d.nome||'').trim()+' '+String(d.sobrenome||'').trim());
 if(d.modo==='Entrega')L.push('*Taxa de entrega:* a combinar');if(d.modo==='Entrega')L.push('*Entrega em casa:* '+d.rua.trim()+', '+d.numero.trim()+(d.compl&&d.compl.trim()?' ('+d.compl.trim()+')':'')+' — '+d.bairro.trim()+', '+d.cidade.trim()+' — CEP '+d.cep);
 else L.push('*Retirada na loja:* '+enderecoRetirada(cfg));
 L.push('*Pagamento:* '+d.pag+(d.pag==='Dinheiro'&&d.troco&&String(d.troco).trim()?' (troco para '+String(d.troco).trim()+')':''));
 if(d.obs&&d.obs.trim())L.push('*Observações:* '+d.obs.trim());L.push('','Pedido sujeito à confirmação de estoque e valores pela loja.');return L.join('\n')}
/* Junta as mudanças deste aparelho (meu, feito a partir de base) com o que já está no site (deles),
   para um aparelho não apagar o que outro mandou antes. */
function juntar(base,meu,deles){const r=JSON.parse(JSON.stringify(deles)),J=x=>JSON.stringify(x),bm=new Map(base.produtos.map(p=>[p.id,p])),mm=new Map(meu.produtos.map(p=>[p.id,p]));
 r.produtos=r.produtos.filter(p=>!(bm.has(p.id)&&!mm.has(p.id)));
 const novos=[];meu.produtos.forEach(p=>{const b=bm.get(p.id);if(b&&J(b)===J(p))return;const i=r.produtos.findIndex(x=>x.id===p.id);if(i>=0)r.produtos[i]=JSON.parse(J(p));else novos.push(JSON.parse(J(p)))});
 r.produtos=novos.concat(r.produtos);
 ['config','cupons'].forEach(k=>{if(J(base[k])!==J(meu[k]))r[k]=JSON.parse(J(meu[k]))});return r}
/* Nome do produto com letras padronizadas: "KAIAK URBE" e "floratta red" viram "Kaiak Urbe" e "Floratta Red" */
const MINUSC=new Set(['e','de','da','do','das','dos','com','para','ml','g','kg','un']);
function nomeBonito(s){return String(s||'').trim().replace(/\s+/g,' ').split(' ').map((w,i)=>{const l=w.toLocaleLowerCase('pt-BR');
 if(/\d/.test(w))return w;if(MINUSC.has(l))return i?l:l.charAt(0).toLocaleUpperCase('pt-BR')+l.slice(1);
 const so=w.replace(/[^\p{L}]/gu,'');if(!so)return w;
 if(so===so.toLocaleLowerCase('pt-BR')||(so===so.toLocaleUpperCase('pt-BR')&&so.length>3))return l.replace(/(^|[-'’])(\p{L})/gu,(m,a,b)=>a+b.toLocaleUpperCase('pt-BR'));
 return w}).join(' ')}
/*CORE-END*/

/* ===== 2. MARCAS (cores, fotos, logos) E CONTATO ===== */
/* Cada marca tem sua paleta. p = botões/destaques, pd = hover, pl = fundo claro.
   foto = foto do banner (Unsplash, uso livre). logo = arquivo do logo (vazio = nome escrito). */
const TEMAS={
 '':{nome:'Margarete Store',p:'#D81B60',pd:'#AD1457',pl:'#FDEEF4',foto:'photo-1728727217834-b190862837a3',
  olho:'O Boticário · Avon · Natura · Eudora',sub:'Perfumaria e cuidados das marcas que você ama, com pronta entrega e pedido rápido pelo WhatsApp.'},
 boticario:{nome:'O Boticário',p:'#006B4E',pd:'#00523b',pl:'#E6F4EF',logo:'imagens/marcas/boticario.svg',foto:'photo-1787676889408-9358de660187',
  titulo:'Perfumes que contam histórias',sub:'Fragrâncias icônicas, cuidados para o corpo e presentes que encantam.'},
 avon:{nome:'Avon',p:'#C2004D',pd:'#9e003f',pl:'#FDE7F0',logo:'imagens/marcas/avon.svg',foto:'photo-1728727217834-b190862837a3',
  titulo:'Ousadia e preço bom',sub:'Perfumes e cuidados para brilhar no dia a dia.'},
 natura:{nome:'Natura',p:'#C4500E',pd:'#a3420b',pl:'#FFF0E6',logo:'imagens/marcas/natura.svg',foto:'photo-1767449417782-74cf02ab66c5',
  titulo:'Beleza que vem da natureza',sub:'Hidratantes, perfumes e cuidados com ingredientes da biodiversidade brasileira.'},
 eudora:{nome:'Eudora',p:'#6B21A8',pd:'#4A154B',pl:'#F3EBF8',logo:'imagens/marcas/eudora.svg',foto:'photo-1766187428430-51943ba66bcd',
  titulo:'Sofisticação em cada detalhe',sub:'Perfumes marcantes e o tratamento capilar Siàge.'}};
const MARCAS=['boticario','avon','natura','eudora'];
const tema=k=>TEMAS[k]||TEMAS[''];
const nomeMarca=m=>{const k=marcaKey(m);return k&&TEMAS[k]?TEMAS[k].nome:m};
/* Fotos dos banners guardadas no próprio site (imagens/banners) */
const FOTO=(id,w)=>'imagens/banners/'+id+'-'+w+'.jpg';
const FOTO_RETIRADA='photo-1648203276014-20f97ba1f817';
/* Logo da marca; se a imagem falhar, mostra o nome escrito */
function logoHTML(k,cls){const t=TEMAS[k];if(!t)return '<span class="wm">'+esc(k)+'</span>';
 return t.logo?'<img class="logo-m '+(cls||'')+'" src="'+esc(t.logo)+'" alt="'+esc(t.nome)+'" loading="lazy" onerror="this.outerHTML=\'<span class=&quot;wm wm-'+k+'&quot;>'+esc(t.nome)+'</span>\'">':'<span class="wm wm-'+k+' '+(cls||'')+'">'+esc(t.nome.toLowerCase())+'</span>'}

/* ===== 3. ESTADO E ARMAZENAMENTO ===== */
const FALLBACK=/*FALLBACK-START*/{"versao":1,"atualizadoEm":"2026-12-21","config":{"loja":"Margarete Store","whatsapp":"5511976173954","banner":"Beleza e cuidado à pronta entrega","beneficio":{"ativo":false,"minimoCentavos":15000,"texto":"Faltam {valor} para ganhar seu benefício!"},"instagram":"margaretesilva553","retirada":{"endereco":"Rua Tom Jobim, 36 — Parque Imperial, Barueri - SP","cep":"06462-095"}},"cupons":[{"codigo":"PRIMEIRA10","tipo":"percentual","valor":10,"minimoCentavos":0,"validade":"2027-12-31","ativo":false},{"codigo":"MARGARETE5","tipo":"fixo","valor":500,"minimoCentavos":5000,"validade":"2027-12-31","ativo":false}],"produtos":[{"id":"kaiak-aventura","nome":"Kaiak Aventura","marca":"Natura","categoria":"Perfumaria","tags":["perfumaria","natura"],"precoCentavos":14999,"precoConfirmado":true,"descricao":"","foto":"imagens/kaiak-aventura-mxxkcoxm.jpg","emEstoque":true,"destaque":false,"novo":true,"maisVendido":false},{"id":"kaiak-urbe","nome":"Kaiak Urbe","marca":"Natura","categoria":"Perfumaria","tags":["perfumaria","natura"],"precoCentavos":14999,"precoConfirmado":true,"descricao":"","foto":"imagens/kaiak-urbe-mxxk0bxr.jpg","emEstoque":true,"destaque":true,"novo":true,"maisVendido":false,"precoAntigoCentavos":18999},{"id":"kaiak-pulso","nome":"Kaiak Pulso","marca":"Natura","categoria":"Perfumaria","tags":["perfumaria","natura"],"precoCentavos":14999,"precoConfirmado":true,"descricao":"","foto":"imagens/kaiak-pulso-mxxjw585.jpg","emEstoque":true,"destaque":true,"novo":true,"maisVendido":false,"precoAntigoCentavos":18999},{"id":"floratta-secrets","nome":"Floratta Secrets","marca":"O Boticário","categoria":"Perfumaria","tags":["perfumaria","o boticario"],"precoCentavos":17490,"precoConfirmado":true,"descricao":"","foto":"imagens/floratta-secrets-mxxhfwp8.jpg","emEstoque":true,"destaque":false,"novo":true,"maisVendido":false},{"id":"floratta-rose","nome":"Floratta Rose","marca":"O Boticário","categoria":"Perfumaria","tags":["perfumaria","o boticario"],"precoCentavos":17490,"precoConfirmado":true,"descricao":"","foto":"imagens/floratta-rose-mxxhfym7.jpg","emEstoque":true,"destaque":false,"novo":true,"maisVendido":false},{"id":"floratta-blue","nome":"Floratta Blue","marca":"O Boticário","categoria":"Perfumaria","tags":["perfumaria","o boticario"],"precoCentavos":17490,"precoConfirmado":true,"descricao":"","foto":"imagens/floratta-blue-mxxhg079.jpg","emEstoque":true,"destaque":false,"novo":true,"maisVendido":false},{"id":"floratta-red-passion","nome":"Floratta Red Passion","marca":"O Boticário","categoria":"Perfumaria","tags":["perfumaria","o boticario"],"precoCentavos":19999,"precoConfirmado":true,"descricao":"","foto":"imagens/floratta-red-passion-mxxhg23f.jpg","emEstoque":true,"destaque":false,"novo":true,"maisVendido":false,"precoAntigoCentavos":22990},{"id":"hidratante-mamae-e-bebe-400-ml","nome":"Hidratante Mamãe e Bebê 400 ml","marca":"Natura","categoria":"Corpo & Banho","tags":["corpo & banho","natura"],"precoCentavos":8440,"precoConfirmado":true,"descricao":"","foto":"imagens/hidratante-mamae-e-bebe-400-ml-mxxkf6h3.jpg","emEstoque":true,"destaque":false,"novo":true,"maisVendido":false},{"id":"lily-eau-de-parfum-75ml","nome":"Lily Eau de Parfum 75ml","marca":"O Boticário","categoria":"Perfumaria","tags":["perfumaria","o boticario"],"precoCentavos":32990,"precoConfirmado":true,"descricao":"Fragrância elegante e feminina com flores brancas, perfeita para momentos especiais.","foto":"imagens/produtos/lily-eau-de-parfum-75ml.jpg","emEstoque":true,"destaque":true,"novo":false,"maisVendido":false,"precoFonte":"https://www.belezanaweb.com.br/lily-o-boticario-eau-de-parfum-feminino75ml/","precoFonteNome":"Beleza na Web (loja oficial, vendido por O Boticário)","precoData":"2026-12-21","fotoFonte":"https://cdn.gbmedia.com.br/images/w_297,f_auto,fl_progressive,q_auto:eco,w_600/v1/imagens/product/B89331/ff8a787b-0320-40d3-950f-c5422b054a94-lily-eau-de-parfum-75ml-b77524.jpg"},{"id":"malbec-tradicional-100ml","nome":"Malbec Tradicional 100ml","marca":"O Boticário","categoria":"Perfumaria","tags":["perfumaria","o boticario"],"precoCentavos":19990,"precoAntigoCentavos":21990,"precoConfirmado":true,"descricao":"Perfume masculino clássico, intenso e marcante, com notas amadeiradas.","foto":"imagens/produtos/malbec-tradicional-100ml.jpg","emEstoque":true,"destaque":true,"novo":false,"maisVendido":false,"precoFonte":"https://www.belezanaweb.com.br/malbec-desodorante-colonia-100ml-v7","precoFonteNome":"Beleza na Web (loja oficial, vendido por O Boticário)","precoData":"2026-12-21","fotoFonte":"https://cdn.gbmedia.com.br/images/w_297,f_auto,fl_progressive,q_auto:eco,w_600/v1/imagens/product/B90513/4fddf123-6161-4721-901b-a7c791c749bc-bt-11-24-malbec-des-col-regular-rpck-2024-100ml-84387-0001-preview.jpg"},{"id":"creme-acetinado-lily","nome":"Creme Acetinado Lily 250g","marca":"O Boticário","categoria":"Corpo & Banho","tags":["corpo & banho","o boticario"],"precoCentavos":14990,"precoConfirmado":true,"descricao":"Creme hidratante acetinado que deixa a pele macia e perfumada por horas.","foto":"imagens/produtos/creme-acetinado-lily.jpg","emEstoque":true,"destaque":true,"novo":false,"maisVendido":false,"precoFonte":"https://www.belezanaweb.com.br/creme-acetinado-hidratante-desodorante-corporal-lily-250g-v9","precoFonteNome":"Beleza na Web (loja oficial, vendido por O Boticário)","precoData":"2026-12-19","fotoFonte":"https://cdn.gbmedia.com.br/images/w_297,f_auto,fl_progressive,q_auto:eco,w_600/v1/imagens/product/B88203/33ef7761-c88e-49d8-8029-4d3cb6f68f4c-lily-cr-acet-cpo-v8-b48060-frontal.jpg"},{"id":"floratta-red","nome":"Floratta Red Desodorante Colônia 75ml","marca":"O Boticário","categoria":"Perfumaria","tags":["perfumaria","o boticario"],"precoCentavos":17490,"precoConfirmado":true,"descricao":"Fragrância feminina envolvente, romântica e cheia de personalidade.","foto":"imagens/produtos/floratta-red.jpg","emEstoque":true,"destaque":false,"novo":false,"maisVendido":false,"precoFonte":"https://www.belezanaweb.com.br/floratta-red-o-boticario-desodorante-colonia-75ml/","precoFonteNome":"Beleza na Web (loja oficial, vendido por O Boticário)","precoData":"2026-12-21","fotoFonte":"https://cdn.gbmedia.com.br/images/w_297,f_auto,fl_progressive,q_auto:eco,w_600/v1/imagens/product/B48303/857d5dd4-34f9-42fb-89d8-eb100de3d612-bt-48303-floratta-red-1.jpg"},{"id":"egeo-dolce","nome":"Egeo Dolce Desodorante Colônia 90ml","marca":"O Boticário","categoria":"Perfumaria","tags":["perfumaria","o boticario"],"precoCentavos":16490,"precoConfirmado":true,"descricao":"Perfumação doce e moderna com sensação de conforto e leveza.","foto":"imagens/produtos/egeo-dolce.jpg","emEstoque":true,"destaque":false,"novo":false,"maisVendido":false,"precoFonte":"https://www.belezanaweb.com.br/egeo-dolce-boticario-desodorante-colonia-feminino-90ml","precoFonteNome":"Beleza na Web (loja oficial, vendido por O Boticário)","precoData":"2026-12-08","fotoFonte":"https://cdn.gbmedia.com.br/images/w_297,f_auto,fl_progressive,q_auto:eco,w_600/v1/imagens/products/B82688/Egeo-Des-Col-Dolce-C-Car-90Ml-B82688_.jpg"},{"id":"cuide-se-bem-deleite","nome":"Cuide-se Bem Deleite Loção Corporal 400ml","marca":"O Boticário","categoria":"Corpo & Banho","tags":["corpo & banho","o boticario"],"precoCentavos":7890,"precoConfirmado":false,"descricao":"Loção corporal cremosa com fragrância marcante e sensação acolhedora.","foto":"imagens/sem-foto.svg","emEstoque":true,"destaque":false,"novo":false,"maisVendido":false,"precoFonte":"https://www.belezanaweb.com.br/o-boticario/cuide-se-bem/deleite/","precoFonteNome":"Beleza na Web (loja oficial, vendido por O Boticário)","precoData":"2026-11-12"},{"id":"boticollection-acqua-fresca","nome":"Boticollection Acqua Fresca 100ml","marca":"O Boticário","categoria":"Perfumaria","tags":["perfumaria","o boticario"],"precoCentavos":17990,"precoConfirmado":true,"descricao":"Colônia fresca e vibrante inspirada em momentos leves e refrescantes.","foto":"imagens/produtos/boticollection-acqua-fresca.jpg","emEstoque":true,"destaque":false,"novo":false,"maisVendido":false,"precoFonte":"https://www.belezanaweb.com.br/boticollection-acqua-fresca-boticario-desodorante-colonia-feminino-100ml/","precoFonteNome":"Beleza na Web (loja oficial, vendido por O Boticário)","precoData":"2026-12-20","fotoFonte":"https://cdn.gbmedia.com.br/images/w_297,f_auto,fl_progressive,q_auto:eco,w_600/v1/imagens/products/B47905/01_acqua_fresca_des_colonia_boticollection_frasco_frente.jpg"},{"id":"quasar-classic","nome":"Quasar Classic Desodorante Colônia 100ml","marca":"O Boticário","categoria":"Perfumaria","tags":["perfumaria","o boticario"],"precoCentavos":18990,"precoConfirmado":true,"descricao":"Perfume masculino clássico com notas frescas e amadeiradas.","foto":"imagens/produtos/quasar-classic.jpg","emEstoque":true,"destaque":false,"novo":false,"maisVendido":false,"precoFonte":"https://www.belezanaweb.com.br/quasar-classic-o-boticario-desodorante-colonia-masculino-100ml/","precoFonteNome":"Beleza na Web (loja oficial, vendido por O Boticário)","precoData":"2026-12-20","fotoFonte":"https://cdn.gbmedia.com.br/images/w_297,f_auto,fl_progressive,q_auto:eco,w_600/v1/imagens/product/B51243/5a9f04af-88a5-4c5d-9f7b-7fdb4d7d839d-bot-51243-quasar-classic-colonia-frontal-01.jpg"},{"id":"far-away-original","nome":"Far Away Original Deo Parfum 50ml","marca":"Avon","categoria":"Perfumaria","tags":["perfumaria","avon"],"precoCentavos":12490,"precoConfirmado":true,"descricao":"Perfume feminino clássico e sofisticado para acompanhar cada ocasião.","foto":"imagens/produtos/far-away-original.jpg","emEstoque":true,"destaque":false,"novo":false,"maisVendido":false,"precoFonte":"https://www.avon.com.br/p/far-away-original-deo-parfum-50-ml/AVNBRA-163483","precoFonteNome":"Avon (site oficial)","precoData":"2026-12-21","fotoFonte":"https://production.na01.natura.com/dw/image/v2/BFKR_PRD/on/demandware.static/-/Sites-avon-br-storefront-catalog/default/dwc9d0d720/produtos/AVNBRA-163483_1.jpg?sw=600&q=80"},{"id":"pur-blanca","nome":"Pur Blanca Original Deo Colônia 75ml","marca":"Avon","categoria":"Perfumaria","tags":["perfumaria","avon"],"precoCentavos":4990,"precoConfirmado":true,"descricao":"Fragrância floral delicada com sensação de pureza e frescor.","foto":"imagens/produtos/pur-blanca.jpg","emEstoque":true,"destaque":false,"novo":false,"maisVendido":false,"precoAntigoCentavos":7990,"precoFonte":"https://www.avon.com.br/p/pur-blanca-original-deo-colonia-75-ml/AVNBRA-135889","precoFonteNome":"Avon (site oficial)","precoData":"2026-12-21","fotoFonte":"https://production.na01.natura.com/dw/image/v2/BFKR_PRD/on/demandware.static/-/Sites-avon-br-storefront-catalog/default/dweb197987/produtos/AVNBRA-135889_1.jpg?sw=600&q=80"},{"id":"petit-attitude","nome":"Petit Attitude","marca":"Avon","categoria":"Perfumaria","tags":["perfumaria","avon"],"precoCentavos":5990,"precoConfirmado":false,"descricao":"Colônia suave e divertida ideal para o dia a dia das crianças.","foto":"imagens/sem-foto.svg","emEstoque":true,"destaque":false,"novo":false,"maisVendido":false},{"id":"tododia-ameixa-e-flor-de-cerejeira","nome":"Tododia Ameixa e Flor de Baunilha Creme Corporal 400ml","marca":"Natura","categoria":"Corpo & Banho","tags":["corpo & banho","natura"],"precoCentavos":7890,"precoConfirmado":true,"descricao":"Creme hidratante nutritivo para o corpo, com fragrância de ameixa e flor de baunilha.","foto":"imagens/produtos/tododia-ameixa-e-flor-de-cerejeira.jpg","emEstoque":true,"destaque":false,"novo":false,"maisVendido":false,"precoFonte":"https://www.natura.com.br/p/creme-desodorante-nutritivo-para-o-corpo-tododia-ameixa-e-flor-de-baunilha-400-ml/NATBRA-99818","precoFonteNome":"Natura (site oficial)","precoData":"2026-12-21","fotoFonte":"https://production.na01.natura.com/dw/image/v2/BFKR_PRD/on/demandware.static/-/Sites-natura-br-storefront-catalog/default/dw7b9f8978/NATBRA-99818_1.jpg?sw=600&q=80"},{"id":"kaiak-classico-masculino","nome":"Kaiak Clássico Masculino 100ml","marca":"Natura","categoria":"Perfumaria","tags":["perfumaria","natura"],"precoCentavos":18990,"precoConfirmado":true,"descricao":"Desodorante colônia masculina fresca com personalidade aventura.","foto":"imagens/produtos/kaiak-classico-masculino.jpg","emEstoque":true,"destaque":false,"novo":false,"maisVendido":false,"precoFonte":"https://www.natura.com.br/p/desodorante-colonia-kaiak-masculino-100-ml/NATBRA-108400","precoFonteNome":"Natura (site oficial)","precoData":"2026-12-20","fotoFonte":"https://production.na01.natura.com/dw/image/v2/BFKR_PRD/on/demandware.static/-/Sites-natura-br-storefront-catalog/default/dwd36d0c3f/Produtos/NATBRA-108400_1.jpg?sw=600&q=80"},{"id":"siage-mascara-capilar","nome":"Siàge Hair-Plastia Máscara Capilar 250g","marca":"Eudora","categoria":"Cabelos","tags":["cabelos","eudora"],"precoCentavos":5990,"precoAntigoCentavos":7499,"precoConfirmado":true,"descricao":"Máscara capilar de tratamento para fios mais fortes e brilhantes.","foto":"imagens/produtos/siage-mascara-capilar.jpg","emEstoque":true,"destaque":false,"novo":false,"maisVendido":false,"precoFonte":"https://www.belezanaweb.com.br/eudora-siage-hairplastia-mascara-capilar-250g","precoFonteNome":"Beleza na Web (loja oficial, vendido por Eudora)","precoData":"2026-12-18","fotoFonte":"https://cdn.gbmedia.com.br/images/w_297,f_auto,fl_progressive,q_auto:eco,w_600/v1/imagens/product/E01644/f5568b8c-dccf-4018-a956-436211af5ae6-eudora-siage-hairplastia-mascara-capilar-250g.png"},{"id":"club-6","nome":"Club 6 Desodorante Colônia Masculino 95ml","marca":"Eudora","categoria":"Perfumaria","tags":["perfumaria","eudora"],"precoCentavos":15490,"precoConfirmado":true,"descricao":"Perfume moderno com presença marcante e estilo jovial.","foto":"imagens/produtos/club-6.jpg","emEstoque":true,"destaque":false,"novo":false,"maisVendido":false,"precoFonte":"https://www.belezanaweb.com.br/club-6-desodorante-colonia-95ml-v4","precoFonteNome":"Beleza na Web (loja oficial, vendido por Eudora)","precoData":"2026-12-03","fotoFonte":"https://cdn.gbmedia.com.br/images/w_297,f_auto,fl_progressive,q_auto:eco,w_600/v1/imagens/product/E94091/6c321777-2fef-411f-a351-eeffea740baa-e94091-club-6-regular-des-col-95ml-1.jpg"}]}/*FALLBACK-END*/;
const LS={get(k,d){try{const v=localStorage.getItem('ms1:'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},
 set(k,v){try{localStorage.setItem('ms1:'+k,JSON.stringify(v));return true}catch(e){toast('Não foi possível salvar neste aparelho (memória cheia ou bloqueada). Nada foi perdido do que já estava salvo.','err');return false}},
 del(k){try{localStorage.removeItem('ms1:'+k)}catch(e){}}};
const S={pub:null,draft:null,prev:false,adm:false,f:{q:'',marca:'',cat:'',ord:'',promo:false,fav:false,est:false,col:''},
 cart:LS.get('cart',[]),favs:LS.get('favs',[]),cupom:null,co:Object.assign({modo:'',pag:''},LS.get('cliente',{})),lembrar:LS.get('lembrar',true),
 step:'itens',num:null,enviado:false,edit:null,nv:null,aba:(()=>{try{return sessionStorage.getItem('ms1:aba')||'prod'}catch(e){return 'prod'}})(),altOpen:false,altOk:false,nAlt:0,pq:'',dirty:false,aq:'',am:'',fotoData:null};
const $=s=>document.querySelector(s);
const cat=()=>S.prev&&S.draft?S.draft:S.pub;
const naoPublicado=()=>!!S.draft&&alteracoes().length>0;
const hoje=()=>new Date().toISOString().slice(0,10);
const ensureDraft=()=>{if(!S.draft){S.draft=clone(S.pub);LS.set('base',S.pub)}};
function salvarDraft(){S.draft.atualizadoEm=hoje();const n=JSON.stringify(S.draft).length;if(n>3e6)toast('Atenção: as fotos enviadas deste aparelho estão ocupando muito espaço. Toque em Salvar e Atualizar Loja logo.','err');return LS.set('draft',S.draft)}
let RESERVA=false;
async function carregarPublicado(){RESERVA=false;try{const r=await fetch('catalogo.json?v='+Date.now(),{cache:'no-store'});if(!r.ok)throw 0;const j=await r.json();if(!validate(j).ok)throw 0;return j}catch(e){RESERVA=true;return clone(FALLBACK)}}
let tt;function toast(m,t){const e=$('#toast');if(S.adm&&!$('#adm').hidden)m=String(m).replace(/^[^\p{L}\p{N}]+/u,'');e.textContent=m;e.className='on '+(t||'');clearTimeout(tt);tt=setTimeout(()=>{e.className=''},t==='err'?7000:t==='ok'?3600:2800)}
async function copiarTexto(txt,msg){try{await navigator.clipboard.writeText(txt);toast(msg||'Copiado!')}catch(e){const a=document.createElement('textarea');a.value=txt;a.setAttribute('readonly','');a.style.cssText='position:fixed;opacity:0';document.body.appendChild(a);a.select();let ok=false;try{ok=document.execCommand('copy')}catch(x){}a.remove();toast(ok?(msg||'Copiado!'):'Não foi possível copiar. Selecione o texto e copie manualmente.',ok?'':'err')}}
/* Troca o endereço da página sem quebrar quando o site é aberto dentro de outra página (ex.: prévia) */
function trocaEndereco(u){try{history.replaceState(null,'',u)}catch(e){}}
const waLink=(txt)=>'https://wa.me/'+cat().config.whatsapp+(txt?'?text='+encodeURIComponent(txt):'');

/* ===== 4. JANELAS: MODAL, GAVETA DA SACOLA E MENU LATERAL ===== */
let lastFocus;
function openModal(html,label){if($('#modal').hidden)lastFocus=document.activeElement;const m=$('#modal');m.innerHTML='<div class="box" role="dialog" aria-modal="true" aria-label="'+esc(label)+'"><button class="x" data-act="close" aria-label="Fechar">×</button>'+html+'</div>';m.hidden=false;document.body.classList.add('lock');const f=m.querySelector('[autofocus]')||m.querySelector('.x');f.focus()}
function closeModal(){const m=$('#modal');m.hidden=true;m.innerHTML='';if(!algumPainelAberto())document.body.classList.remove('lock');if(lastFocus&&lastFocus.focus)lastFocus.focus()}
const algumPainelAberto=()=>!$('#gaveta').hidden||!$('#menu').hidden;
const focoPainel={};
function abrirPainel(id){const el=$('#'+id);if(!el.hidden)return;focoPainel[id]=document.activeElement;el.hidden=false;document.body.classList.add('lock');requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.add('on')))}
function fecharPainel(id){const el=$('#'+id);if(el.hidden)return;el.classList.remove('on');setTimeout(()=>{el.hidden=true;if(!algumPainelAberto()&&$('#modal').hidden)document.body.classList.remove('lock')},260);const f=focoPainel[id];if(f&&f.focus)f.focus()}

/* ===== 5. VITRINE ===== */
function aplicarTema(k){const t=tema(k),st=document.body.style;['p','pd','pl'].forEach(x=>st.setProperty('--'+x,t[x]));document.body.dataset.marca=k||'inicio';const m=document.querySelector('meta[name=theme-color]');if(m)m.content=t.p}
/* Coleções da página inicial (mesmo jeito das grandes lojas: Ofertas, Mais vendidos...) */
const COLECOES=[
 {k:'promo',nome:'Ofertas',ico:'🔥',f:p=>emPromo(p)},
 {k:'mv',nome:'Mais vendidos',ico:'★',f:p=>!!(p.maisVendido||p.destaque)},
 {k:'novo',nome:'Novidades',ico:'✨',f:p=>!!p.novo},
 {k:'ate60',nome:'Até R$ 60',ico:'💝',f:p=>p.precoConfirmado&&p.precoCentavos<=6000}];
const daMarca=p=>!S.f.marca||marcaKey(p.marca)===S.f.marca||(!marcaKey(p.marca)&&p.marca===S.f.marca);
function filtrados(){const c=cat(),f=S.f,q=norm(f.q),col=COLECOES.find(x=>x.k===f.col);
 const l=c.produtos.filter(p=>(!q||norm([p.nome,p.marca,nomeMarca(p.marca),p.categoria].concat(p.tags||[]).join(' ')).includes(q))&&daMarca(p)&&(!f.cat||p.categoria===f.cat)&&(!f.promo||emPromo(p))&&(!f.fav||S.favs.includes(p.id))&&(!f.est||p.emEstoque)&&(!col||col.f(p)));
 if(!f.ord)l.sort((a,b)=>(b.emEstoque-a.emEstoque)||(b.precoConfirmado-a.precoConfirmado)||(!!b.maisVendido-!!a.maisVendido)||(!!b.destaque-!!a.destaque));if(f.ord==='menor')l.sort((a,b)=>a.precoCentavos-b.precoCentavos);if(f.ord==='maior')l.sort((a,b)=>b.precoCentavos-a.precoCentavos);
 if(f.ord==='desc')l.sort((a,b)=>(emPromo(b)?desconto(b):0)-(emPromo(a)?desconto(a):0));return l}
const imgTag=(p,w)=>'<img src="'+esc(safeFoto(p.foto))+'" alt="'+esc(p.nome)+'" loading="lazy" width="'+w+'" height="'+w+'" onerror="this.onerror=null;this.src=\''+SEMFOTO+'\';this.parentNode.classList.add(\'nofoto\')">';
const precoHTML=p=>p.precoConfirmado?'<p class="preco">'+(emPromo(p)?'<s>'+brl(p.precoAntigoCentavos)+'</s>':'')+brl(p.precoCentavos)+'</p>':'<p class="preco consulta">Consulte o preço</p>';
const botao=p=>!p.emEstoque?'<button class="btn alt" data-act="avise" data-id="'+p.id+'">Esgotado · Avise-me</button>':!p.precoConfirmado?'<button class="btn alt" data-act="consultar" data-id="'+p.id+'">Consultar no WhatsApp</button>':'<button class="btn" data-act="add" data-id="'+p.id+'">'+ICO.sacola+' Adicionar</button>';
function selos(p){const s=[];if(emPromo(p))s.push('<span class="selo promo">-'+desconto(p)+'%</span>');if(p.maisVendido)s.push('<span class="selo mv">★ Mais vendido</span>');if(p.novo)s.push('<span class="selo novo">Novidade</span>');if(!s.length&&p.destaque)s.push('<span class="selo">Destaque</span>');return s.length?'<span class="selos">'+s.join('')+'</span>':''}
function card(p,i){const f=S.favs.includes(p.id),sf=safeFoto(p.foto)===SEMFOTO,k=marcaKey(p.marca);
 return '<article class="card rv" style="--d:'+((i||0)%4)*70+'ms" data-m="'+(k||'outra')+'"><button class="img'+(sf?' nofoto':'')+'" data-act="det" data-id="'+p.id+'" aria-label="Ver detalhes de '+esc(p.nome)+'">'+imgTag(p,300)+selos(p)+(!p.emEstoque?'<span class="tag off">Esgotado</span>':'')+'</button>'
 +'<button class="fav" data-act="fav" data-id="'+p.id+'" aria-pressed="'+f+'" aria-label="Favoritar '+esc(p.nome)+'">'+(f?'♥':'♡')+'</button>'
 +'<div class="info"><small>'+esc(nomeMarca(p.marca))+'</small><h3>'+esc(p.nome)+'</h3>'+precoHTML(p)+botao(p)+'<button class="lnk shr" data-act="sharewa" data-id="'+p.id+'">'+ICO.wa+' Indicar</button></div></article>'}
function marcasDoCatalogo(){const c=cat(),out=MARCAS.map(k=>({k,nome:TEMAS[k].nome}));c.produtos.forEach(p=>{if(!marcaKey(p.marca)&&!out.some(o=>o.k===p.marca))out.push({k:p.marca,nome:p.marca})});return out}
function rMarcas(){const f=S.f,ms=marcasDoCatalogo(),todos=[{k:'',nome:'Início'}].concat(ms);
 $('#marcas').innerHTML=todos.map(o=>'<button class="mk'+(f.marca===o.k&&!f.col?' on':'')+'" data-act="marca" data-v="'+esc(o.k)+'" style="--mc:'+tema(TEMAS[o.k]?o.k:'').p+'"'+(f.marca===o.k?' aria-current="true"':'')+'>'+esc(o.nome)+'</button>').join('')
  +COLECOES.slice(0,3).map(o=>'<button class="mk col'+(f.col===o.k?' on':'')+'" data-act="col" data-v="'+o.k+'">'+o.nome+'</button>').join('');
 $('#menu-marcas').innerHTML=todos.map(o=>'<button class="mm'+(f.marca===o.k?' on':'')+'" data-act="marca" data-v="'+esc(o.k)+'" style="--mc:'+tema(TEMAS[o.k]?o.k:'').p+'">'+(o.k&&TEMAS[o.k]?logoHTML(o.k):'<span class="wm">'+esc(o.nome)+'</span>')+'</button>').join('');
 const bar=$('#marcas'),on=bar.querySelector('.on');if(on)bar.scrollLeft=on.offsetLeft-bar.offsetLeft-(bar.clientWidth-on.offsetWidth)/2}
/* Carrossel do topo: fotos reais + produtos reais da marca */
let carT=null,carI=0;
function slideHTML(k,i,tipo){const c=cat(),t=tema(k),eh=k&&TEMAS[k],ps=c.produtos.filter(p=>(!k||marcaKey(p.marca)===k)&&safeFoto(p.foto)!==SEMFOTO&&p.emEstoque).sort((a,b)=>(emPromo(b)-emPromo(a))||(!!b.destaque-!!a.destaque)).slice(0,3);
 let tit,sub,olho,cta,foto=t.foto;
 if(tipo==='retirada'){const r=contato(c.config).retirada;foto=FOTO_RETIRADA;olho='Retirada grátis';tit='Compre aqui e retire em Barueri';sub=r.endereco+'. Combine o horário pelo WhatsApp.';cta='<a class="btn claro" href="'+esc(mapsUrl(c.config))+'" target="_blank" rel="noopener">'+ICO.pin+' Ver no mapa</a>'}
 else if(eh){const n=c.produtos.filter(p=>marcaKey(p.marca)===k).length;olho=n+(n===1?' produto':' produtos')+' à pronta entrega';tit=t.titulo;sub=t.sub;cta='<button class="btn claro" data-act="'+(S.f.marca===k?'irprod':'marca')+'" data-v="'+k+'">Ver produtos '+esc(t.nome)+' →</button>'}
 else{olho=t.olho;tit=c.config.banner;sub=t.sub;cta='<a class="btn claro" href="#produtos">Ver produtos →</a><button class="btn vidro" data-act="irwa">'+ICO.wa+' WhatsApp</button>'}
 const H=i===0?'h1':'h2';
 return '<div class="sl'+(i===0?' on':'')+'" style="--sp:'+t.p+';--spd:'+t.pd+'" data-i="'+i+'" role="group" aria-roledescription="slide" aria-label="'+(i+1)+'"><img class="sl-foto" src="'+FOTO(foto,1600,900)+'" srcset="'+FOTO(foto,800,700)+' 800w,'+FOTO(foto,1600,900)+' 1600w" sizes="100vw" alt="" '+(i===0?'fetchpriority="high"':'loading="lazy"')+' onerror="this.remove()">'
 +'<div class="sl-veu"></div><div class="wrap sl-in"><div class="sl-txt">'+(eh?'<div class="sl-logo">'+logoHTML(k)+'</div>':'')+'<p class="eyebrow">'+esc(olho)+'</p><'+H+' class="sl-tit">'+esc(tit)+'</'+H+'><p class="sub">'+esc(sub)+'</p><div class="cta">'+cta+'</div></div>'
 +(ps.length&&tipo!=='retirada'?'<div class="sl-prods" aria-hidden="true">'+ps.map((p,j)=>'<button class="sp" tabindex="-1" data-act="det" data-id="'+p.id+'" style="--j:'+j+'"><img src="'+esc(safeFoto(p.foto))+'" alt="" loading="lazy" onerror="this.closest(\'.sp\').remove()">'+(emPromo(p)?'<b>-'+desconto(p)+'%</b>':'')+'</button>').join('')+'</div>':'')+'</div></div>'}
function rHero(){const k=TEMAS[S.f.marca]?S.f.marca:'';clearInterval(carT);carI=0;
 const sl=S.f.marca?[[k,'marca']]:[['','inicio']].concat(MARCAS.map(m=>[m,'marca']),[['','retirada']]);
 $('#hero').innerHTML='<div class="car" aria-roledescription="carrossel" aria-label="Destaques">'+sl.map((s,i)=>slideHTML(s[0],i,s[1])).join('')
  +(sl.length>1?'<button class="car-seta ant" data-act="carant" aria-label="Anterior">‹</button><button class="car-seta prox" data-act="carprox" aria-label="Próximo">›</button><div class="car-pontos">'+sl.map((s,i)=>'<button class="'+(i?'':'on')+'" data-act="carir" data-v="'+i+'" aria-label="Destaque '+(i+1)+'"></button>').join('')+'</div>':'')+'</div>';
 if(sl.length>1&&!matchMedia('(prefers-reduced-motion: reduce)').matches)carT=setInterval(()=>{if(!document.hidden&&!$('#hero').matches(':hover'))carIr(carI+1)},6500)}
function carIr(i){const s=[...document.querySelectorAll('#hero .sl')];if(!s.length)return;carI=(i+s.length)%s.length;s.forEach((x,j)=>x.classList.toggle('on',j===carI));document.querySelectorAll('.car-pontos button').forEach((x,j)=>x.classList.toggle('on',j===carI))}
function rColecoes(){const c=cat(),base=c.produtos.filter(p=>daMarca(p)&&p.emEstoque);
 const cards=COLECOES.map(o=>({o,l:base.filter(o.f).filter(p=>safeFoto(p.foto)!==SEMFOTO)})).filter(x=>x.l.length);
 $('#colecoes').innerHTML=cards.map((x,i)=>'<button class="colc rv" style="--d:'+i*80+'ms" data-act="col" data-v="'+x.o.k+'"><b>'+x.o.nome+' <span aria-hidden="true">'+x.o.ico+'</span></b><span class="colimgs">'+x.l.slice(0,3).map(p=>'<span class="ci">'+(emPromo(p)?'<i>-'+desconto(p)+'%</i>':'')+'<img src="'+esc(safeFoto(p.foto))+'" alt="" loading="lazy" onerror="this.parentNode.remove()"></span>').join('')+'</span><span class="colver">Ver produtos →</span></button>').join('');
 $('#colecoes').hidden=!cards.length}
function rMarcasGrid(){const c=cat(),el=$('#marcasgrid');el.hidden=!!S.f.marca;if(el.hidden)return;
 $('#mgrid').innerHTML=MARCAS.map((k,i)=>{const t=TEMAS[k],n=c.produtos.filter(p=>marcaKey(p.marca)===k).length;return '<button class="mcard rv" style="--mc:'+t.p+';--mcl:'+t.pl+';--d:'+i*90+'ms" data-act="marca" data-v="'+k+'"><span class="mfoto"><img src="'+FOTO(t.foto,600,420)+'" alt="" loading="lazy" onerror="this.remove()"></span><span class="mplaca">'+logoHTML(k)+'</span><span class="mtx">'+n+(n===1?' produto':' produtos')+' · Ver tudo →</span></button>'}).join('')}
function rFiltros(){const c=cat(),f=S.f,cs=[...new Set(c.produtos.filter(daMarca).map(p=>p.categoria))].sort();
 if(f.cat&&!cs.includes(f.cat))f.cat='';
 const ativos=!!(f.q||f.marca||f.cat||f.ord||f.promo||f.fav||f.est||f.col),ms=marcasDoCatalogo();
 $('#filtros').innerHTML='<div class="chips" role="group" aria-label="Categorias"><button class="chip'+(!f.cat?' on':'')+'" data-act="cat" data-v="">Tudo</button>'+cs.map(x=>'<button class="chip'+(f.cat===x?' on':'')+'" data-act="cat" data-v="'+esc(x)+'">'+esc(x)+'</button>').join('')+'</div>'
 +'<div class="fbar"><select id="fmarca" aria-label="Marca"><option value="">Todas as marcas</option>'+ms.map(o=>'<option value="'+esc(o.k)+'"'+(f.marca===o.k?' selected':'')+'>'+esc(o.nome)+'</option>').join('')+'</select><select id="ford" aria-label="Ordenar"><option value="">Mais relevantes</option><option value="menor"'+(f.ord==='menor'?' selected':'')+'>Menor preço</option><option value="maior"'+(f.ord==='maior'?' selected':'')+'>Maior preço</option><option value="desc"'+(f.ord==='desc'?' selected':'')+'>Maior desconto</option></select></div>'
 +'<div class="toggles">'+[['promo','Em promoção'],['est','Só disponíveis'],['fav','Meus favoritos']].map(o=>'<label class="tg"><input type="checkbox" data-tg="'+o[0]+'"'+(f[o[0]]?' checked':'')+'><span>'+o[1]+'</span></label>').join('')+(ativos?'<button class="lnk" data-act="limpar">Limpar filtros</button>':'')+'</div>'}
function rContato(){const c=cat().config,ct=contato(c),bloco=retiradaHTML(c);
 document.querySelectorAll('[data-insta]').forEach(a=>{a.href=instaUrl(c);a.querySelector('span').textContent='@'+ct.instagram});
 document.querySelectorAll('[data-retirada]').forEach(el=>{el.innerHTML=bloco})}
function retiradaHTML(c){const r=contato(c).retirada;return '<p class="end"><b>'+esc(r.endereco)+'</b><br>CEP '+esc(r.cep)+'</p><div class="endbt"><a class="btn alt s" href="'+esc(mapsUrl(c))+'" target="_blank" rel="noopener">'+ICO.pin+' Ver no Google Maps</a><button type="button" class="btn alt s" data-act="copiaend">'+ICO.copia+' Copiar endereço</button></div>'}
function rLoja(){const c=cat();document.title=c.config.loja+' | Cosméticos e Beleza';
 const w=waLink();$('#wa').href=w;document.querySelectorAll('[data-wa]').forEach(a=>a.href=w);const h=LS.get('wahide',false);$('#waw').hidden=h;$('#bwa').hidden=!h;
 const l=filtrados(),k=S.f.marca,col=COLECOES.find(x=>x.k===S.f.col);$('#ptitulo').textContent=(col?col.nome:k?'Produtos '+(TEMAS[k]?TEMAS[k].nome:k):'Nossos produtos')+(col&&k?' · '+(TEMAS[k]?TEMAS[k].nome:k):'');
 $('#cont').textContent=l.length+(l.length===1?' produto':' produtos');$('#grade').innerHTML=l.length?l.map(card).join(''):'<div class="vazio"><p><b>Nenhum produto encontrado.</b></p><p class="hint">Tente outra busca ou limpe os filtros. Se não achar o que procura, chame a gente no WhatsApp.</p><div class="acts"><button class="btn alt" data-act="limpar">Limpar filtros</button><button class="btn wa" data-act="irwa">Perguntar no WhatsApp</button></div></div>';
 $('#nfav').textContent=S.favs.length;$('#nfav').hidden=!S.favs.length;document.querySelector('[data-act=favs]').classList.toggle('on',S.f.fav);rHub();revelar()}
function rVitrine(){aplicarTema(TEMAS[S.f.marca]?S.f.marca:'');rMarcas();rHero();rColecoes();rMarcasGrid();rFiltros();rLoja();rContato()}
function escolherMarca(k,rolar){S.f.marca=k;S.f.cat='';S.f.col='';fecharPainel('menu');if(location.hash!=='#admin')trocaEndereco(k?'#marca-'+(TEMAS[k]?k:slug(k)):location.pathname);rVitrine();if(rolar)scrollTo({top:0,behavior:'smooth'})}
function escolherColecao(k){S.f.col=S.f.col===k?'':k;rMarcas();rFiltros();rLoja();$('#produtos').scrollIntoView({behavior:'smooth'})}
/* Animação de entrada: os elementos aparecem suavemente ao rolar a página */
let obs=null;function revelar(){const els=document.querySelectorAll('.rv:not(.vis)');if(!('IntersectionObserver' in window)){els.forEach(e=>e.classList.add('vis'));return}
 if(!obs)obs=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('vis');obs.unobserve(e.target)}}),{rootMargin:'0px 0px -40px 0px'});els.forEach(e=>obs.observe(e))}
/* Animação de "voar para a sacola" */
function voar(img){if(!img||matchMedia('(prefers-reduced-motion: reduce)').matches)return;const alvo=!$('#hub').hidden?$('#hub'):document.querySelector('[data-act=cart]');if(!alvo)return;const a=img.getBoundingClientRect(),b=alvo.getBoundingClientRect();if(!a.width)return;
 const c=img.cloneNode();c.className='voa';c.removeAttribute('loading');Object.assign(c.style,{left:a.left+'px',top:a.top+'px',width:a.width+'px',height:a.height+'px'});document.body.appendChild(c);
 const dx=b.left+b.width/2-(a.left+a.width/2),dy=b.top+b.height/2-(a.top+a.height/2);
 const an=c.animate([{transform:'translate(0,0) scale(1)',opacity:1,borderRadius:'12px'},{transform:'translate('+dx*.5+'px,'+(dy*.5-80)+'px) scale(.55)',opacity:.95,offset:.55},{transform:'translate('+dx+'px,'+dy+'px) scale(.12)',opacity:.3,borderRadius:'50%'}],{duration:750,easing:'cubic-bezier(.5,0,.3,1)'});an.onfinish=()=>c.remove()}
function detalhes(id){const p=cat().produtos.find(x=>x.id===id);if(!p)return;
 openModal('<div class="det"><div class="dimg img'+(safeFoto(p.foto)===SEMFOTO?' nofoto':'')+'">'+imgTag(p,340)+selos(p)+'</div><div class="dtx"><p class="dmarca">'+esc(nomeMarca(p.marca))+' · '+esc(p.categoria)+'</p><h2>'+esc(p.nome)+'</h2>'+precoHTML(p)+(emPromo(p)?'<p class="hint">Economia de '+brl(p.precoAntigoCentavos-p.precoCentavos)+' ('+desconto(p)+'% de desconto)</p>':'')+(!p.precoConfirmado?'<p class="hint">Valor sujeito a confirmação pela loja.</p>':'')+'<p class="hint">'+(p.emEstoque?'✓ Disponível para pronta entrega':'Esgotado no momento')+'</p><p>'+esc(p.descricao)+'</p><div class="acts">'+botao(p)+'</div><div class="acts"><button class="btn alt" data-act="fav" data-id="'+p.id+'">'+(S.favs.includes(p.id)?'♥ Favoritado':'♡ Favoritar')+'</button><button class="btn alt" data-act="sharewa" data-id="'+p.id+'">'+ICO.wa+' Indicar no WhatsApp</button><button class="btn alt" data-act="share" data-id="'+p.id+'">Compartilhar link</button></div></div></div>',p.nome)}
function adicionar(id,b){const p=cat().produtos.find(x=>x.id===id);if(!p)return;if(!p.emEstoque)return toast('Produto esgotado.','err');if(!p.precoConfirmado)return toast('Preço a confirmar: consulte pelo WhatsApp.','err');
 const it=S.cart.find(i=>i.id===id);if(it){if(it.qtd>=99)return toast('Quantidade máxima atingida.','err');it.qtd++}else S.cart.push({id,qtd:1});S.num=null;S.enviado=false;LS.set('cart',S.cart);
 const im=b&&(b.closest('.card,.det')||document).querySelector('.img img,.dimg img');rHub();voar(im);
 if(b&&b.classList.contains('btn')){const o=b.innerHTML;b.classList.add('feito');b.innerHTML='✓ Adicionado!';setTimeout(()=>{b.classList.remove('feito');b.innerHTML=o},1300)}
 const hub=$('#hub');hub.classList.remove('pulo');void hub.offsetWidth;hub.classList.add('pulo');toast('✓ '+p.nome+' foi para a sacola.');if(!$('#gaveta').hidden)rGaveta()}
const linkProduto=id=>location.href.split('#')[0]+'#produto-'+id;
function consultar(id){const p=cat().produtos.find(x=>x.id===id);if(p)window.open(waLink('Olá! Gostaria de saber o preço e a disponibilidade de: '+p.nome+' ('+nomeMarca(p.marca)+').'),'_blank','noopener')}
function avise(id){const p=cat().produtos.find(x=>x.id===id);if(p)window.open(waLink('Olá! Quero ser avisada quando chegar: '+p.nome+' ('+nomeMarca(p.marca)+').'),'_blank','noopener')}
function indicarWa(id){const p=cat().produtos.find(x=>x.id===id);if(!p)return;const txt='Olha que lindo na '+cat().config.loja+': '+p.nome+' ('+nomeMarca(p.marca)+')'+(p.precoConfirmado?' por '+brl(p.precoCentavos):'')+' '+linkProduto(id);window.open('https://wa.me/?text='+encodeURIComponent(txt),'_blank','noopener')}
async function compartilhar(id){const p=cat().produtos.find(x=>x.id===id),u=linkProduto(id);try{if(navigator.share){await navigator.share({title:p.nome,text:p.nome+' — '+cat().config.loja,url:u});return}copiarTexto(u,'Link copiado.')}catch(e){if(e&&e.name!=='AbortError')toast('Não foi possível compartilhar. Copie o link da barra do navegador.','err')}}

/* ===== 6. SACOLA (HUB + GAVETA) E PEDIDO EM ETAPAS ===== */
const T=()=>totais(S.cart,cat().produtos,S.cupom);
function rHub(){const t=T(),hub=$('#hub'),n=t.itens;$('#ncart').textContent=n;$('#ncart').hidden=!n;hub.hidden=!n||S.adm&&!S.prev;if(!n)return;
 $('#hub-mini').innerHTML=t.linhas.slice(-3).reverse().map(l=>'<span class="mini-img'+(safeFoto(l.p.foto)===SEMFOTO?' nofoto':'')+'">'+imgTag(l.p,36)+'</span>').join('');
 $('#hub-txt').innerHTML='<b>'+n+(n===1?' item':' itens')+'</b><span>'+brl(t.total)+'</span>'}
const ETAPAS=[['itens','Itens'],['entrega','Entrega'],['dados','Pagamento'],['resumo','Enviar']];
function abrirGaveta(step){S.step=step||'itens';rGaveta();abrirPainel('gaveta');setTimeout(()=>{const f=$('#gaveta .gv-x');if(f)f.focus()},30)}
function barraEtapas(){const i=ETAPAS.findIndex(e=>e[0]===S.step);return '<ol class="etapas" aria-label="Etapas do pedido">'+ETAPAS.map((e,j)=>'<li class="'+(j<i?'ok':j===i?'on':'')+'"'+(j===i?' aria-current="step"':'')+'><i>'+(j<i?'✓':j+1)+'</i><span>'+e[1]+'</span></li>').join('')+'</ol>'}
const campo=(id,l,x,ph)=>'<div class="fld" data-f="'+id+'"><label for="c_'+id+'">'+l+'</label><input id="c_'+id+'" name="'+id+'" value="'+esc(S.co[id]||'')+'" '+(ph?'placeholder="'+esc(ph)+'" ':'')+(x||'')+'><small class="err" id="e_'+id+'"></small></div>';
const opcao=(nome,v,tit,sub,ico)=>'<label class="opc'+(S.co[nome]===v?' on':'')+'"><input type="radio" name="'+nome+'" value="'+v+'"'+(S.co[nome]===v?' checked':'')+'><span class="oi" aria-hidden="true">'+ico+'</span><span><b>'+tit+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</span></label>';
function rGaveta(){const t=T(),cfg=cat().config,s=S.step;let corpo='',pe='';
 const cab='<div class="gv-cab"><h2>'+(s==='itens'?'Sua sacola':'Finalizar pedido')+'</h2><button class="gv-x x" data-act="fechagv" aria-label="Fechar sacola">×</button></div>'+(t.linhas.length?barraEtapas():'');
 if(!t.linhas.length&&s!=='resumo'){S.step='itens';corpo='<div class="gv-vazia"><p class="big">🛍️</p><p><b>Sua sacola está vazia.</b></p><p class="hint">Toque em “Adicionar à sacola” nos produtos que você gostar.</p><button class="btn" data-act="fechagv">Ver produtos</button></div>'+historico()}
 else if(s==='itens'){const b=cfg.beneficio;
  corpo=t.linhas.map(l=>'<div class="li"><span class="li-img'+(safeFoto(l.p.foto)===SEMFOTO?' nofoto':'')+'">'+imgTag(l.p,60)+'</span><div class="li-tx"><b>'+esc(l.p.nome)+'</b><small>'+esc(nomeMarca(l.p.marca))+' · '+brl(l.p.precoCentavos)+'</small>'+(!l.p.emEstoque?'<span class="pill w">Esgotado</span>':'')+(!l.p.precoConfirmado?'<span class="pill w">Preço a confirmar</span>':'')
   +'<div class="li-bt"><div class="qty"><button data-act="menos" data-id="'+l.p.id+'" aria-label="Diminuir quantidade de '+esc(l.p.nome)+'">−</button><b aria-live="polite">'+l.qtd+'</b><button data-act="mais" data-id="'+l.p.id+'" aria-label="Aumentar quantidade de '+esc(l.p.nome)+'">+</button></div><button class="lnk" data-act="rm" data-id="'+l.p.id+'">Remover</button></div></div><b class="li-tot">'+brl(l.total)+'</b></div>').join('')
  +(b.ativo?(t.sub>=b.minimoCentavos?'<p class="ben ok">Você atingiu o valor do benefício!</p>':'<p class="ben">'+esc(b.texto.replace('{valor}',brl(b.minimoCentavos-t.sub)))+'</p><div class="prog"><i style="width:'+Math.round(t.sub*100/b.minimoCentavos)+'%"></i></div>'):'')
  +'<details class="cupom"'+(S.cupom?' open':'')+'><summary>Tem cupom de desconto?</summary><div class="cuprow"><input id="cup" value="'+esc(S.cupom?S.cupom.codigo:'')+'" autocapitalize="characters" aria-label="Código do cupom" placeholder="Digite o código"><button class="btn alt" data-act="cupom">Aplicar</button></div><small class="err">'+esc(t.cupomMsg)+'</small></details>'
  +(t.bloq.length?'<ul class="blk">'+t.bloq.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'')+historico();
  pe=totaisHTML(t)+'<button class="btn grande" data-act="next"'+(t.bloq.length?' disabled':'')+'>Continuar →</button><button class="lnk cont" data-act="fechagv">Continuar comprando</button>'}
 else if(s==='entrega'){const ent=S.co.modo==='Entrega',ret=S.co.modo==='Retirada';
  corpo='<form id="coform" novalidate><p class="pergunta">Como você quer receber?</p><div class="opcs" data-f="modo">'+opcao('modo','Retirada','Retirar na loja','Sem custo · Barueri - SP',ICO.loja)+opcao('modo','Entrega','Receber em casa','Taxa combinada no WhatsApp',ICO.moto)+'</div><small class="err" id="e_modo"></small>'
  +(ent?'<p class="hint aviso-frete">🛵 <b>Taxa de entrega:</b> depende do bairro e é combinada com a loja no WhatsApp, antes de você pagar.</p>':'')+(ret?'<div class="caixa-ret"><p class="hint">Endereço para retirada:</p>'+retiradaHTML(cfg)+'<p class="hint">Combine o melhor horário pelo WhatsApp depois de enviar o pedido.</p></div>':'')
  +(ent?'<div class="caixa-ent">'+campo('cep','CEP','inputmode="numeric" maxlength="9" autocomplete="postal-code"','00000-000')+'<small class="hint" id="cepst" aria-live="polite">Digite o CEP que a gente preenche o resto.</small><div class="g2">'+campo('cidade','Cidade','autocomplete="address-level2"')+campo('bairro','Bairro')+'</div>'+campo('rua','Rua ou avenida','autocomplete="address-line1"')+'<div class="g2">'+campo('numero','Número','inputmode="numeric"')+campo('compl','Complemento (opcional)','','Apto, bloco…')+'</div></div>':'')+'</form>';
  pe=totaisHTML(t,true)+'<div class="pe2"><button class="btn alt" data-act="back">← Voltar</button><button class="btn grande" data-act="next">Continuar →</button></div>'}
 else if(s==='dados'){const d=S.co;
  corpo='<form id="coform" novalidate><p class="pergunta">Seus dados</p><div class="g2">'+campo('nome','Nome','autocomplete="given-name"')+campo('sobrenome','Sobrenome','autocomplete="family-name"')+'</div>'
  +'<p class="pergunta">Como vai pagar?</p><div class="opcs tres" data-f="pag">'+opcao('pag','Pix','Pix','',ICO.pix)+opcao('pag','Cartão','Cartão','',ICO.cartao)+opcao('pag','Dinheiro','Dinheiro','',ICO.dinheiro)+'</div><small class="err" id="e_pag"></small>'
  +(d.pag==='Dinheiro'?campo('troco','Troco para quanto? (opcional)','inputmode="decimal"','Ex.: R$ 100,00'):'')
  +'<div class="fld"><label for="c_obs">Observações (opcional)</label><textarea id="c_obs" name="obs" rows="2" placeholder="Ex.: é presente; prefiro retirar à tarde">'+esc(d.obs||'')+'</textarea></div>'
  +'<label class="chk lembrar"><input type="checkbox" id="c_lembrar"'+(S.lembrar?' checked':'')+'> Lembrar meus dados neste aparelho para a próxima compra</label><p class="hint">O pagamento é combinado e confirmado com a loja pelo WhatsApp.</p></form>';
  pe=totaisHTML(t,true)+'<div class="pe2"><button class="btn alt" data-act="back">← Voltar</button><button class="btn grande" data-act="next">Ver resumo →</button></div>'}
 else{if(!S.num)S.num=numeroPedido(LS.get('orders',[]).map(o=>o.id));const m=mensagem(cfg,t,S.co,S.cupom,S.num);
  corpo='<p class="pergunta">Pedido <b>#'+esc(S.num)+'</b> pronto!</p><ol class="passos zap"><li class="'+(S.enviado?'ok':'on')+'">Toque no botão verde <b>Enviar pedido pelo WhatsApp</b>.</li><li>No WhatsApp, toque na setinha de <b>enviar</b>. Só abrir o WhatsApp não envia o pedido.</li><li>Volte aqui e confirme que enviou.</li></ol>'+(S.co.modo==='Entrega'?'<p class="hint">🛵 A taxa de entrega é combinada com a loja no WhatsApp.</p>':'')+'<p class="hint">Confira o pedido:</p><pre id="resumo">'+esc(m)+'</pre>'
  +(S.enviado?'<div class="caixa-ok"><p><b>Já tocou em enviar lá no WhatsApp?</b> Então está tudo certo! A loja vai confirmar seu pedido por lá.</p><button class="btn alt" data-act="limparsacola">✓ Sim, já enviei. Esvaziar a sacola</button><p class="hint">Não enviou? Toque de novo no botão verde.</p></div>':'');
  pe='<button class="btn wa grande" data-act="zap">'+ICO.wa+' Enviar pedido pelo WhatsApp</button><div class="pe2"><button class="btn alt" data-act="back">← Corrigir</button><button class="btn alt" data-act="copiar">'+ICO.copia+' Copiar resumo</button></div>'}
 $('#gvc').innerHTML=cab+'<div class="gv-corpo">'+corpo+'</div>'+(pe?'<div class="gv-pe">'+pe+'</div>':'')}
function totaisHTML(t,curto){return '<div class="tots">'+(curto?'':'<div class="tot"><span>Subtotal</span><span>'+brl(t.sub)+'</span></div>'+(t.desc?'<div class="tot"><span>Desconto ('+esc(S.cupom.codigo)+')</span><span>-'+brl(t.desc)+'</span></div>':''))+'<div class="tot g"><span>Total'+(curto?' ('+t.itens+(t.itens===1?' item':' itens')+')':'')+'</span><span>'+brl(t.total)+'</span></div></div>'}
function historico(){const ord=LS.get('orders',[]).slice(0,5);return ord.length?'<details class="hist"><summary>Meus pedidos neste aparelho</summary><p class="hint">O histórico fica só neste aparelho.</p>'+ord.map(o=>'<div class="tot"><span>#'+esc(o.id)+' · '+new Date(o.data).toLocaleDateString('pt-BR')+' · '+brl(o.total)+'</span><button class="lnk" data-act="refazer" data-id="'+esc(o.id)+'">Pedir de novo</button></div>').join('')+'</details>':''}
function mostraErros(er){document.querySelectorAll('#coform .err').forEach(x=>x.textContent='');document.querySelectorAll('#coform [aria-invalid]').forEach(x=>x.removeAttribute('aria-invalid'));document.querySelectorAll('#coform .bad').forEach(x=>x.classList.remove('bad'));
 const ks=Object.keys(er);ks.forEach(k=>{const e=$('#e_'+k);if(e)e.textContent=er[k];const f=$('#c_'+k);if(f){f.setAttribute('aria-invalid','true');f.parentNode.classList.add('bad')}else{const g=document.querySelector('#coform [data-f='+k+']');if(g)g.classList.add('bad')}});
 if(ks.length){const f=$('#c_'+ks[0])||document.querySelector('#coform [name='+ks[0]+']');if(f)f.focus();toast('Confira os campos destacados.','err')}return ks.length}
function guardarCliente(){LS.set('lembrar',S.lembrar);if(S.lembrar){const d={};['nome','sobrenome','modo','cep','cidade','bairro','rua','numero','compl','pag'].forEach(k=>{if(S.co[k])d[k]=S.co[k]});LS.set('cliente',d)}else LS.del('cliente')}
function avancar(){const s=S.step;if(s==='itens'){if(T().bloq.length)return;S.step='entrega'}
 else if(s==='entrega'){if(mostraErros(validaEtapa(S.co,'entrega')))return;S.step='dados'}
 else if(s==='dados'){if(mostraErros(validaEtapa(S.co,'dados')))return;guardarCliente();S.step='resumo'}
 const tt=$('#toast');if(tt.classList.contains('err'))tt.className='';rGaveta();$('#gaveta .gv-corpo').scrollTop=0}
function voltar(){const i=ETAPAS.findIndex(e=>e[0]===S.step);S.step=ETAPAS[Math.max(0,i-1)][0];rGaveta()}
function setQtd(id,d){const it=S.cart.find(i=>i.id===id);if(!it)return;it.qtd+=d;if(it.qtd<1)S.cart=S.cart.filter(i=>i.id!==id);if(it.qtd>99)it.qtd=99;S.num=null;S.enviado=false;LS.set('cart',S.cart);rLoja();rGaveta()}
async function viaCep(cep){const st=$('#cepst');if(!st)return;st.textContent='Buscando endereço…';const ac=new AbortController(),to=setTimeout(()=>ac.abort(),6000);
 try{const r=await fetch('https://viacep.com.br/ws/'+cep+'/json/',{signal:ac.signal});const j=await r.json();if(j.erro){st.textContent='CEP não encontrado. Preencha o endereço manualmente.';return}
  [['cidade',j.localidade],['bairro',j.bairro],['rua',j.logradouro]].forEach(([k,v])=>{if(v&&$('#c_'+k)){S.co[k]=v;$('#c_'+k).value=v}});st.textContent='Endereço preenchido. Confira e corrija se precisar.';const n=$('#c_numero');if(n)n.focus()}
 catch(e){st.textContent='Não foi possível consultar o CEP agora. Preencha o endereço manualmente.'}finally{clearTimeout(to)}}
function enviar(){const t=T(),er=validaPedido(S.co);if(!t.linhas.length||t.bloq.length||Object.keys(er).length){S.step='itens';rGaveta();return toast('Revise a sacola e os dados antes de enviar.','err')}
 if(!S.num)S.num=numeroPedido(LS.get('orders',[]).map(o=>o.id));const msg=mensagem(cat().config,t,S.co,S.cupom,S.num),ord=LS.get('orders',[]).filter(o=>o.id!==S.num);
 ord.unshift({id:S.num,data:new Date().toISOString(),itens:t.linhas.map(l=>({id:l.p.id,nome:l.p.nome,qtd:l.qtd})),total:t.total,modo:S.co.modo,status:'enviado pelo WhatsApp'});LS.set('orders',ord.slice(0,20));
 window.open(waLink(msg),'_blank','noopener');S.enviado=true;rGaveta();toast('Abrimos o WhatsApp com seu pedido. É só tocar em enviar.')}
function refazer(id){const o=LS.get('orders',[]).find(x=>x.id===id);if(!o)return;let n=0;o.itens.forEach(i=>{const p=cat().produtos.find(x=>x.id===i.id);if(p&&p.emEstoque&&p.precoConfirmado){const it=S.cart.find(c=>c.id===i.id);if(it)it.qtd=Math.min(99,it.qtd+i.qtd);else S.cart.push({id:i.id,qtd:i.qtd});n++}});S.num=null;LS.set('cart',S.cart);rLoja();S.step='itens';rGaveta();toast(n?'Itens adicionados à sacola.':'Nenhum item deste pedido está disponível agora.',n?'':'err')}

/* ===== 7. PAINEL DA LOJA (tudo numa página só, separado por partes) ===== */
/* A senha do painel não fica no código: cada aparelho cria a sua, guardada só como código embaralhado (PBKDF2).
   Quem muda o site de verdade é o GitHub (envio automático ou manual), que tem a sua própria senha. */
const b64b=b=>btoa(String.fromCharCode(...new Uint8Array(b)));
async function hashSenha(senha,sal){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(senha),'PBKDF2',false,['deriveBits']);return b64b(await crypto.subtle.deriveBits({name:'PBKDF2',salt:new TextEncoder().encode(sal),iterations:150000,hash:'SHA-256'},k,256))}
async function conferirSenha(senha){const g=LS.get('senha',null);return !!(g&&g.h&&await hashSenha(senha,g.s)===g.h)}
async function criarSenha(senha){const sal=b64b(crypto.getRandomValues(new Uint8Array(16)));return LS.set('senha',{s:sal,h:await hashSenha(senha,sal)})}
const CATEGORIAS=['Perfumaria','Skincare','Corpo & Banho','Cabelos'];
function gate(){const tem=!!LS.get('senha',null);
 openModal(tem?'<h2>Área da loja</h2><form id="gateform"><p class="hint">Digite a senha deste aparelho para entrar. Suas mudanças ficam guardadas aqui até você tocar em <b>Salvar e Atualizar Loja</b>.</p><div class="fld"><label for="gs">Senha</label><input id="gs" type="password" autocomplete="current-password" autofocus><small class="err" id="gerr"></small></div><label class="chk"><input type="checkbox" id="glembrar" checked> Lembrar neste aparelho</label><button class="btn grande" type="submit">Entrar</button><button type="button" class="lnk cont" data-act="esqueci">Esqueci a senha</button></form>'
 :'<h2>Criar a senha da loja</h2><form id="gateform" data-novo="1"><p class="hint">É a primeira vez neste aparelho. Crie uma senha (pelo menos 6 letras ou números). Ela fica guardada só aqui e não aparece no site.</p><div class="fld"><label for="gs">Nova senha</label><input id="gs" type="password" autocomplete="new-password" autofocus></div><div class="fld"><label for="gs2">Repita a senha</label><input id="gs2" type="password" autocomplete="new-password"><small class="err" id="gerr"></small></div><label class="chk"><input type="checkbox" id="glembrar" checked> Lembrar neste aparelho</label><button class="btn grande" type="submit">Criar senha e entrar</button></form>','Área da loja')}
function esqueci(){openModal('<h2>Esqueceu a senha?</h2><p>Sem problema. Você cria uma senha nova para este aparelho. <b>Os produtos e as mudanças guardadas continuam aqui</b>, nada é apagado.</p><div class="acts"><button class="btn" data-act="novasenha">Criar senha nova</button><button class="btn alt" data-act="fmodal">Voltar</button></div>','Esqueci a senha')}
async function enviarGate(){const f=$('#gateform'),a=$('#gs').value,er=$('#gerr');er.textContent='';
 if(f.dataset.novo){if(a.length<6){er.textContent='Use pelo menos 6 letras ou números.';return $('#gs').focus()}if(a!==$('#gs2').value){er.textContent='As duas senhas estão diferentes. Digite de novo.';return $('#gs2').focus()}
  if(!(await criarSenha(a))){er.textContent='Não consegui guardar a senha neste aparelho.';return}toast('Senha criada! Guarde-a bem.','ok');return entrar($('#glembrar').checked)}
 if(await conferirSenha(a))entrar($('#glembrar').checked);else{er.textContent='Senha incorreta. Tente de novo.';$('#gs').focus()}}
function entrar(lembrar){S.adm=true;try{sessionStorage.setItem('ms1:adm','1')}catch(e){}if(lembrar)LS.set('adm',1);closeModal();atualizar();$('#adm').scrollTop=0}
function sair(){if(S.dirty&&!confirm('Você começou a cadastrar um produto e não salvou. Sair mesmo assim?'))return;S.dirty=false;S.adm=false;S.prev=false;S.altOpen=false;try{sessionStorage.removeItem('ms1:adm')}catch(e){}LS.del('adm');trocaEndereco(location.pathname);atualizar()}
function barra(){const b=$('#prevbar');let h='';if(RESERVA&&!S.adm)h='Não conseguimos carregar a lista mais nova agora. Preços e estoque são confirmados no WhatsApp.';if(S.prev)h='Você está vendo a loja como a cliente vai ver (com suas mudanças). <button class="mini" data-act="admback">Voltar ao painel</button>';else if(S.adm&&naoPublicado()&&$('#adm').hidden)h='● Há mudanças que ainda não estão no site. <button class="mini" data-act="admback">Abrir painel</button>';b.innerHTML=h;b.hidden=!h}
function atualizar(){rVitrine();adm();barra()}
const enviadoRecente=()=>{const e=LS.get('enviado',null);const atual=JSON.stringify(S.draft||S.pub);return !!(e&&Date.now()-e.em<15*60e3&&e.h===atual)};
function contaMudancas(){return alteracoes().length}
/* Ícones do painel (desenho de linha, combinam com as fontes) */
const AI=(()=>{const s=d=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>';return{
 prod:s('<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8M12 13v8"/>'),
 novo:s('<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>'),
 promo:s('<path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>'),
 loja:s('<path d="M4 10v10h16V10M3 10l2-6h14l2 6M3 10h18M9 20v-6h6v6"/>'),
 ajustes:s('<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>'),
 olho:s('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
 sair:s('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>'),
 lista:s('<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>'),
 nuvem:s('<path d="M16 16l-4-4-4 4M12 12v9"/><path d="M20.4 18.4A5 5 0 0 0 18 9h-1.3A8 8 0 1 0 3 16.3"/>'),
 desfazer:s('<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-15-6.7L3 13"/>'),
 editar:s('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>'),
 lixo:s('<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>'),
 check:s('<path d="M20 6L9 17l-5-5"/>'),
 busca:s('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>'),
 foto:s('<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>'),
 x:s('<path d="M18 6L6 18M6 6l12 12"/>'),
 chave:s('<circle cx="7.5" cy="15.5" r="4.5"/><path d="M10.7 12.3L21 2M16 7l3 3M18 5l2 2"/>'),
 cofre:s('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>'),
 cupom:s('<path d="M3 9a3 3 0 0 0 0 6v3a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-3a3 3 0 0 1 0-6V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2z"/><path d="M13 5v2M13 11v2M13 17v2"/>'),
 down:s('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>'),
 up:s('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>'),
 alerta:s('<path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01"/>'),
 cadeado:s('<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>'),
 seta:s('<path d="M5 12h14M13 6l6 6-6 6"/>')}})();

/* "Carrinho de alterações": tudo o que mudou e ainda não foi para o site, em palavras simples */
function alteracoes(){if(!S.draft||!S.pub)return[];const A=[],pub=S.pub,d=S.draft,pm=new Map(pub.produtos.map(p=>[p.id,p])),dm=new Map(d.produtos.map(p=>[p.id,p])),pr=p=>p.precoConfirmado?brl(p.precoCentavos):'sem preço';
 d.produtos.forEach(p=>{const o=pm.get(p.id);if(!o){A.push({k:'p:'+p.id,t:'novo',tit:p.nome,lin:['Produto novo · '+pr(p)+(p.emEstoque?'':' · esgotado')],foto:p.foto});return}
  if(JSON.stringify(o)===JSON.stringify(p))return;const L=[],pa=emPromo(o),pb=emPromo(p);
  if(!pa&&pb)L.push('Entrou em promoção: de '+brl(p.precoAntigoCentavos)+' por '+brl(p.precoCentavos)+' (-'+desconto(p)+'%)');
  else if(pa&&!pb)L.push('Saiu da promoção: agora '+pr(p));
  else if(pa&&pb&&(o.precoCentavos!==p.precoCentavos||o.precoAntigoCentavos!==p.precoAntigoCentavos))L.push('Promoção mudou: de '+brl(p.precoAntigoCentavos)+' por '+brl(p.precoCentavos));
  else if(o.precoCentavos!==p.precoCentavos||o.precoConfirmado!==p.precoConfirmado)L.push('Preço: '+pr(o)+' → '+pr(p));
  else if(o.precoAntigoCentavos!==p.precoAntigoCentavos)L.push('Preço antigo mudou');
  if(o.emEstoque!==p.emEstoque)L.push(p.emEstoque?'Voltou a ficar disponível':'Marcado como esgotado');
  if(o.foto!==p.foto)L.push('Foto nova');
  if(o.nome!==p.nome)L.push('Nome mudou (antes: '+o.nome+')');
  if(['marca','categoria','descricao','tags','novo','maisVendido','destaque','precoFonte','precoFonteNome','precoData'].some(k=>JSON.stringify(o[k])!==JSON.stringify(p[k])))L.push('Outros detalhes editados');
  if(!L.length)L.push('Detalhes editados');A.push({k:'p:'+p.id,t:!pa&&pb?'promo':'edit',tit:p.nome,lin:L,foto:p.foto})});
 pub.produtos.forEach(o=>{if(!dm.has(o.id))A.push({k:'p:'+o.id,t:'del',tit:o.nome,lin:['Produto apagado'],foto:o.foto})});
 if(JSON.stringify(pub.config)!==JSON.stringify(d.config))A.push({k:'config',t:'loja',tit:'Dados da loja',lin:['Nome, WhatsApp, endereço ou frases do site']});
 if(JSON.stringify(pub.cupons)!==JSON.stringify(d.cupons))A.push({k:'cupons',t:'cupom',tit:'Cupons de desconto',lin:['Cupons alterados']});
 return A}
function desfazer(k){if(!S.draft)return;const d=S.draft,pub=S.pub;
 if(k==='config')d.config=clone(pub.config);else if(k==='cupons')d.cupons=clone(pub.cupons);
 else{const id=k.slice(2),o=pub.produtos.find(p=>p.id===id),i=d.produtos.findIndex(p=>p.id===id);
  if(!o){if(i>=0)d.produtos.splice(i,1)}else if(i>=0)d.produtos[i]=clone(o);else d.produtos.splice(Math.min(pub.produtos.indexOf(o),d.produtos.length),0,clone(o))}
 if(!alteracoes().length){S.draft=null;LS.del('draft');LS.del('base')}else salvarDraft();toast('Alteração desfeita.','ok');atualizar()}
/* Depois que tudo foi para o site, a lista começa do zero */
function concluirEnvio(){LS.del('base');const novo=clone(S.draft||S.pub);LS.set('enviado',{em:Date.now(),h:JSON.stringify(novo),cat:novo});S.pub=novo;S.draft=null;LS.del('draft');S.altOk=true;S.altOpen=true;atualizar()}
function abrirAlt(){S.altOk=false;S.altOpen=true;const el=$('#altp');if(!el)return;el.innerHTML=altHTML();el.hidden=false;void el.offsetWidth;el.classList.add('on');setTimeout(()=>{const b=el.querySelector('.ap-gv-cab .ap-ib');if(b)b.focus()},60)}
function fecharAlt(ja){S.altOpen=false;S.altOk=false;const el=$('#altp');if(!el)return;el.classList.remove('on');if(ja)el.hidden=true;else setTimeout(()=>{if(!S.altOpen)el.hidden=true},280)}
function altHTML(){const A=alteracoes(),tk=LS.get('ghtoken',''),n=A.length;let corpo;
 if(S.altOk&&!n)corpo='<div class="alt-ok"><span class="alt-selo">'+AI.check+'</span><h3>Loja atualizada!</h3><p>Em 1 a 2 minutos as clientes já veem tudo no site. A sua lista de alterações começou do zero.</p><button class="btn" data-act="fechalt">Continuar</button></div>';
 else if(!n)corpo='<div class="alt-vazio"><span class="alt-selo">'+AI.lista+'</span><h3>Nenhuma alteração</h3><p>Quando você mudar um preço, colocar uma promoção ou adicionar um produto, a mudança aparece aqui até você salvar.</p></div>';
 else corpo='<ul class="alt-l">'+A.map((x,i)=>'<li class="alt-i t-'+x.t+'" style="--i:'+i+'">'+(x.foto!=null?'<img src="'+esc(safeFoto(x.foto))+'" alt="" onerror="this.onerror=null;this.src=\''+SEMFOTO+'\'">':'<span class="alt-ic">'+(x.t==='cupom'?AI.cupom:AI.loja)+'</span>')+'<div class="alt-tx"><span class="alt-tipo">'+({novo:'Novo',promo:'Promoção',edit:'Alterado',del:'Apagado',loja:'Loja',cupom:'Cupons'})[x.t]+'</span><b>'+esc(x.tit)+'</b>'+x.lin.map(l=>'<small>'+esc(l)+'</small>').join('')+'</div><button class="alt-des" data-act="desfazer" data-v="'+esc(x.k)+'" aria-label="Desfazer: '+esc(x.tit)+'">'+AI.desfazer+'<span>Desfazer</span></button></li>').join('')+'</ul>';
 const pe=n?(tk?'<button class="btn grande ap-salvar" data-act="pubauto" id="pubauto">'+AI.nuvem+' Salvar e atualizar a loja</button><p class="hint" id="pubmsg" aria-live="polite">Tudo desta lista vai para o site de uma vez.</p><details class="mais"><summary>Não funcionou? Fazer do jeito manual</summary>'+passosManuais()+'<button class="btn alt" data-act="pubmanualok">'+AI.check+' Já enviei, limpar a lista</button></details>'
   :'<p class="alt-tit">Mandar para o site em 2 passos</p><div class="alt-2"><button class="btn" data-act="exp">'+AI.down+' 1. Baixar arquivo</button><a class="btn" href="'+REPO+'/upload/'+RAMO+'" target="_blank" rel="noopener">'+AI.up+' 2. Enviar no GitHub</a></div><p class="hint">No GitHub, escolha o arquivo “catalogo.json” baixado e toque em “Commit changes”.</p><button class="btn grande ap-salvar" data-act="pubmanualok">'+AI.check+' Já enviei, limpar a lista</button>'):'';
 return '<div class="fundo" data-act="fechalt"></div><aside class="ap-gv-in" role="dialog" aria-modal="true" aria-label="Suas alterações"><div class="ap-gv-cab"><div><h2>Suas alterações</h2><p>'+(n?n+(n===1?' mudança guardada neste aparelho':' mudanças guardadas neste aparelho'):'Nada esperando para ir ao site')+'</p></div><button class="ap-ib" data-act="fechalt" aria-label="Fechar">'+AI.x+'</button></div>'
 +(RESERVA?'<p class="ap-alerta">'+AI.alerta+'<span>Não consegui ler a lista que está no site agora. Feche e abra de novo daqui a pouco antes de salvar.</span></p>':'')
 +'<div class="ap-gv-corpo">'+corpo+'</div>'+(pe?'<div class="ap-gv-pe">'+pe+'</div>':'')+'</aside>'}

const ABAS=[['prod','Produtos','prod'],['novo','Novo produto','novo'],['promo','Promoções','promo'],['loja','Loja e cupons','loja'],['ajustes','Ajustes','ajustes']];
const cab=(t,sub)=>'<div class="ap-h"><h1>'+t+'</h1>'+(sub?'<p>'+sub+'</p>':'')+'</div>';
const cartao=(ico,t,sub,corpo,cls)=>'<section class="ap-card'+(cls?' '+cls:'')+'"><div class="ap-card-h"><span class="ap-card-ic">'+AI[ico]+'</span><div><h2>'+t+'</h2>'+(sub?'<p>'+sub+'</p>':'')+'</div></div>'+corpo+'</section>';
function pagina(ab,c){
 if(ab==='novo')return cab('Novo produto','Preencha o que tem número e toque em Salvar produto. A foto é opcional.')+'<section class="ap-card">'+formNovo(c)+'</section>';
 if(ab==='promo')return cab('Promoções','Escolha o produto e o desconto. A loja mostra o preço antigo riscado e o selo de desconto.')+'<label class="abusca">'+AI.busca+'<input id="apr" type="search" value="'+esc(S.pq)+'" placeholder="Procurar produto" aria-label="Procurar produto" autocomplete="off"></label><div id="aprom"></div>';
 if(ab==='loja')return cab('Loja e cupons','Informações que aparecem no site e na hora do pedido.')+cartao('loja','Dados da loja','Rodapé, menu e mensagem do pedido.',formLoja(c))+cartao('cupom','Cupons de desconto','A cliente digita o código na sacola. Deixe ligados só os que valem agora.',formCupons(c));
 if(ab==='ajustes')return cab('Ajustes','Opções usadas de vez em quando.')+cartao('chave','Envio automático','Com ele ligado, salvar manda tudo para o site com um toque.',blocoChave())+cartao('cadeado','Senha deste aparelho','A senha fica guardada só aqui e não aparece no site.','<button class="btn alt" data-act="esqueci">Trocar a senha</button>')+cartao('cofre','Cópia de segurança','Use se algo der errado. Na dúvida, peça ajuda antes.',blocoCopia());
 return cab('Produtos','Mude preço e estoque direto aqui. Cada mudança vai para a sua lista de alterações.')+'<label class="abusca">'+AI.busca+'<input id="ap" type="search" value="'+esc(S.aq)+'" placeholder="Procurar pelo nome" aria-label="Procurar produto" autocomplete="off"></label>'+filtroMarcasAdm()+'<div id="alista"></div>'}
function adm(){const root=$('#adm');root.hidden=!S.adm||S.prev;$('#hub').hidden=$('#hub').hidden||!root.hidden;if(root.hidden){S.altOpen=false;return}
 const c=S.draft||S.pub,n=alteracoes().length,ab=ABAS.some(a=>a[0]===S.aba)?S.aba:'prod',st=root.scrollTop,nova=root.dataset.aba!==ab,cresceu=n>S.nAlt;root.dataset.aba=ab;S.nAlt=n;const env=enviadoRecente();
 root.innerHTML='<div class="ap"><header class="ap-top"><div class="ap-marca"><span class="logo-a">Margarete</span><span class="ap-tag">Painel da loja</span></div><div class="ap-acoes"><button class="ap-ib" data-act="prevon">'+AI.olho+'<span>Ver loja</span></button><button class="ap-ib" data-act="sair">'+AI.sair+'<span>Sair</span></button></div></header>'
 +'<nav class="ap-abas" role="tablist" aria-label="Partes do painel">'+ABAS.map(a=>'<button role="tab" aria-selected="'+(a[0]===ab)+'" class="'+(a[0]===ab?'on':'')+'" data-act="aba" data-v="'+a[0]+'">'+AI[a[2]]+'<span>'+a[1]+'</span></button>').join('')+'</nav>'
 +'<main class="ap-main" tabindex="-1">'+(RESERVA?'<p class="ap-alerta">'+AI.alerta+'<span><b>Não consegui ler a lista que está no site agora</b> (internet fraca ou site fora do ar). Feche e abra de novo daqui a pouco antes de mudar preços.</span></p>':'')
 +'<div class="ap-pag'+(nova?' entra':'')+'">'+pagina(ab,c)+'</div></main>'
 +'<button class="ap-cesta'+(n?' tem':'')+(cresceu?' pulo':'')+'" data-act="alt"><span class="ap-cesta-ic">'+AI.lista+(n?'<i>'+n+'</i>':'')+'</span><span class="ap-cesta-tx"><b>'+(n?n+(n===1?' alteração':' alterações'):env?'Site atualizando':'Nenhuma alteração')+'</b><small>'+(n?'Revisar e salvar':env?'Em 1 a 2 minutos':'Tudo igual ao site')+'</small></span>'+(n?'<span class="ap-cesta-ir">'+AI.seta+'</span>':'')+'</button></div>'
 +'<button class="ap-topo'+(st>500&&!nova?' on':'')+'" data-act="topo" aria-label="Voltar ao topo"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg></button>'
 +'<div id="altp" class="ap-gv'+(S.altOpen?' on':'')+'"'+(S.altOpen?'':' hidden')+'>'+(S.altOpen?altHTML():'')+'</div>';
 rListaAdm();rPromoAdm();root.scrollTop=nova?0:st}
function irAba(v){S.aba=v;try{sessionStorage.setItem('ms1:aba',v)}catch(e){}adm();const m=$('#adm .ap-main');if(m)m.focus({preventScroll:true})}
function irSecao(id){irAba(({'sec-prod':'prod','sec-novo':'novo','sec-loja':'loja','sec-cup':'loja','sec-mais':'ajustes'})[id]||'prod')}
function filtroMarcasAdm(){const ms=[{k:'',nome:'Todas'}].concat(MARCAS.map(k=>({k,nome:TEMAS[k].nome})));return '<div class="chips amarcas" role="group" aria-label="Filtrar por marca">'+ms.map(o=>'<button class="chip'+(S.am===o.k?' on':'')+'" data-act="amarca" data-v="'+o.k+'" style="--mc:'+tema(o.k).p+'">'+esc(o.nome)+'</button>').join('')+'</div>'}
function listaAdm(){const c=S.draft||S.pub,q=norm(S.aq);return c.produtos.filter(p=>(!q||norm(p.nome+' '+p.marca+' '+nomeMarca(p.marca)).includes(q))&&(!S.am||marcaKey(p.marca)===S.am))}
const alteradosIds=()=>new Set(alteracoes().filter(x=>x.k.indexOf('p:')===0).map(x=>x.k.slice(2)));
function rListaAdm(){const el=$('#alista');if(!el)return;const l=listaAdm(),alt=alteradosIds();
 el.innerHTML=l.length?l.map((p,i)=>{const mc=tema(marcaKey(p.marca)).p;
  return '<article class="pc'+(alt.has(p.id)?' mudou':'')+'" id="ap-'+p.id+'" style="--i:'+Math.min(i,12)+'"><div class="pc-top"><img src="'+esc(safeFoto(p.foto))+'" alt="" width="72" height="72" loading="lazy" onerror="this.onerror=null;this.src=\''+SEMFOTO+'\'"><div class="pc-tx"><small style="--mc:'+mc+'" class="amarca">'+esc(nomeMarca(p.marca))+'</small><b>'+esc(p.nome)+'</b><div class="pc-tags">'+(emPromo(p)?'<span class="tg tg-promo">-'+desconto(p)+'% · antes '+brl(p.precoAntigoCentavos)+'</span>':'')+(!p.precoConfirmado?'<span class="tg tg-w">Sem preço: a cliente vê “Consulte”</span>':'')+(alt.has(p.id)?'<span class="tg tg-alt">Alterado</span>':'')+'</div></div></div>'
  +'<div class="pc-ctl"><form class="pform-i" data-id="'+p.id+'" novalidate><label for="pi-'+p.id+'">Preço</label><span class="rs-i">R$</span><input id="pi-'+p.id+'" inputmode="decimal" autocomplete="off" value="'+(p.precoConfirmado?fromCents(p.precoCentavos):'')+'" placeholder="0,00"><button class="btn s">Salvar</button></form>'
  +'<label class="sw"><input type="checkbox" data-est="'+p.id+'"'+(p.emEstoque?' checked':'')+'><span class="sw-t" aria-hidden="true"></span><span class="sw-l"><b>'+(p.emEstoque?'Disponível':'Esgotado')+'</b><small>'+(p.emEstoque?'Toque se acabou':'Toque se chegou')+'</small></span></label></div>'
  +'<div class="pc-acts"><button class="ap-b" data-act="promo" data-id="'+p.id+'">'+AI.promo+(emPromo(p)?'Mudar promoção':'Promoção')+'</button>'+(emPromo(p)?'<button class="ap-b" data-act="tirapromo" data-id="'+p.id+'">'+AI.x+'Tirar promoção</button>':'')+'<button class="ap-b" data-act="editar" data-id="'+p.id+'">'+AI.editar+'Editar</button><button class="ap-b danger" data-act="del" data-id="'+p.id+'">'+AI.lixo+'Apagar</button></div></article>'}).join(''):'<p class="ap-vazio">Nenhum produto encontrado com esse nome.</p>'}
function rPromoAdm(){const el=$('#aprom');if(!el)return;const c=S.draft||S.pub,q=norm(S.pq),l=c.produtos.filter(p=>!q||norm(p.nome+' '+nomeMarca(p.marca)).includes(q)),em=l.filter(emPromo),fora=l.filter(p=>!emPromo(p));
 const linha=(p,i)=>'<div class="pr'+(emPromo(p)?' ativa':'')+'" style="--i:'+Math.min(i,12)+'"><img src="'+esc(safeFoto(p.foto))+'" alt="" width="52" height="52" loading="lazy" onerror="this.onerror=null;this.src=\''+SEMFOTO+'\'"><div class="pr-tx"><b>'+esc(p.nome)+'</b><small>'+(emPromo(p)?'<s>'+brl(p.precoAntigoCentavos)+'</s> '+brl(p.precoCentavos)+' <em>-'+desconto(p)+'%</em>':p.precoConfirmado?brl(p.precoCentavos):'Sem preço')+'</small></div><div class="pr-bt"><button class="ap-b'+(emPromo(p)?'':' forte')+'" data-act="promo" data-id="'+p.id+'">'+(emPromo(p)?AI.editar+'Mudar':AI.promo+'Colocar')+'</button>'+(emPromo(p)?'<button class="ap-b" data-act="tirapromo" data-id="'+p.id+'" aria-label="Tirar promoção">'+AI.x+'</button>':'')+'</div></div>';
 el.innerHTML=(em.length?'<h3 class="ap-sub">Em promoção agora <span>'+em.length+'</span></h3><div class="ap-lista">'+em.map(linha).join('')+'</div>':'<p class="ap-vazio">Nenhum produto em promoção agora.</p>')+(fora.length?'<h3 class="ap-sub">Outros produtos</h3><div class="ap-lista">'+fora.map(linha).join('')+'</div>':'')}
function salvarPrecoInline(f){const i=f.querySelector('input'),v=toCents(i.value);if(isNaN(v)){toast('Digite o preço assim: 89,90','err');i.focus();return}
 mudarProduto(f.dataset.id,p=>{p.precoCentavos=v;p.precoConfirmado=true;if(p.precoAntigoCentavos!=null&&p.precoAntigoCentavos<=v)delete p.precoAntigoCentavos},'Prontinho! Preço salvo!')}
function dlgPromo(id){const p=(S.draft||S.pub).produtos.find(x=>x.id===id);if(!p)return;const normal=emPromo(p)?p.precoAntigoCentavos:(p.precoConfirmado?p.precoCentavos:0);
 openModal('<h2>Promoção</h2><p class="hint"><b>'+esc(p.nome)+'</b></p><form id="promoform" data-id="'+p.id+'" novalidate><div class="fld"><label for="pn">Preço normal (R$)</label><input id="pn" inputmode="decimal" placeholder="Ex.: 99,90" value="'+(normal?fromCents(normal):'')+'"><small class="err" id="pnerr"></small></div>'
 +'<p class="pergunta">Quanto de desconto?</p><div class="pcts">'+[10,15,20,30].map(x=>'<button type="button" class="btn alt" data-act="pct" data-v="'+x+'">'+x+'%</button>').join('')+'</div>'
 +'<div class="fld"><label for="pp">Preço na promoção (R$)</label><input id="pp" class="gigante" inputmode="decimal" placeholder="Ex.: 79,90" value="'+(emPromo(p)?fromCents(p.precoCentavos):'')+'" autofocus><small class="err" id="pperr"></small></div><button class="btn grande fogo" type="submit">Salvar promoção</button><button class="btn alt grande" type="button" data-act="close">Cancelar</button></form>','Promoção')}
function mudarProduto(id,fn,msg){ensureDraft();const l=S.draft.produtos,i=l.findIndex(x=>x.id===id);if(i<0)return false;const antes=clone(l[i]);fn(l[i]);if(!salvarDraft()){l[i]=antes;return false}if(msg)toast(msg,'ok');atualizar();const r=$('#ap-'+id);if(r){r.classList.add('brilho')}return true}
function salvarPromo(f){const n=toCents($('#pn').value),v=toCents($('#pp').value);let ok=true;$('#pnerr').textContent='';$('#pperr').textContent='';
 if(isNaN(n)){$('#pnerr').textContent='Digite o preço normal assim: 99,90';ok=false}if(isNaN(v)){$('#pperr').textContent='Digite o preço da promoção assim: 79,90';ok=false}else if(!isNaN(n)&&v>=n){$('#pperr').textContent='O preço da promoção precisa ser menor que o normal.';ok=false}
 if(!ok)return;closeModal();mudarProduto(f.dataset.id,p=>{p.precoAntigoCentavos=n;p.precoCentavos=v;p.precoConfirmado=true},'Prontinho! Produto em promoção!')}
/* Adicionar produto: formulário simples na mesma página */
function formNovo(c){const nv=S.nv||(S.nv={marca:'',foto:'',cat:''}),cs=[...new Set(CATEGORIAS.concat(c.produtos.map(p=>p.categoria)))].filter(x=>norm(x)!=='lingerie');
 return '<form id="novoform" novalidate>'
 +'<div class="fld"><label for="nv_nome">1. Nome do produto</label><input id="nv_nome" class="gigante" placeholder="Nome do perfume ou creme. Ex.: Lily 75ml" autocomplete="off"><small class="err" id="nverr_nome"></small></div>'
 +'<div class="fld"><span class="lbl">2. Marca</span><div class="marcabt">'+MARCAS.map(k=>'<button type="button" class="mb'+(nv.marca===TEMAS[k].nome?' on':'')+'" data-act="nvmarca" data-v="'+TEMAS[k].nome+'" style="--mc:'+TEMAS[k].p+'" aria-pressed="'+(nv.marca===TEMAS[k].nome)+'">'+TEMAS[k].nome+'</button>').join('')+'</div><input id="nv_outra" placeholder="Outra marca? Escreva aqui" value="'+(nv.marca&&!marcaKey(nv.marca)?esc(nv.marca):'')+'" autocomplete="off"><small class="err" id="nverr_marca"></small></div>'
 +'<div class="fld"><span class="lbl">3. Tipo de produto</span><div class="marcabt cats">'+cs.map(x=>'<button type="button" class="mb cat'+(nv.cat===x?' on':'')+'" data-act="nvcat" data-v="'+esc(x)+'" aria-pressed="'+(nv.cat===x)+'">'+esc(x)+'</button>').join('')+'</div><small class="err" id="nverr_cat"></small></div>'
 +'<div class="fld"><label for="nv_preco">4. Preço que você vende</label><div class="rs"><span>R$</span><input id="nv_preco" class="gigante" inputmode="decimal" placeholder="Ex.: 89,90" autocomplete="off"></div><small class="err" id="nverr_preco"></small></div>'
 +'<div class="fld fotofld"><span class="lbl">5. Foto (opcional)</span><img id="nvprev" class="prev" src="'+esc(nv.foto||SEMFOTO)+'" alt="Foto do produto"><label class="btn alt" for="nv_file">'+AI.foto+' Tirar ou escolher foto</label><input type="file" id="nv_file" accept="image/*" class="escondido"></div>'
 +'<label class="chk grande"><input type="checkbox" id="nv_est" checked> Tenho para vender agora</label>'
 +'<details class="mais"><summary>Mais detalhes (opcional)</summary><div class="fld"><label for="nv_desc">Descrição curta</label><textarea id="nv_desc" rows="3" placeholder="Ex.: Perfume floral, delicado e marcante."></textarea></div><div class="fld"><label for="nv_antigo">Preço antigo (para mostrar desconto)</label><input id="nv_antigo" inputmode="decimal" placeholder="Ex.: 99,90"></div>'
 +'<label class="chk"><input type="checkbox" id="nv_novo" checked> Selo “Novidade”</label><label class="chk"><input type="checkbox" id="nv_mv"> Selo “Mais vendido”</label><label class="chk"><input type="checkbox" id="nv_dest"> Destaque no início</label><div class="fld"><label for="nv_tags">Palavras para a busca (separe com vírgula)</label><input id="nv_tags" placeholder="Ex.: floral, presente"></div></details>'
 +'<button class="btn grande destaque" type="submit">Salvar produto</button><div id="nvok" aria-live="polite"></div></form>'}
function salvarNovo(){const g=i=>$('#nv_'+i),v=i=>g(i).value.trim(),nv=S.nv,er={};const outra=v('outra');if(outra)nv.marca=outra;
 const nome=nomeBonito(v('nome')),preco=toCents(v('preco')),ant=v('antigo')?toCents(v('antigo')):NaN;
 if(nome.length<2)er.nome='Escreva o nome do produto.';if(!nv.marca)er.marca='Toque em uma marca ou escreva o nome dela.';if(!nv.cat)er.cat='Toque no tipo de produto.';if(isNaN(preco))er.preco='Digite o preço assim: 89,90';
 document.querySelectorAll('#novoform .err').forEach(x=>x.textContent='');const ks=Object.keys(er);if(ks.length){ks.forEach(k=>$('#nverr_'+k).textContent=er[k]);toast('Falta preencher: '+er[ks[0]],'err');const f=$('#nv_'+ks[0]);if(f)f.focus();else $('#nverr_'+ks[0]).scrollIntoView({block:'center',behavior:'smooth'});return}
 if(v('antigo')&&!(ant>preco)){$('#nverr_preco').textContent='O preço antigo (em Mais detalhes) precisa ser maior que o preço de venda.';return toast('Confira o preço antigo.','err')}
 ensureDraft();const c=S.draft,p={id:idUnico(slug(nome),c.produtos),nome,marca:nv.marca,categoria:nv.cat,tags:[norm(nv.cat),norm(nv.marca)].concat(v('tags').split(',').map(s=>s.trim()).filter(Boolean)),precoCentavos:preco,precoConfirmado:true,descricao:v('desc'),foto:nv.foto||SEMFOTO,emEstoque:g('est').checked,destaque:g('dest').checked,novo:g('novo').checked,maisVendido:g('mv').checked};
 if(!isNaN(ant)&&ant>preco)p.precoAntigoCentavos=ant;c.produtos.unshift(p);if(!salvarDraft()){c.produtos.shift();return}
 S.nv=null;S.dirty=false;S.aq='';S.am='';toast('Prontinho! Produto salvo!','ok');atualizar();
 const ok=$('#nvok');if(ok)ok.innerHTML='<div class="ap-sucesso"><span class="alt-selo">'+AI.check+'</span><div><b>“'+esc(p.nome)+'” foi adicionado.</b><p>Ele entrou na sua lista de alterações. O formulário já está limpo para o próximo.</p><button type="button" class="ap-b forte" data-act="alt">'+AI.lista+'Ver alterações</button></div></div>';if(ok)ok.scrollIntoView({block:'center',behavior:'smooth'})}
/* Edição completa (abre numa janela por cima) */
function dlgEditar(id){const c=S.draft||S.pub,p=c.produtos.find(x=>x.id===id);if(!p)return;S.edit=id;const dt=/^data:/.test(p.foto),F=(i,l,v,x)=>'<div class="fld"><label for="f_'+i+'">'+l+'</label><input id="f_'+i+'" value="'+esc(v)+'" '+(x||'')+'><small class="err" id="fe_'+i+'"></small></div>',K=(i,l,v)=>'<label class="chk"><input type="checkbox" id="f_'+i+'"'+(v?' checked':'')+'> '+l+'</label>';
 S.fotoData=dt?p.foto:null;const ms=[...new Set(MARCAS.map(k=>TEMAS[k].nome).concat(c.produtos.map(x=>nomeMarca(x.marca))))],cs=[...new Set(CATEGORIAS.concat(c.produtos.map(x=>x.categoria)))];
 openModal('<h2>Editar produto</h2><form id="pform" novalidate>'
 +F('nome','Nome do produto',p.nome)+F('marca','Marca',nomeMarca(p.marca),'list="dm"')+'<datalist id="dm">'+ms.map(x=>'<option value="'+esc(x)+'">').join('')+'</datalist>'+F('categoria','Tipo de produto',p.categoria,'list="dc"')+'<datalist id="dc">'+cs.map(x=>'<option value="'+esc(x)+'">').join('')+'</datalist>'
 +F('preco','Preço que você vende (R$)',p.precoCentavos?fromCents(p.precoCentavos):'','inputmode="decimal" placeholder="Ex.: 89,90"')+K('conf','Este preço está certo (a cliente já pode comprar)',p.precoConfirmado)
 +'<div class="fld fotofld"><span class="lbl">Foto</span><img id="fprev" class="prev" src="'+esc(safeFoto(p.foto))+'" alt="Foto do produto"><label class="btn alt" for="f_file">'+AI.foto+' Trocar foto</label><input type="file" id="f_file" accept="image/*" class="escondido"></div>'
 +K('est','Disponível para vender',p.emEstoque)
 +'<details class="mais"><summary>Mais detalhes (opcional)</summary><div class="fld"><label for="f_desc">Descrição curta</label><textarea id="f_desc" rows="3">'+esc(p.descricao)+'</textarea></div>'+F('antigo','Preço antigo (para mostrar desconto)',p.precoAntigoCentavos?fromCents(p.precoAntigoCentavos):'','inputmode="decimal"')
 +K('novo','Selo “Novidade”',p.novo)+K('mv','Selo “Mais vendido”',p.maisVendido)+K('dest','Destaque no início',p.destaque)+F('tags','Palavras para a busca (separe com vírgula)',(p.tags||[]).join(', '))
 +F('foto','Endereço da foto (só se alguém te passou um link)',dt?'':p.foto)+F('fnome','De onde veio o preço (opcional)',p.precoFonteNome||'')+F('furl','Link de onde veio o preço (opcional)',p.precoFonte||'','inputmode="url" placeholder="https://"')+F('fdata','Data em que o preço foi conferido (opcional)',p.precoData||'','type="date"')+'</details>'
 +'<button class="btn grande destaque" type="submit">Salvar produto</button><button class="btn alt grande" type="button" data-act="close">Cancelar</button></form>','Editar produto')}
function salvarProd(){const g=i=>$('#f_'+i),v=i=>g(i).value.trim(),er={};const nome=nomeBonito(v('nome')),marca=v('marca'),categoria=v('categoria');
 if(nome.length<2)er.nome='Escreva o nome do produto.';if(!marca)er.marca='Escreva a marca.';if(!categoria)er.categoria='Escreva o tipo de produto.';
 const preco=toCents(v('preco'));if(isNaN(preco))er.preco='Digite o preço assim: 89,90';const ant=v('antigo')?toCents(v('antigo')):null;if(v('antigo')&&(isNaN(ant)||ant<=preco))er.antigo='O preço antigo precisa ser maior que o preço de venda.';
 const foto=S.fotoData||v('foto')||SEMFOTO;if(safeFoto(foto)!==foto)er.foto='Esse endereço de foto não funciona. Use o botão Trocar foto.';
 document.querySelectorAll('#pform .err').forEach(x=>x.textContent='');document.querySelectorAll('#pform input').forEach(x=>x.removeAttribute('aria-invalid'));
 const ks=Object.keys(er);if(ks.length){const det=$('#pform details');if(ks.some(k=>['antigo','foto'].includes(k))&&det)det.open=true;ks.forEach(k=>{$('#fe_'+k).textContent=er[k];g(k).setAttribute('aria-invalid','true')});g(ks[0]).focus();return toast('Confira os campos destacados.','err')}
 ensureDraft();const l=S.draft.produtos,o=l.find(p=>p.id===S.edit);if(!o)return;const antes=l.slice();
 const np={id:o.id,nome,marca,categoria,tags:v('tags').split(',').map(s=>s.trim()).filter(Boolean),precoCentavos:preco};if(ant)np.precoAntigoCentavos=ant;
 if(v('fnome'))np.precoFonteNome=v('fnome');if(/^https:\/\//.test(v('furl')))np.precoFonte=v('furl');if(/^\d{4}-\d{2}-\d{2}$/.test(v('fdata')))np.precoData=v('fdata');
 Object.assign(np,{precoConfirmado:g('conf').checked,descricao:v('desc'),foto,emEstoque:g('est').checked,destaque:g('dest').checked,novo:g('novo').checked,maisVendido:g('mv').checked});
 l[l.indexOf(o)]=np;if(!salvarDraft()){S.draft.produtos=antes;return}S.edit=null;S.dirty=false;closeModal();toast('Prontinho! Produto salvo!','ok');atualizar()}
function comprimir(file){return new Promise((res,rej)=>{if(!/^image\//.test(file.type||'image/'))return rej(new Error('Escolha uma foto (JPG ou PNG).'));const img=new Image(),u=URL.createObjectURL(file);
 img.onload=()=>{URL.revokeObjectURL(u);for(const [w,q] of [[800,.8],[700,.7],[560,.6]]){const r=Math.min(1,w/Math.max(img.width,img.height)),cv=document.createElement('canvas');cv.width=Math.round(img.width*r);cv.height=Math.round(img.height*r);const x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,cv.width,cv.height);x.drawImage(img,0,0,cv.width,cv.height);const d=cv.toDataURL('image/jpeg',q);if(d.length<150000||w===560)return res(d)}};
 img.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('Não foi possível abrir esta foto. Tente outra.'))};img.src=u})}
function formCupons(c){return '<form id="cupform" novalidate>'+((c.cupons||[]).map((k,i)=>'<fieldset class="cup"><legend>Cupom '+(i+1)+'</legend><div class="g2"><div class="fld"><label>Código (letras e números)</label><input data-k="codigo" value="'+esc(k.codigo)+'" autocapitalize="characters"></div><div class="fld"><label>Tipo de desconto</label><select data-k="tipo"><option value="percentual"'+(k.tipo==='percentual'?' selected':'')+'>Porcentagem (%)</option><option value="fixo"'+(k.tipo==='fixo'?' selected':'')+'>Valor em reais (R$)</option></select></div><div class="fld"><label>Quanto (% ou R$)</label><input data-k="valor" inputmode="decimal" value="'+(k.tipo==='fixo'?fromCents(k.valor):k.valor)+'"></div><div class="fld"><label>Compra mínima (R$)</label><input data-k="min" inputmode="decimal" value="'+fromCents(k.minimoCentavos||0)+'"></div></div><div class="fld"><label>Vale até</label><input data-k="validade" type="date" value="'+esc(k.validade||'')+'"></div><label class="chk"><input type="checkbox" data-k="ativo"'+(k.ativo?' checked':'')+'> Ligado</label> <button type="button" class="btn alt s danger" data-act="rmcup" data-i="'+i+'">Apagar cupom</button></fieldset>').join('')||'<p class="dica">Nenhum cupom ainda.</p>')+'<div class="acts"><button type="button" class="btn alt" data-act="addcup">Novo cupom</button><button class="btn" type="submit">Salvar cupons</button></div></form>'}
function lerCup(){return[...document.querySelectorAll('#cupform .cup')].map(f=>{const g=k=>f.querySelector('[data-k='+k+']'),t=g('tipo').value;return{codigo:g('codigo').value.trim().toUpperCase(),tipo:t,valor:t==='fixo'?(toCents(g('valor').value)||0):(parseInt(g('valor').value,10)||0),minimoCentavos:toCents0(g('min').value)||0,validade:g('validade').value,ativo:g('ativo').checked}})}
function formLoja(c){const g=c.config,b=g.beneficio,ct=contato(g),F=(i,l,v,x)=>'<div class="fld"><label for="g_'+i+'">'+l+'</label><input id="g_'+i+'" value="'+esc(v)+'" '+(x||'')+'><small class="err" id="ge_'+i+'"></small></div>';
 return '<form id="gform" novalidate><div class="g2">'+F('loja','Nome da loja',g.loja)+F('whatsapp','WhatsApp dos pedidos (55 + DDD + número)',g.whatsapp,'inputmode="numeric" placeholder="5511999999999"')+'</div>'
 +'<div class="g2">'+F('insta','Instagram (sem o @)',ct.instagram,'autocapitalize="none"')+F('cep','CEP da retirada',ct.retirada.cep,'inputmode="numeric"')+'</div>'+F('end','Endereço para retirada',ct.retirada.endereco)+F('banner','Frase grande do início do site',g.banner)
 +'<details class="mais"><summary>Barra de benefício na sacola (opcional)</summary><p class="hint">Mostra quanto falta para a cliente ganhar um benefício. Ligue só se a loja realmente oferecer.</p><label class="chk"><input type="checkbox" id="g_bat"'+(b.ativo?' checked':'')+'> Mostrar a barra</label>'+F('bmin','Valor mínimo (R$)',fromCents(b.minimoCentavos),'inputmode="decimal"')+F('btxt','Texto (use {valor} para o que falta)',b.texto)+'</details><button class="btn" type="submit">Salvar dados da loja</button></form>'}
function salvarCfg(){const v=i=>$('#g_'+i).value.trim(),er={};if(!v('loja'))er.loja='Escreva o nome da loja.';if(!/^\d{12,13}$/.test(v('whatsapp')))er.whatsapp='Use só números: 55 + DDD + número (12 ou 13 números).';if(!v('banner'))er.banner='Escreva a frase do início.';
 if(!/^@?[A-Za-z0-9._]{1,30}$/.test(v('insta')))er.insta='Escreva só o nome do Instagram, sem espaços.';if(v('end').length<5)er.end='Escreva o endereço de retirada.';if(String(v('cep')).replace(/\D/g,'').length!==8)er.cep='O CEP deve ter 8 números.';
 document.querySelectorAll('#gform .err').forEach(x=>x.textContent='');const ks=Object.keys(er);if(ks.length){ks.forEach(k=>{$('#ge_'+k).textContent=er[k]});$('#g_'+ks[0]).focus();return toast('Confira os campos destacados.','err')}
 const m=toCents(v('bmin'));if(isNaN(m))return toast('Valor mínimo do benefício inválido.','err');ensureDraft();const antes=clone(S.draft.config),cep=v('cep').replace(/\D/g,'');
 S.draft.config={...S.draft.config,loja:v('loja'),whatsapp:v('whatsapp'),banner:v('banner'),instagram:v('insta').replace(/^@/,''),retirada:{endereco:v('end'),cep:cep.slice(0,5)+'-'+cep.slice(5)},beneficio:{ativo:$('#g_bat').checked,minimoCentavos:m,texto:v('btxt')||'Faltam {valor} para ganhar seu benefício!'}};
 if(!salvarDraft()){S.draft.config=antes;return}S.dirty=false;toast('Prontinho! Dados da loja salvos!','ok');atualizar()}
function blocoCopia(){const b=LS.get('backup',null);return '<div class="pilha"><button class="btn alt" data-act="expbkp">Guardar uma cópia no aparelho</button><label class="btn alt" for="impf">Usar uma cópia guardada</label><input type="file" id="impf" class="escondido" accept="application/json,.json"><div id="imperr" class="err" role="alert"></div>'
 +'<button class="btn alt" data-act="bkprestore"'+(b?'':' disabled')+'>Voltar como estava antes'+(b?' ('+esc(new Date(b.em).toLocaleDateString('pt-BR'))+')':'')+'</button>'
 +'<button class="btn alt danger" data-act="descartar"'+(S.draft?'':' disabled')+'>Desfazer tudo que não foi para o site</button><button class="btn alt danger" data-act="padrao">Voltar ao catálogo original do site</button></div>'}
function salvarLoja(){abrirAlt()}

/* ===== 8. SALVAR E ATUALIZAR LOJA (envio para o site) ===== */
const GH=(()=>{const m=REPO.match(/github\.com\/([^/]+)\/([^/#?]+)/);return{dono:m[1],repo:m[2]}})();
function passosManuais(){return '<ol class="passos grande"><li><b>Toque para baixar o arquivo da loja.</b><button class="btn" data-act="exp">'+AI.down+' Baixar arquivo da loja</button></li>'
 +'<li><b>Abra a página de envio, escolha o arquivo “catalogo.json” que baixou e toque no botão verde “Commit changes”.</b><a class="btn" href="'+REPO+'/upload/'+RAMO+'" target="_blank" rel="noopener">'+AI.up+' Abrir página de envio</a></li></ol>'
 +(navigator.canShare?'<p class="hint">Prefere que outra pessoa envie? <button class="lnk" data-act="sharefile">Mandar o arquivo pelo WhatsApp</button></p>':'')}
function blocoChave(){const tk=LS.get('ghtoken','');return '<p class="ap-estado '+(tk?'ok':'')+'">'+(tk?AI.check+' Ligado neste aparelho':'Desligado neste aparelho')+'</p><details class="mais"'+(tk?'':' open')+'><summary>'+(tk?'Trocar a chave':'Como ligar')+'</summary><p class="hint">Configuração feita uma vez, por quem cuida do site.</p>'
 +'<ol class="passos"><li>No GitHub, crie um <b>token fine-grained</b> com dono <b>'+esc(GH.dono)+'</b>, só para o repositório <b>'+esc(GH.repo)+'</b>, com <b>Contents: Read and write</b>.</li><li>Cole abaixo e toque em <b>Testar e guardar</b>. Fica guardado só neste aparelho.</li></ol>'
 +'<a class="btn alt s" href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">Abrir página do token</a><form id="tkform" novalidate><div class="fld"><label for="tk">Token</label><input id="tk" type="password" autocomplete="off" value="'+esc(tk)+'" placeholder="github_pat_…"><small class="err" id="tkerr"></small></div><div class="acts"><button class="btn" type="submit">Testar e guardar</button>'+(tk?'<button type="button" class="btn alt danger" data-act="tkdel">Desligar</button>':'')+'</div></form></details>'}
async function gh(path,opt){const tk=LS.get('ghtoken','');opt=opt||{};const r=await fetch('https://api.github.com/repos/'+GH.dono+'/'+GH.repo+path,{method:opt.method||'GET',body:opt.body,cache:'no-store',headers:Object.assign({Accept:'application/vnd.github+json',Authorization:'Bearer '+tk,'X-GitHub-Api-Version':'2022-11-28'},opt.body?{'Content-Type':'application/json'}:{})});
 if(!r.ok){const e=new Error('GitHub '+r.status);e.status=r.status;throw e}return r.status===204?null:r.json()}
const b64=s=>{const b=new TextEncoder().encode(s);let x='';for(let i=0;i<b.length;i+=0x8000)x+=String.fromCharCode.apply(null,b.subarray(i,i+0x8000));return btoa(x)};
async function shaDe(path){try{return (await gh('/contents/'+path+'?ref='+RAMO)).sha}catch(e){if(e.status===404)return null;throw e}}
async function lerSite(){const j=await gh('/contents/catalogo.json?ref='+RAMO);if(j&&j.content){const t=new TextDecoder().decode(Uint8Array.from(atob(String(j.content).replace(/\s/g,'')),c=>c.charCodeAt(0)));return JSON.parse(t)}
 /* arquivo grande: o GitHub não manda o conteúdo junto; lê direto do site */const r=await fetch('catalogo.json?v='+Date.now(),{cache:'no-store'});return r.json()}
async function putArq(path,conteudo64,msg){for(let t=0;t<2;t++){const sha=await shaDe(path);try{return await gh('/contents/'+path,{method:'PUT',body:JSON.stringify(Object.assign({message:msg,content:conteudo64,branch:RAMO},sha?{sha}:{}))})}catch(e){if(e.status!==409||t)throw e}}}
async function publicarDireto(){const bt=$('#pubauto'),msg=$('#pubmsg'),diz=m=>{if(msg)msg.textContent=m};if(!S.draft||!naoPublicado())return;
 const v=validate(S.draft);if(!v.ok)return toast('Algo no catálogo precisa de ajuste: '+v.erros[0],'err');if(bt)bt.disabled=true;
 try{diz('Conferindo o que já está no site…');const site=await lerSite();if(validate(site).ok){const base=LS.get('base',null)||S.pub;S.draft=juntar(base,S.draft,site);S.pub=site;LS.set('base',site);salvarDraft()}
  const fotos=S.draft.produtos.filter(p=>/^data:image\//.test(p.foto));for(let i=0;i<fotos.length;i++){const p=fotos[i],ext=/^data:image\/png/.test(p.foto)?'png':/^data:image\/webp/.test(p.foto)?'webp':'jpg',cam='imagens/'+p.id+'-'+Date.now().toString(36)+'.'+ext;
   diz('Enviando foto '+(i+1)+' de '+fotos.length+'…');await putArq(cam,p.foto.split(',')[1],'Foto: '+p.nome);p.foto=cam;salvarDraft()}
  diz('Enviando produtos e preços…');S.draft.atualizadoEm=hoje();await putArq('catalogo.json',b64(JSON.stringify(S.draft,null,2)+'\n'),'Atualiza a loja pelo painel ('+hoje()+')');
  salvarDraft();concluirEnvio();toast('Prontinho! A loja vai atualizar em 1 a 2 minutos.','ok')}
 catch(e){if(bt)bt.disabled=false;const m=e.status===401?'A chave do envio automático venceu ou foi apagada. Peça para quem cuida do site criar outra, ou use o jeito manual abaixo.':e.status===403?'A chave do envio automático ainda não tem permissão para mudar o site (pode estar esperando aprovação). Peça para quem cuida do site conferir, ou use o jeito manual abaixo.':e.status===404?'Não achei o site no GitHub. Confira a chave do envio automático, ou use o jeito manual abaixo.':'Não foi possível enviar agora. Confira a internet e tente de novo. Nada foi perdido.';diz(m);toast(m,'err')}}
async function testarChave(){const v=$('#tk').value.trim(),er=$('#tkerr');er.textContent='';if(!v){er.textContent='Cole o token.';return}const antes=LS.get('ghtoken','');LS.set('ghtoken',v);er.textContent='Testando…';
 try{await gh('');/* Testa a escrita de verdade: cria um pedacinho solto no repositório (não muda nenhum arquivo do site) */
  await gh('/git/blobs',{method:'POST',body:JSON.stringify({content:'teste do painel',encoding:'utf-8'})});er.textContent='';toast('Envio automático ligado neste aparelho!','ok');adm()}
 catch(e){if(antes)LS.set('ghtoken',antes);else LS.del('ghtoken');er.textContent=e.status===401?'Token inválido ou vencido. Crie outro e cole aqui.':e.status===403||e.status===404?'Este token ainda não consegue alterar o repositório '+GH.dono+'/'+GH.repo+'. Confira: (1) em Repository access, o repositório está escolhido; (2) em Contents, está Read and write; (3) se a organização pede aprovação, aprove em github.com/organizations/'+GH.dono+'/settings/personal-access-token-requests.':'Não foi possível testar agora. Confira a internet.'}}
function baixar(nome,txt){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'application/json'}));a.download=nome;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1500)}
async function exportar(bk){if(!bk&&S.draft){try{const r=await fetch('catalogo.json?v='+Date.now(),{cache:'no-store'});const site=await r.json();if(validate(site).ok&&JSON.stringify(site)!==JSON.stringify(S.pub)){S.draft=juntar(LS.get('base',null)||S.pub,S.draft,site);S.pub=site;LS.set('base',site);salvarDraft()}}catch(e){}}const c=S.draft||S.pub,v=validate(c);if(!v.ok)return toast('Algo no catálogo precisa de ajuste: '+v.erros[0],'err');baixar(bk?'copia-margarete-'+hoje()+'.json':'catalogo.json',JSON.stringify(bk?{tipo:'backup',geradoEm:hoje(),catalogo:c}:c,null,2));toast(bk?'Cópia guardada na pasta de downloads.':'Arquivo baixado! Agora faça o passo 2.','ok')}
async function enviarArquivo(){const c=S.draft||S.pub,f=new File([JSON.stringify(c,null,2)],'catalogo.json',{type:'application/json'});try{if(navigator.canShare&&navigator.canShare({files:[f]}))await navigator.share({files:[f],title:'catalogo.json',text:'Arquivo atualizado da loja. É só enviar para o site.'});else exportar(false)}catch(e){if(e&&e.name!=='AbortError')exportar(false)}}
function guardarBackup(){return LS.set('backup',{em:new Date().toISOString(),catalogo:S.draft||S.pub})}
function trocarDraft(novo,msg){const antes=S.draft;if(!guardarBackup())return;S.draft=novo;if(!salvarDraft()){S.draft=antes;return}toast(msg,'ok');atualizar()}
async function importar(file){const er=$('#imperr');er.textContent='';try{const j=JSON.parse(await file.text()),c=j&&j.tipo==='backup'?j.catalogo:j,v=validate(c);
 if(!v.ok){er.innerHTML='<b>Este arquivo não serve:</b><ul style="margin-left:18px">'+v.erros.slice(0,8).map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>';return}
 if(confirm('Usar esta cópia no lugar do que está aqui? (O que está aqui agora fica guardado, caso precise voltar.)'))trocarDraft(c,'Cópia recuperada. Confira antes de atualizar a loja.')}catch(e){er.textContent='Este arquivo não é uma cópia da loja.'}}

/* Ícones pequenos usados nos botões */
const ICO={sacola:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1.2 12.1a1 1 0 0 1-1 .9H7.2a1 1 0 0 1-1-.9L5 8z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 10V7a3 3 0 0 1 6 0v3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',wa:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.6 0-3.1-.4-4.4-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg>',
 pin:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="9.5" r="2.6" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
 copia:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
 loja:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v10h16V10M3 10l2-6h14l2 6M3 10h18M9 20v-6h6v6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
 moto:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="17" r="3" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="18" cy="17" r="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M9 17h6l2-6h-5l-2-3H7M17 11l1 6M4 11h5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
 pix:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l4 4-4 4-4-4zM12 13l4 4-4 4-4-4zM3 12l4-4 4 4-4 4zM13 12l4-4 4 4-4 4z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
 cartao:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3 10h18M7 15h4" stroke="currentColor" stroke-width="1.8"/></svg>',
 dinheiro:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="2.8" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>'};

/* ===== 9. EVENTOS ===== */
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act,id=b.dataset.id,v=b.dataset.v;if(a==='marca'&&b.tagName==='A')e.preventDefault();
 switch(a){case'close':closeModal();break;
 case'fav':S.favs=S.favs.includes(id)?S.favs.filter(x=>x!==id):[...S.favs,id];LS.set('favs',S.favs);rLoja();if(!$('#modal').hidden&&b.closest('.box'))detalhes(id);break;
 case'favs':S.f.fav=!S.f.fav;rFiltros();rLoja();$('#produtos').scrollIntoView();break;
 case'cart':abrirGaveta('itens');break;case'fechagv':fecharPainel('gaveta');break;case'menu':abrirPainel('menu');setTimeout(()=>{const x=$('#menu .x');if(x)x.focus()},30);break;case'fechamenu':fecharPainel('menu');break;
 case'det':detalhes(id);break;case'add':adicionar(id,b);break;case'consultar':consultar(id);break;case'avise':avise(id);break;case'sharewa':indicarWa(id);break;case'share':compartilhar(id);break;
 case'marca':escolherMarca(v,true);break;case'col':escolherColecao(v);break;case'irprod':$('#produtos').scrollIntoView({behavior:'smooth'});break;case'cat':S.f.cat=v;rFiltros();rLoja();break;
 case'carant':carIr(carI-1);break;case'carprox':carIr(carI+1);break;case'carir':carIr(+v);break;
 case'irwa':window.open(waLink(),'_blank','noopener');break;case'copiaend':copiarTexto(enderecoRetirada(cat().config),'Endereço copiado!');break;
 case'limpar':S.f={q:'',marca:'',cat:'',ord:'',promo:false,fav:false,est:false,col:''};$('#q').value='';escolherMarca('',false);break;
 case'mais':setQtd(id,1);break;case'menos':setQtd(id,-1);break;case'rm':setQtd(id,-999);break;
 case'cupom':{const k=(cat().cupons||[]).find(x=>norm(x.codigo)===norm($('#cup').value));if(!$('#cup').value.trim()){S.cupom=null}else if(!k){S.cupom=null;rGaveta();toast('Cupom não encontrado.','err');break}else S.cupom=k;S.num=null;rGaveta();break}
 case'next':avancar();break;case'back':voltar();break;case'zap':enviar();break;case'copiar':copiarTexto(mensagem(cat().config,T(),S.co,S.cupom,S.num),'Resumo copiado! Cole no WhatsApp quando quiser.');break;
 case'esqueci':esqueci();break;
 case'novasenha':LS.del('senha');gate();break;
 case'fmodal':closeModal();if(!S.adm)gate();break;
 case'limparsacola':S.cart=[];S.cupom=null;S.num=null;S.enviado=false;LS.set('cart',S.cart);rLoja();fecharPainel('gaveta');toast('Obrigada pela compra! 💖','ok');break;case'refazer':refazer(id);break;
 case'hidewa':LS.set('wahide',true);rLoja();break;case'showwa':LS.set('wahide',false);rLoja();break;
 /* painel */
 case'sair':sair();break;case'prevon':S.prev=true;atualizar();scrollTo(0,0);break;case'admback':S.prev=false;if(!S.adm){location.hash='#admin';break}atualizar();break;
 case'irsec':irSecao(v);break;case'salvarloja':salvarLoja();break;case'aba':irAba(v);break;case'topo':{const r=S.adm&&!$('#adm').hidden?$('#adm'):window;r.scrollTo({top:0,behavior:'smooth'});break}
 case'alt':abrirAlt();break;case'fechalt':fecharAlt();break;case'desfazer':desfazer(v);if(S.altOpen){const el=$('#altp');if(el)el.innerHTML=altHTML()}break;
 case'pubmanualok':if(confirm('Você já enviou o arquivo catalogo.json no GitHub e tocou em “Commit changes”?'))concluirEnvio();break;
 case'amarca':S.am=v;document.querySelectorAll('.amarcas .chip').forEach(x=>x.classList.toggle('on',x.dataset.v===v));rListaAdm();break;
 case'editar':dlgEditar(id);break;case'promo':dlgPromo(id);break;
 case'nvmarca':S.nv.marca=v;$('#nv_outra').value='';document.querySelectorAll('#novoform .mb:not(.cat)').forEach(x=>{x.classList.toggle('on',x.dataset.v===v);x.setAttribute('aria-pressed',x.dataset.v===v)});$('#nverr_marca').textContent='';S.dirty=true;break;
 case'nvcat':S.nv.cat=v;document.querySelectorAll('#novoform .mb.cat').forEach(x=>{x.classList.toggle('on',x.dataset.v===v);x.setAttribute('aria-pressed',x.dataset.v===v)});$('#nverr_cat').textContent='';S.dirty=true;break;
 case'pct':{const n=toCents($('#pn').value);if(isNaN(n)){$('#pnerr').textContent='Digite primeiro o preço normal.';$('#pn').focus();break}$('#pp').value=fromCents(Math.round(n*(100-(+v))/100));$('#pp').focus();break}
 case'tirapromo':mudarProduto(id,p=>{if(p.precoAntigoCentavos)p.precoCentavos=p.precoAntigoCentavos;delete p.precoAntigoCentavos},'✅ Produto saiu da promoção.');break;
 case'estoque':{let novo;mudarProduto(id,p=>{p.emEstoque=!p.emEstoque;novo=p.emEstoque},null);toast(novo?'✅ Marcado como Disponível!':'⛔ Marcado como Esgotado!','ok');break}
 case'del':{const p=(S.draft||S.pub).produtos.find(x=>x.id===id);if(!p||!confirm('Apagar “'+p.nome+'” da loja?'))break;ensureDraft();guardarBackup();const antes=S.draft.produtos.slice();S.draft.produtos=antes.filter(x=>x.id!==id);if(salvarDraft()){toast('🗑️ Produto apagado.','ok');atualizar()}else S.draft.produtos=antes;break}
 case'addcup':{ensureDraft();S.draft.cupons=[...lerCup(),{codigo:'NOVO10',tipo:'percentual',valor:10,minimoCentavos:0,validade:'',ativo:false}];salvarDraft();S.dirty=false;adm();break}
 case'rmcup':{if(!confirm('Apagar este cupom?'))break;ensureDraft();const l=lerCup();l.splice(+b.dataset.i,1);S.draft.cupons=l;salvarDraft();S.dirty=false;adm();break}
 case'exp':exportar(false);break;case'expbkp':exportar(true);break;case'sharefile':enviarArquivo();break;case'pubauto':publicarDireto();break;
 case'tkdel':if(confirm('Desligar o envio automático neste aparelho?')){LS.del('ghtoken');adm()}break;
 case'bkprestore':{const k=LS.get('backup',null);if(k&&confirm('Voltar como estava em '+new Date(k.em).toLocaleDateString('pt-BR')+'?'))trocarDraft(k.catalogo,'↩️ Pronto, voltou como estava.');break}
 case'padrao':if(confirm('Voltar ao catálogo original que vem com o site? O que está aqui agora fica guardado como cópia.'))trocarDraft(clone(FALLBACK),'Catálogo original restaurado.');break;
 case'descartar':if(confirm('Desfazer todas as mudanças que ainda não foram para o site?')){LS.del('draft');LS.del('base');S.draft=null;toast('Mudanças desfeitas. Está igual ao site.','ok');atualizar()}break}});
document.addEventListener('input',e=>{const t=e.target;
 if(t.id==='q'){S.f.q=t.value;rLoja();if(t.value&&window.scrollY<($('#produtos').offsetTop-160))$('#produtos').scrollIntoView({behavior:'smooth'})}
 else if(t.closest('#coform')&&t.name){if(t.name==='cep'){const d=t.value.replace(/\D/g,'').slice(0,8);t.value=d.length>5?d.slice(0,5)+'-'+d.slice(5):d;S.co.cep=t.value;if(d.length===8)viaCep(d)}else if(t.type!=='radio')S.co[t.name]=t.value;if(S.step==='resumo')S.num=null}
 else if(t.id==='ap'){S.aq=t.value;rListaAdm()}
 else if(t.id==='apr'){S.pq=t.value;rPromoAdm()}
 else if(t.id==='nv_outra'){if(t.value.trim()){S.nv.marca=t.value.trim();document.querySelectorAll('#novoform .mb:not(.cat)').forEach(x=>{x.classList.remove('on');x.setAttribute('aria-pressed','false')})}S.dirty=true}
 else if(t.id==='f_foto'){S.fotoData=null;$('#fprev').src=safeFoto(t.value.trim()||SEMFOTO)}
 else if(t.closest('#novoform'))S.dirty=true});
document.addEventListener('change',async e=>{const t=e.target;
 if(t.id==='fmarca'){escolherMarca(t.value,false)}else if(t.id==='ford'){S.f.ord=t.value;rFiltros();rLoja()}else if(t.dataset.tg){S.f[t.dataset.tg]=t.checked;rFiltros();rLoja()}
 else if(t.closest('#coform')&&t.type==='radio'){S.co[t.name]=t.value;rGaveta();const f=document.querySelector('#coform input[name='+t.name+'][value="'+t.value+'"]');if(f)f.focus();if(t.name==='modo'&&t.value==='Entrega'){const c=$('#c_cep');if(c&&!c.value)c.focus()}}
 else if(t.id==='c_lembrar'){S.lembrar=t.checked;if(!t.checked){LS.del('cliente');LS.set('lembrar',false)}}
 else if((t.id==='f_file'||t.id==='nv_file')&&t.files[0]){try{const d=await comprimir(t.files[0]);if(t.id==='nv_file'){S.nv.foto=d;$('#nvprev').src=d;S.dirty=true}else{S.fotoData=d;$('#fprev').src=d;const u=$('#f_foto');if(u)u.value=''}toast('📷 Foto pronta!','ok')}catch(x){toast(x.message,'err')}}
 else if(t.id==='impf'&&t.files[0]){importar(t.files[0]);t.value=''}
 else if(t.dataset.est){const id=t.dataset.est,v=t.checked;mudarProduto(id,p=>{p.emEstoque=v},v?'Marcado como disponível.':'Marcado como esgotado.')}});
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target,id=f.id;
 if(id==='coform')avancar();
 else if(id==='gateform'){enviarGate()}
 else if(f.classList.contains('pform-i'))salvarPrecoInline(f);else if(id==='novoform')salvarNovo();else if(id==='promoform')salvarPromo(f);else if(id==='tkform')testarChave();
 else if(id==='pform')salvarProd();else if(id==='gform')salvarCfg();
 else if(id==='cupform'){const l=lerCup();ensureDraft();const antes=S.draft.cupons,t=clone(S.draft);t.cupons=l;const v=validate(t);if(!v.ok)return toast(v.erros.find(x=>/^Cupom/.test(x))||v.erros[0],'err');S.draft.cupons=l;if(salvarDraft()){S.dirty=false;toast('✅ Prontinho! Cupons salvos!','ok');atualizar()}else S.draft.cupons=antes}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('#modal').hidden)closeModal();else if(S.altOpen)fecharAlt();else if(!$('#gaveta').hidden)fecharPainel('gaveta');else if(!$('#menu').hidden)fecharPainel('menu');else if(S.prev){S.prev=false;atualizar()}}
 if(e.key==='Tab'){const r=!$('#modal').hidden?$('#modal'):S.altOpen&&$('#altp')?$('#altp'):!$('#gaveta').hidden?$('#gaveta'):!$('#menu').hidden?$('#menu'):(S.adm&&!$('#adm').hidden?$('#adm'):null);if(!r)return;const f=[...r.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]):not(.escondido),select,textarea,summary,label.btn')].filter(x=>x.offsetParent);if(!f.length)return;const a=f[0],z=f[f.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}});
document.addEventListener('click',e=>{if(e.target.id==='modal')closeModal()});
/* Arrastar o banner com o dedo */
let tx0=null;document.addEventListener('touchstart',e=>{if(e.target.closest('#hero .car'))tx0=e.touches[0].clientX},{passive:true});
document.addEventListener('touchend',e=>{if(tx0==null)return;const dx=e.changedTouches[0].clientX-tx0;tx0=null;if(Math.abs(dx)>45)carIr(carI+(dx<0?1:-1))},{passive:true});
window.addEventListener('beforeunload',e=>{if(S.dirty){e.preventDefault();e.returnValue=''}});
window.addEventListener('hashchange',rota);
window.addEventListener('scroll',()=>{document.body.classList.toggle('rolou',scrollY>40);const t=$('#topo');if(t)t.classList.toggle('on',scrollY>700)},{passive:true});
/* No painel, o botão de voltar ao topo aparece quando a página desce */
document.addEventListener('scroll',e=>{if(e.target&&e.target.id==='adm'){const b=$('#adm .ap-topo');if(b)b.classList.toggle('on',e.target.scrollTop>500)}},{passive:true,capture:true});
function rota(){const h=decodeURIComponent(location.hash);if(h==='#admin'){S.adm?atualizar():gate()}else if(h.indexOf('#produto-')===0)detalhes(h.slice(9));
 else if(h.indexOf('#marca-')===0){const k=h.slice(7),m=TEMAS[k]?k:(marcasDoCatalogo().find(o=>slug(o.k)===k)||{}).k;if(m!=null&&m!==S.f.marca){S.f.marca=m;rVitrine()}}}

/* ===== 10. INICIALIZAÇÃO ===== */
/* A DeMillus saiu da loja: tira os produtos dela também das mudanças guardadas no aparelho (com cópia antes) */
function semDemillus(c){return c&&Array.isArray(c.produtos)&&c.produtos.some(p=>marcaKey(p.marca)==='demillus')}
(async()=>{S.pub=await carregarPublicado();{const e=LS.get('enviado',null);if(e&&e.cat&&Date.now()-e.em<15*60e3&&JSON.stringify(S.pub)!==e.h&&validate(e.cat).ok)S.pub=e.cat}if(semDemillus(S.pub))S.pub.produtos=S.pub.produtos.filter(p=>marcaKey(p.marca)!=='demillus');
 const d=LS.get('draft',null);if(d&&Array.isArray(d.produtos)&&d.config)S.draft=d;else if(d)toast('As mudanças guardadas neste aparelho estavam com defeito e foram ignoradas.','err');
 if(semDemillus(S.draft)){LS.set('backup',{em:new Date().toISOString(),catalogo:clone(S.draft)});S.draft.produtos=S.draft.produtos.filter(p=>marcaKey(p.marca)!=='demillus');LS.set('draft',S.draft)}
 if(S.draft){let base=LS.get('base',null);const e=LS.get('enviado',null);if(!base&&e&&e.h){try{base=JSON.parse(e.h)}catch(x){}}
  if(base&&base.produtos&&JSON.stringify(base)!==JSON.stringify(S.pub)){LS.set('backup',{em:new Date().toISOString(),catalogo:clone(S.draft)});S.draft=juntar(base,S.draft,S.pub);LS.set('draft',S.draft)}
  LS.set('base',S.pub)}
 if(S.draft&&!naoPublicado()){S.draft=null;LS.del('draft');LS.del('base')}
 try{S.adm=sessionStorage.getItem('ms1:adm')==='1'||(LS.get('adm',0)===1&&location.hash==='#admin')}catch(e){}
 const ids=new Set(S.pub.produtos.concat(S.draft?S.draft.produtos:[]).map(p=>p.id));S.cart=S.cart.filter(i=>ids.has(i.id)&&Number.isInteger(i.qtd)&&i.qtd>0&&i.qtd<=99);S.favs=S.favs.filter(x=>ids.has(x));
 const h=decodeURIComponent(location.hash);if(h.indexOf('#marca-')===0){const k=h.slice(7);S.f.marca=TEMAS[k]?k:((marcasDoCatalogo().find(o=>slug(o.k)===k)||{}).k||'')}
 document.body.classList.add('iniciado');atualizar();if(h.indexOf('#marca-')!==0)rota()})();
