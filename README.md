# Margarete Store

Loja online da Margarete Store: catálogo de cosméticos, perfumaria e cuidados (O Boticário, Natura e Eudora), com pedido finalizado pelo WhatsApp.

Endereço: **https://margaretestore.github.io/**

## Como mexer no dia a dia (sem programar)

1. Abra a loja e toque em **Área da loja** no rodapé ou no menu (ou acrescente `#admin` no fim do endereço) e digite a senha. Na primeira vez em cada aparelho, o painel pede para **criar uma senha** (ela fica guardada só naquele aparelho, embaralhada, e não aparece no código do site). Esqueceu? Toque em *Esqueci a senha* e crie outra: as mudanças guardadas continuam.
2. O painel tem 5 partes (barra embaixo no celular, coluna à esquerda no computador): **Produtos** (preço, disponível/esgotado, editar, apagar), **Novo produto**, **Promoções**, **Loja e cupons** e **Ajustes** (envio automático, senha, cópia de segurança).
   - Toda mudança entra na **lista de alterações** (botão escuro embaixo), como um carrinho: dá para revisar e desfazer cada item.
   - Ao tocar em **Salvar e atualizar a loja**, tudo vai para o site de uma vez e a lista começa do zero.
3. Para atualizar o site há dois jeitos:
   - **Envio automático (um toque):** em *Segurança e envio automático*, cole uma vez um token *fine-grained* do GitHub com acesso só a este repositório e permissão **Contents: Read and write**. O token fica guardado apenas naquele aparelho.
   - **Manual (2 passos):** toque em **Baixar arquivo da loja** e depois em **Abrir página de envio**; escolha o `catalogo.json` baixado e toque em **Commit changes**. Em 1 a 2 minutos a loja atualiza.

Instagram, endereço de retirada e WhatsApp ficam em *Dados da loja*.

## Visual da loja

- Cores principais: rosa (`#D81B60`), vinho (`#4B1230`) e fundo rosado, definidas no começo de `css/loja.css`.
- Cada marca (O Boticário, Natura, Eudora) tem cores, frase, logo, cenário (`ceu`) e partículas (`efeito`) próprios em `TEMAS`, no começo de `js/loja.js`. Ao escolher a marca, o site inteiro troca.
- Produtos no pedestal do topo: `RECORTES` em `js/loja.js`, com as fotos sem fundo em `imagens/recortes/<id>.webp`. Só aparecem os que estão no catálogo e disponíveis.
- Céus, nuvens e magnólia em `imagens/cenario/`: fotos gratuitas do Unsplash (licença Unsplash). Logos das marcas em `imagens/marcas/`.
- As animações param sozinhas em aparelhos com "reduzir movimento" ligado.

## Onde fica cada coisa

| Arquivo | O que é |
|---|---|
| `catalogo.json` | Produtos, preços, cupons e configurações (o painel gera este arquivo) |
| `detalhes.json` | Textos longos, características e fotos extras da página de cada produto (o painel não altera) |
| `imagens/` | Fotos dos produtos |
| `css/loja.css` | Visual do site. Cores e fontes ficam nas variáveis no topo do arquivo |
| `css/vitrine.css` | Visual da vitrine: topo, cenários, arcos, ofertas, rodapé |
| `css/produto.css` | Visual da página de cada produto (`#produto-<id>`) |
| `js/efeitos.js` | Animações: partículas, cortina entre marcas, movimento dos cartões |
| `js/loja.js` | Funcionamento da loja, da sacola e do painel |
| `index.html` | Estrutura da página e textos fixos (topo, faixa de vantagens e rodapé) |
