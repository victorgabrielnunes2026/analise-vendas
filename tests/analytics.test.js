import test from "node:test";
import assert from "node:assert/strict";
import {
  parseCSV,
  analyze,
  parseDate,
  continuousDaily,
  TEMPLATE,
  EXAMPLE,
} from "../src/analytics.js";
const header = "data;produto;quantidade;preco_unitario\n";

test("caso solicitado: R$ 81,00, 5 unidades e Caderno; filtro resulta em R$ 51,00 e Caneca", () => {
  const records = parseCSV(TEMPLATE);
  const all = analyze(records);
  assert.equal(all.revenueCents, 8100);
  assert.equal(all.units, 5);
  assert.deepEqual(all.winners, [{ name: "Caderno", units: 3 }]);
  assert.deepEqual(all.daily, [
    { date: "2026-12-01", cents: 5100 },
    { date: "2026-12-02", cents: 3000 },
  ]);
  const first = analyze(records, "2026-12-01", "2026-12-01");
  assert.equal(first.revenueCents, 5100);
  assert.equal(first.units, 2);
  assert.deepEqual(first.winners, [{ name: "Caneca", units: 2 }]);
  assert.equal(first.records.length, 1);
});
test("soma unidades por produto, agrupa nomes sem diferença de caixa e mantém todos os empates", () => {
  const result = analyze(
    parseCSV(
      header +
        "01/12/2026;Caneca;2;25,50\n01/12/2026;caneca;1;25,50\n02/12/2026;Caderno;3;10,00",
    ),
  );
  assert.deepEqual(result.winners, [
    { name: "Caneca", units: 3 },
    { name: "Caderno", units: 3 },
  ]);
});
test("validação informa linha física, coluna e motivo", () => {
  assert.throws(
    () =>
      parseCSV(
        header +
          "01/12/2026;Caneca;2;25,50\n02/12/2026;Caderno;3;10,00\n03/12/2026;Lápis;1,5;4,00",
      ),
    {
      message:
        "Linha 4, coluna quantidade: informe um número inteiro maior que zero.",
    },
  );
  for (const quantity of ["-2", "0", "1.2", "1e2", ""])
    assert.throws(() =>
      parseCSV(header + `01/12/2026;Caneca;${quantity};25,50`),
    );
  for (const price of ["-1", "1.234,56", "NaN", "19,999", ""])
    assert.throws(() => parseCSV(header + `01/12/2026;Caneca;1;${price}`));
});
test("datas reais, anos bissextos e formato ISO sem deslocamento de fuso", () => {
  assert.equal(parseDate("29/02/2024"), "2024-02-29");
  assert.equal(parseDate("29/02/2026"), null);
  assert.equal(parseDate("31/04/2026"), null);
  assert.equal(parseDate("2026-12-01"), "2026-12-01");
  assert.equal(parseDate("01/01/0099"), null);
});
test("lê BOM, CRLF, aspas escapadas, separador dentro do nome e quebra de linha em campo", () => {
  const parsed = parseCSV(
    '\uFEFFdata;produto;quantidade;preco_unitario\r\n01/12/2026;"Caneca; edição ""azul""";2;25,50\r\n02/12/2026;"Caderno\r\nespecial";3;10.00\r\n',
  );
  assert.equal(parsed[0].product, 'Caneca; edição "azul"');
  assert.equal(parsed[1].product, "Caderno especial");
  assert.equal(parsed[1].line, 3);
  assert.throws(
    () => parseCSV(header + '01/12/2026;"Caneca;2;25,50'),
    /feche as aspas/,
  );
  assert.throws(
    () => parseCSV(header + '01/12/2026;"Caneca"lixo;2;25,50'),
    /depois das aspas/,
  );
});
test("centavos exatos, intervalo inclusivo, período vazio e período invertido", () => {
  const records = parseCSV(
    header + "01/12/2026;Produto;3;0,10\n03/12/2026;Produto;1;0,20",
  );
  assert.equal(analyze(records).revenueCents, 50);
  assert.equal(analyze(records, "2026-12-01", "2026-12-01").units, 3);
  assert.deepEqual(analyze(records, "2027-01-01").winners, []);
  assert.throws(() => analyze(records, "2026-12-03", "2026-12-01"));
  assert.deepEqual(continuousDaily(analyze(records).daily), [
    { date: "2026-12-01", cents: 30 },
    { date: "2026-12-02", cents: 0 },
    { date: "2026-12-03", cents: 20 },
  ]);
});
test("cabeçalho, arquivo vazio, quantidade de campos e limites numéricos", () => {
  for (const csv of [
    "",
    header,
    "data,produto,quantidade,preco_unitario\n1,2,3,4",
    header + "01/12/2026;Produto;1",
    header + "01/12/2026;Produto;9007199254740991;100,00",
  ])
    assert.throws(() => parseCSV(csv));
  assert.equal(
    parseCSV(
      "produto;data;preco_unitario;quantidade\nCaneca;01/12/2026;25,50;2",
    )[0].revenueCents,
    5100,
  );
});
test("conjunto de demonstração tem dados válidos e soma verificável", () => {
  const records = parseCSV(EXAMPLE),
    result = analyze(records);
  assert.equal(records.length, 24);
  assert.equal(
    result.revenueCents,
    records.reduce((sum, r) => sum + r.revenueCents, 0),
  );
  assert.equal(result.winners[0].name, "Caderno");
});
