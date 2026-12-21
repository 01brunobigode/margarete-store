# Margarete Store

Loja online da Margarete Store: catálogo de cosméticos, perfumaria e cuidados (O Boticário, Avon, Natura e Eudora), com pedido finalizado pelo WhatsApp.

Endereço: **https://margaretestore.github.io/**

## Como mexer no dia a dia (sem programar)

1. Abra a loja e toque em **Área da loja** no rodapé ou no menu (ou acrescente `#admin` no fim do endereço) e digite a senha. Na primeira vez em cada aparelho, o painel pede para **criar uma senha** (ela fica guardada só naquele aparelho, embaralhada, e não aparece no código do site). Esqueceu? Toque em *Esqueci a senha* e crie outra: as mudanças guardadas continuam.
2. Tudo fica numa página só, separada por partes. Os botões do topo levam direto a cada parte:
   - **🛍️ Produtos**: em cada produto dá para mudar o preço ali mesmo, marcar Disponível/Esgotado, colocar em promoção (10%, 15%, 20%, 30%), editar tudo ou apagar.
   - **➕ Adicionar produto**: nome, marca, tipo, preço e foto (opcional).
   - **💾 Atualizar o site**, **🏪 Dados da loja**, **🎟️ Cupons** e **🧰 Segurança e envio automático**.
   - O botão verde **💾 Salvar e Atualizar Loja** fica sempre no topo e mostra quantas mudanças ainda não estão no site.
3. Para atualizar o site há dois jeitos:
   - **Envio automático (um toque):** em *Segurança e envio automático*, cole uma vez um token *fine-grained* do GitHub com acesso só a este repositório e permissão **Contents: Read and write**. O token fica guardado apenas naquele aparelho.
   - **Manual (2 passos):** toque em **Baixar arquivo da loja** e depois em **Abrir página de envio**; escolha o `catalogo.json` baixado e toque em **Commit changes**. Em 1 a 2 minutos a loja atualiza.

Instagram, endereço de retirada e WhatsApp ficam em *Dados da loja*.

## Visual da loja

- Cores principais: branco e rosa (`#D81B60`), definidas no começo de `css/loja.css`.
- Cada marca (O Boticário, Avon, Natura, Eudora) tem cor, foto, frase e logo próprios em `TEMAS`, no começo de `js/loja.js`. Ao escolher a marca, o site inteiro troca para a cor dela.
- Fotos do carrossel e dos cartões de marca: fotos gratuitas do Unsplash (licença Unsplash). Logos oficiais: Avon e Natura copiados do site de cada marca para `imagens/marcas/`; O Boticário e Eudora carregados do endereço oficial das lojas delas (cdn.gbmedia.com.br).

## Onde fica cada coisa

| Arquivo | O que é |
|---|---|
| `catalogo.json` | Produtos, preços, cupons e configurações (o painel gera este arquivo) |
| `imagens/` | Fotos dos produtos |
| `css/loja.css` | Visual do site. Cores e fontes ficam nas variáveis no topo do arquivo |
| `js/loja.js` | Funcionamento da loja, da sacola e do painel |
| `index.html` | Estrutura da página e textos fixos (topo, faixa de vantagens e rodapé) |
