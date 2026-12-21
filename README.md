# Margarete Store

Loja online da Margarete Store: catálogo de cosméticos, perfumaria e lingerie, com pedido finalizado pelo WhatsApp.

Endereço: **https://margaretestore.github.io/**

## Como mexer no dia a dia (sem programar)

1. Abra a loja e toque em **Área da loja** no rodapé ou no menu (ou acrescente `#admin` no fim do endereço) e digite a senha.
2. Na tela inicial do painel há quatro botões grandes:
   - **➕ Adicionar Produto Novo**: passo a passo (nome, marca, tipo, preço, foto).
   - **✏️ Mudar Preço ou Estoque**: botão Disponível/Esgotado e Alterar preço em cada produto.
   - **🔥 Colocar em Promoção**: escolhe o desconto (10%, 15%, 20%, 30%) ou digita o preço.
   - **💾 Salvar e Atualizar Loja**: manda as mudanças para o site.
3. Para atualizar o site há dois jeitos:
   - **Envio automático (um toque):** em *Mais opções → Envio automático*, cole uma vez um token *fine-grained* do GitHub com acesso só a este repositório e permissão **Contents: Read and write**. O token fica guardado apenas naquele aparelho.
   - **Manual (2 passos):** toque em **Baixar arquivo da loja** e depois em **Abrir página de envio**; escolha o `catalogo.json` baixado e toque em **Commit changes**. Em 1 a 2 minutos a loja atualiza.

Instagram, endereço de retirada e WhatsApp ficam em *Mais opções → Dados da loja*. As cores e frases de cada marca ficam em `TEMAS`, no começo de `js/loja.js`.

## Onde fica cada coisa

| Arquivo | O que é |
|---|---|
| `catalogo.json` | Produtos, preços, cupons e configurações (o painel gera este arquivo) |
| `imagens/` | Fotos dos produtos |
| `css/loja.css` | Visual do site. Cores e fontes ficam nas variáveis no topo do arquivo |
| `js/loja.js` | Funcionamento da loja, da sacola e do painel |
| `index.html` | Estrutura da página e textos fixos (topo, faixa de vantagens e rodapé) |
