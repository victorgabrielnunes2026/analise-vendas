export const HEADERS = ["data", "produto", "quantidade", "preco_unitario"];
export const currency = (cents) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
    cents / 100,
  );
export const brazilianDate = (iso) => iso.split("-").reverse().join("/");
export const TEMPLATE =
  "data;produto;quantidade;preco_unitario\r\n01/12/2026;Caneca;2;25,50\r\n02/12/2026;Caderno;3;10,00\r\n";
export const EXAMPLE = `data;produto;quantidade;preco_unitario
01/12/2026;Caneca;8;25,50
01/12/2026;Caderno;12;18,90
02/12/2026;Ecobag;6;35,00
02/12/2026;Caneca;10;25,50
03/12/2026;Caderno;18;18,90
03/12/2026;Garrafa térmica;4;69,90
04/12/2026;Caneca;14;25,50
04/12/2026;Ecobag;8;35,00
05/12/2026;Caderno;24;18,90
05/12/2026;Garrafa térmica;7;69,90
06/12/2026;Ecobag;12;35,00
06/12/2026;Caneca;20;25,50
07/12/2026;Caderno;28;18,90
07/12/2026;Garrafa térmica;10;69,90
08/12/2026;Caneca;16;25,50
08/12/2026;Ecobag;15;35,00
09/12/2026;Caderno;32;18,90
09/12/2026;Garrafa térmica;12;69,90
10/12/2026;Caneca;25;25,50
10/12/2026;Caderno;35;18,90
11/12/2026;Ecobag;18;35,00
11/12/2026;Garrafa térmica;14;69,90
12/12/2026;Caderno;42;18,90
12/12/2026;Caneca;30;25,50`;

