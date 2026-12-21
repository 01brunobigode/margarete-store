# Margarete Store

Loja online da Margarete Store: catálogo de cosméticos, perfumaria e lingerie, com pedido finalizado pelo WhatsApp.

Endereço: **https://margaretestore.github.io/**

## Como mexer no dia a dia (sem programar)

1. Abra a loja e clique em **Área da loja** no rodapé (ou acrescente `#admin` no fim do endereço).
2. Edite produtos, preços, fotos, cupons e o número do WhatsApp pelo painel.
3. Na aba **Publicar e backup**, toque em **Exportar catalogo.json** e depois em **Abrir GitHub para enviar o catálogo**. Arraste o arquivo baixado e clique em **Commit changes**. Em 1 a 2 minutos a loja atualiza.

## Onde fica cada coisa

| Arquivo | O que é |
|---|---|
| `catalogo.json` | Produtos, preços, cupons e configurações (o painel gera este arquivo) |
| `imagens/` | Fotos dos produtos |
| `css/loja.css` | Visual do site. Cores e fontes ficam nas variáveis no topo do arquivo |
| `js/loja.js` | Funcionamento da loja, da sacola e do painel |
| `index.html` | Estrutura da página e textos fixos (topo, faixa de vantagens e rodapé) |
