# Analisador de Vendas

Projeto de portfólio de **Victor Gabriel Nunes**, desenvolvedor júnior com interesse em análise de dados. Converte um CSV em faturamento, unidades, produtos líderes, gráfico diário e registros filtrados. Todo o processamento acontece no navegador, sem login ou banco de dados.

## Executar

Requer Node.js **22.12+** (ou 20.19+) e npm. Dentro desta pasta:

```bash
npm ci
npm run dev
```

Abra o endereço exibido no terminal. Verificação e produção:

```bash
npm test
npm run build
npm run preview
```

O build fica em `dist/`, pronto para hospedagem estática. Sirva por HTTP, em vez de abrir o HTML diretamente com `file://`.

## Usar

Clique em **Usar dados de exemplo** para carregar 24 registros fictícios da Loja Aurora. Ou importe um CSV e altere as datas: indicadores, gráfico e tabela são recalculados juntos. Datas do filtro são inclusivas. **Todo o período** remove o filtro. A tabela pagina os registros; indicadores sempre consideram todo o período filtrado.

O gráfico aceita cursor, toque e setas do teclado. A opção **Ver valores por dia** fornece os valores em tabela. Em telas pequenas, gráfico e registros têm rolagem horizontal própria.

## Formato do CSV

Use UTF-8, cabeçalho obrigatório, separador **ponto e vírgula** e no máximo 5 MB ou 20.000 registros:

```csv
data;produto;quantidade;preco_unitario
01/12/2026;Caneca;2;25,50
02/12/2026;Caderno;3;10,00
```

- `data`: data real no formato `DD/MM/AAAA` ou `AAAA-MM-DD`, entre 1900 e 2100.
- `produto`: nome não vazio com até 120 caracteres. Nomes com diferença apenas de maiúsculas/minúsculas são agrupados; acentos são preservados.
- `quantidade`: número inteiro maior que zero.
- `preco_unitario`: número maior ou igual a zero, até duas casas decimais, vírgula ou ponto decimal, sem separador de milhar ou símbolo de moeda.

A ordem das quatro colunas pode variar. Campos com ponto e vírgula devem ser envolvidos por aspas duplas; uma aspa interna é escrita como `""`. BOM, CRLF, quebras de linha em campos entre aspas e linhas vazias são aceitos. Linhas idênticas contam como vendas distintas.

O modelo pode ser baixado na interface ou encontrado em `public/modelo-vendas.csv`. Há arquivos de erro e empate em `examples/`. O importador informa linha física, coluna e motivo de cada erro (até 100). A importação é integral: um CSV inválido não substitui a análise anterior. Corrija o arquivo e importe novamente, inclusive com o mesmo nome.

## Fórmulas

- **Faturamento por registro:** `quantidade × preço unitário`.
- **Faturamento total:** soma do faturamento dos registros filtrados.
- **Unidades vendidas:** soma das quantidades dos registros filtrados.
- **Produto mais vendido:** soma das unidades por produto, seguida da seleção do maior total. Todos os produtos empatados são exibidos.
- **Faturamento por dia:** soma do faturamento de cada data. O gráfico inclui dias intermediários sem registro com valor zero; a tabela diária lista os dias com registros.

Preços são convertidos em **centavos inteiros antes de qualquer multiplicação**. A importação rejeita valores ou somas que excedam o limite de inteiros seguros do JavaScript. Datas são comparadas como strings ISO; a apresentação usa o padrão brasileiro, sem deslocamento de fuso.

O CSV do modelo resulta em **R$ 81,00**, **5 unidades** e **Caderno**. Filtrando de `01/12/2026` até `01/12/2026`, o resultado é **R$ 51,00**, **2 unidades** e **Caneca**.

## Organização e dados

- `src/analytics.js`: parser, validação, conversão monetária e agregações.
- `src/chart.js`: gráfico SVG acessível, sem biblioteca externa.
- `src/main.js`: importação, filtros, paginação e interface.
- `tests/analytics.test.js`: oito testes de cálculos, CSV, datas, empates e limites.

Os arquivos ficam apenas na memória desta página. Recarregar descarta a análise; use o exemplo ou importe novamente. Nenhum arquivo é enviado para uma API. HTML, CSS e JavaScript com Vite; nenhuma dependência de interface em produção.

**Contato:** [victorgabrielnunes2021@outlook.com](mailto:victorgabrielnunes2021@outlook.com)