export class CSVError extends Error {
  constructor(errors) {
    super(errors[0]);
    this.name = "CSVError";
    this.errors = errors;
  }
}
// RFC-style quoted fields with semicolon delimiter, BOM, CRLF and physical line numbers.
export function tokenizeCSV(input) {
  const text = input
    .replace(/^\uFEFF/, "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n");
  const rows = [];
  let cells = [],
    value = "",
    quoted = false,
    closed = false,
    line = 1,
    rowLine = 1;
  const fail = (reason) => {
    throw new CSVError([
      `Linha ${line}, coluna ${HEADERS[cells.length] || cells.length + 1}: ${reason}`,
    ]);
  };
  const flushCell = () => {
    cells.push(value.trim());
    value = "";
    closed = false;
  };
  const flushRow = () => {
    flushCell();
    if (cells.some(Boolean)) rows.push({ cells, line: rowLine });
    cells = [];
    rowLine = line + 1;
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          value += '"';
          i++;
        } else {
          quoted = false;
          closed = true;
        }
      } else {
        value += c;
        if (c === "\n") line++;
      }
    } else if (c === ";") flushCell();
    else if (c === "\n") {
      flushRow();
      line++;
    } else if (c === '"') {
      if (value.trim() || closed)
        fail("use aspas apenas para envolver o campo inteiro.");
      value = "";
      quoted = true;
    } else {
      if (closed && c.trim()) fail("há texto depois das aspas de fechamento.");
      if (!closed) value += c;
    }
  }
  if (quoted) fail("feche as aspas deste campo.");
  if (value || cells.length || closed) flushRow();
  return rows;
}
export function parseDate(value) {
  let y, m, d;
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(value))
    [d, m, y] = value.split("/").map(Number);
  else if (/^\d{4}-\d{2}-\d{2}$/.test(value))
    [y, m, d] = value.split("-").map(Number);
  else return null;
  const date = new Date(Date.UTC(y, m - 1, d));
  if (
    y < 1900 ||
    y > 2100 ||
    date.getUTCFullYear() !== y ||
    date.getUTCMonth() !== m - 1 ||
    date.getUTCDate() !== d
  )
    return null;
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}
export function parseCSV(text) {
  const rows = tokenizeCSV(text);
  if (!rows.length)
    throw new CSVError([
      "O arquivo está vazio. Use o modelo para preencher suas vendas.",
    ]);
  const header = rows[0].cells.map((value) => value.toLowerCase());
  if (
    header.length !== 4 ||
    new Set(header).size !== 4 ||
    HEADERS.some((h) => !header.includes(h))
  )
    throw new CSVError([
      `Linha ${rows[0].line}, cabeçalho: use as colunas data;produto;quantidade;preco_unitario, separadas por ponto e vírgula.`,
    ]);
  if (rows.length === 1)
    throw new CSVError([
      "Linha 2: adicione pelo menos um registro de venda abaixo do cabeçalho.",
    ]);
  if (rows.length > 20_001)
    throw new CSVError([
      "O arquivo tem mais de 20.000 registros. Divida-o em arquivos menores.",
    ]);
  const errors = [],
    records = [];
  let totalCents = 0,
    totalUnits = 0;
  for (const row of rows.slice(1)) {
    const error = (column, reason) => {
      if (errors.length < 100)
        errors.push(`Linha ${row.line}, coluna ${column}: ${reason}`);
    };
    if (row.cells.length !== 4) {
      error(
        "estrutura",
        "use exatamente quatro campos separados por ponto e vírgula.",
      );
      continue;
    }
    const data = Object.fromEntries(header.map((h, i) => [h, row.cells[i]]));
    const date = parseDate(data.data);
    if (!date)
      error(
        "data",
        "informe uma data válida entre 1900 e 2100, como 01/12/2026 ou 2026-12-01.",
      );
    const product = data.produto.normalize("NFC").replace(/\s+/g, " ").trim();
    if (!product || product.length > 120)
      error("produto", "informe o nome do produto com até 120 caracteres.");
    const quantity = Number(data.quantidade);
    if (
      !/^\d+$/.test(data.quantidade) ||
      !Number.isSafeInteger(quantity) ||
      quantity <= 0
    )
      error("quantidade", "informe um número inteiro maior que zero.");
    const validPrice = /^\d+(?:[,.]\d{1,2})?$/.test(data.preco_unitario);
    const [whole, decimals = ""] = data.preco_unitario
      .replace(",", ".")
      .split(".");
    const unitCents = validPrice
      ? Number(whole) * 100 + Number(decimals.padEnd(2, "0"))
      : NaN;
    if (!validPrice || !Number.isSafeInteger(unitCents))
      error(
        "preco_unitario",
        "informe um preço maior ou igual a zero, sem separador de milhar, como 19,90.",
      );
    const revenueCents = quantity * unitCents;
    if (
      Number.isSafeInteger(quantity) &&
      quantity > 0 &&
      Number.isSafeInteger(unitCents) &&
      (!Number.isSafeInteger(revenueCents) ||
        !Number.isSafeInteger(totalCents + revenueCents) ||
        !Number.isSafeInteger(totalUnits + quantity))
    )
      error(
        "quantidade/preco_unitario",
        "o valor é grande demais para calcular com precisão. Reduza os valores ou divida o arquivo.",
      );
    if (Number.isSafeInteger(revenueCents)) totalCents += revenueCents;
    if (Number.isSafeInteger(quantity)) totalUnits += quantity;
    records.push({
      line: row.line,
      date,
      product,
      quantity,
      unitCents,
      revenueCents,
    });
  }
  if (errors.length) throw new CSVError(errors);
  return records;
}
export function analyze(records, start = "", end = "") {
  if ((start && !parseDate(start)) || (end && !parseDate(end)))
    throw new Error("Informe datas válidas para o período.");
  if (start && end && start > end)
    throw new Error("A data inicial deve ser anterior ou igual à data final.");
  const filtered = records
    .filter((r) => (!start || r.date >= start) && (!end || r.date <= end))
    .sort((a, b) => a.date.localeCompare(b.date) || a.line - b.line);
  const products = new Map(),
    daily = new Map();
  let revenueCents = 0,
    units = 0;
  for (const record of filtered) {
    revenueCents += record.revenueCents;
    units += record.quantity;
    // Case-insensitive names denote the same product; retain the first display name.
    const key = record.product.toLocaleLowerCase("pt-BR");
    const product = products.get(key) || { name: record.product, units: 0 };
    product.units += record.quantity;
    products.set(key, product);
    daily.set(record.date, (daily.get(record.date) || 0) + record.revenueCents);
  }
  const bestUnits = Math.max(
    0,
    ...Array.from(products.values(), (p) => p.units),
  );
  const winners = Array.from(products.values()).filter(
    (p) => p.units === bestUnits,
  );
  return {
    records: filtered,
    revenueCents,
    units,
    winners,
    bestUnits,
    daily: Array.from(daily, ([date, cents]) => ({ date, cents })),
  };
}
export function continuousDaily(daily) {
  if (!daily.length) return [];
  const map = new Map(daily.map((d) => [d.date, d.cents]));
  const result = [],
    cursor = new Date(`${daily[0].date}T00:00:00Z`);
  const last = daily.at(-1).date;
  while (cursor.toISOString().slice(0, 10) <= last) {
    const date = cursor.toISOString().slice(0, 10);
    result.push({ date, cents: map.get(date) || 0 });
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return result;
}
