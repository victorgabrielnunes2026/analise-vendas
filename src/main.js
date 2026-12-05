import "./styles.css";
import "./app.css";
import { icon, shell, escapeHTML as esc, toast } from "./ui.js";
import {
  parseCSV,
  analyze,
  currency,
  brazilianDate,
  EXAMPLE,
  TEMPLATE,
} from "./analytics.js";
import { renderChart } from "./chart.js";

let records = [],
  source = "",
  result = analyze([]),
  page = 1;
let importSequence = 0;
const PAGE_SIZE = 20;
const number = (n) => n.toLocaleString("pt-BR");
document.querySelector("#app").innerHTML = shell({
  name: "Dados que contam.",
  section: "Análise de vendas",
  subtitle:
    "Uma planilha, três respostas. Encontre o que importa nos seus dados.",
  kind: "chart",
  content: `
  <div class="page-heading"><div><p class="eyebrow">DADOS / INTELIGÊNCIA DE VENDAS</p><h1>Analisador de Vendas</h1><p>Transforme sua planilha em decisões mais claras.</p></div><div class="heading-actions"><button id="import-csv">${icon("upload", 17)}Importar meu CSV</button><button id="use-example" class="primary">${icon("chart", 18)}Usar dados de exemplo</button></div></div>
  <input type="file" id="csv-file" accept=".csv,text/csv" hidden />
  <section class="welcome" id="welcome"><div><span class="eyebrow">EXPLORE EM POUCOS SEGUNDOS</span><h2>Menos linhas.<br>Mais respostas.</h2><p>Descubra quanto vendeu, qual produto lidera<br class="desktop-br"> e como o faturamento evoluiu.</p><div class="welcome-tags"><span>${icon("check", 14)}Sem cadastro</span><span>${icon("shield", 14)}Processamento local</span></div></div><div class="welcome-art" aria-hidden="true"><div class="art-label">DA PLANILHA À VISÃO GERAL</div><div class="art-bars"><span style="--bar:34%"></span><span style="--bar:53%"></span><span style="--bar:44%"></span><span style="--bar:68%"></span><span style="--bar:59%"></span><span style="--bar:85%"></span><span style="--bar:100%"></span></div></div></section>
  <div class="dataset-strip"><div class="dataset-name">${icon("file", 20)}<div><strong id="source-name">Nenhum conjunto carregado</strong><small id="source-info">Use os exemplos ou importe um CSV de até 5 MB.</small></div></div><button class="ghost" id="download-template">${icon("file", 16)}Baixar modelo CSV</button></div>
  <div id="import-errors" class="import-errors" role="alert" hidden></div>
  <section class="stats sales-stats" aria-label="Indicadores do período"><article class="stat featured"><span class="stat-icon">${icon("money", 21)}</span><p class="stat-label">Faturamento total</p><div id="revenue" class="stat-value">—</div><p id="revenue-note" class="stat-note">Quantidade × preço unitário</p></article><article class="stat"><span class="stat-icon blue">${icon("box", 21)}</span><p class="stat-label">Unidades vendidas</p><div id="units" class="stat-value">—</div><p id="units-note" class="stat-note">Soma das quantidades</p></article><article class="stat"><span class="stat-icon amber">${icon("trophy", 21)}</span><p id="winner-label" class="stat-label">Produto mais vendido</p><div id="winner" class="stat-value product-value">—</div><p id="winner-note" class="stat-note">Maior número de unidades</p></article></section>
  <section class="panel chart-panel" aria-labelledby="chart-title"><div class="panel-heading"><div><h2 id="chart-title">Evolução do faturamento</h2><p id="period-caption">Uma visão diária das suas vendas.</p></div><span class="chart-legend"><span></span>Faturamento</span></div>
    <form id="period-form" class="period-form"><span class="filter-label">Período</span><label>De<input type="date" id="start-date" aria-label="Data inicial" disabled /></label><label>Até<input type="date" id="end-date" aria-label="Data final" disabled /></label><button type="button" id="clear-period" class="ghost" disabled>Todo o período</button><span id="filter-feedback" role="status"></span></form>
    <p id="period-error" class="period-error" role="alert" hidden></p><div id="chart" class="chart"><div class="chart-empty">${icon("chart", 40)}<h3>Seu próximo insight começa aqui</h3><p>Clique em “Usar dados de exemplo” para explorar uma análise completa.</p></div></div>
    <details class="daily-details" id="daily-details" hidden><summary>Ver valores por dia</summary><div class="table-scroll"><table><caption class="sr-only">Faturamento diário no período filtrado</caption><thead><tr><th scope="col">Data</th><th scope="col" class="numeric">Faturamento</th></tr></thead><tbody id="daily-table"></tbody></table></div></details></section>
  <section class="panel records-panel" aria-labelledby="records-title"><div class="panel-heading"><div><h2 id="records-title">Registros de vendas <span class="pill" id="records-count">0</span></h2><p>Os dados que compõem os indicadores acima.</p></div><span class="pill">BRL · R$</span></div><div class="table-scroll" tabindex="0" role="region" aria-label="Tabela de registros de vendas"><table><caption class="sr-only">Registros do período selecionado, ordenados por data</caption><thead><tr><th scope="col">Data</th><th scope="col">Produto</th><th scope="col" class="numeric">Quantidade</th><th scope="col" class="numeric">Preço unitário</th><th scope="col" class="numeric">Faturamento</th></tr></thead><tbody id="records-table"></tbody></table></div><div id="table-empty" class="empty"><p>Seus registros aparecerão aqui após carregar os dados.</p></div><div class="table-bottom"><span id="table-summary">Nenhum registro carregado</span><div class="pagination" id="pagination" hidden><button id="previous-page" aria-label="Página anterior">Anterior</button><span id="page-info"></span><button id="next-page" aria-label="Próxima página">Próxima</button></div><strong id="table-total"></strong></div></section>
  <div class="help-strip">${icon("shield", 17)}<span>Seu arquivo é processado apenas neste navegador. Nenhum dado é enviado a um servidor.</span></div>`,
});

function showErrors(errors) {
  const node = document.querySelector("#import-errors");
  node.hidden = !errors.length;
  if (!errors.length) {
    node.replaceChildren();
    return;
  }
  node.innerHTML = `<div>${icon("info", 20)}<h2>Não foi possível importar o arquivo</h2></div><p>Corrija os campos abaixo, salve o CSV e clique em “Importar meu CSV” novamente.${source ? " A análise anterior foi mantida." : ""}</p><ul>${errors.map((e) => `<li>${esc(e)}</li>`).join("")}</ul>${errors.length >= 100 ? "<p>Exibindo os primeiros 100 erros.</p>" : ""}`;
}
function loadDataset(text, name, isExample = false) {
  const parsed = parseCSV(text); // Replace the previous analysis only after full validation.
  records = parsed;
  source = name;
  page = 1;
  document.querySelector("#source-name").textContent = name;
  const dates = records.map((r) => r.date).sort();
  document.querySelector("#source-info").textContent =
    `${number(records.length)} registros · ${brazilianDate(dates[0])} a ${brazilianDate(dates.at(-1))}${isExample ? " · dados fictícios" : ""}`;
  document.querySelector("#welcome").hidden = true;
  for (const id of ["start-date", "end-date"]) {
    const node = document.querySelector(`#${id}`);
    node.disabled = false;
    node.value = "";
    node.min = "1900-01-01";
    node.max = "2100-12-31";
  }
  document.querySelector("#clear-period").disabled = false;
  showErrors([]);
  updateAnalysis();
  toast(
    isExample
      ? "Exemplo carregado. Explore os indicadores e filtre o período."
      : "CSV importado. Sua análise está pronta.",
  );
}
function updateAnalysis() {
  const start = document.querySelector("#start-date").value,
    end = document.querySelector("#end-date").value;
  const error = document.querySelector("#period-error");
  try {
    result = analyze(records, start, end);
    error.hidden = true;
  } catch (e) {
    error.textContent = `${e.message} A análise anterior foi mantida.`;
    error.hidden = false;
    return;
  }
  page = 1;
  document.querySelector("#revenue").textContent = currency(
    result.revenueCents,
  );
  document.querySelector("#units").textContent = number(result.units);
  document.querySelector("#winner-label").textContent =
    result.winners.length > 1
      ? "Produtos mais vendidos · empate"
      : "Produto mais vendido";
  document.querySelector("#winner").textContent = result.winners.length
    ? result.winners.map((p) => p.name).join(" / ")
    : "Sem vendas";
  document.querySelector("#winner-note").textContent = result.winners.length
    ? `${number(result.bestUnits)} unidades${result.winners.length > 1 ? " por produto" : " no período"}`
    : "Nenhum registro no período";
  document.querySelector("#revenue-note").textContent =
    `${number(result.records.length)} registros no período`;
  document.querySelector("#units-note").textContent =
    "Soma das quantidades no período";
  document.querySelector("#period-caption").textContent =
    start || end
      ? `${start ? brazilianDate(start) : "Início dos dados"} a ${end ? brazilianDate(end) : "fim dos dados"}`
      : `${brazilianDate(records.map((r) => r.date).sort()[0])} a ${brazilianDate(
          records
            .map((r) => r.date)
            .sort()
            .at(-1),
        )} · todo o período`;
  document.querySelector("#filter-feedback").textContent =
    `${number(result.records.length)} registros`;
  renderChart(document.querySelector("#chart"), result.daily);
  document.querySelector("#daily-details").hidden = !result.daily.length;
  document.querySelector("#daily-table").innerHTML = result.daily
    .map(
      (d) =>
        `<tr><td>${brazilianDate(d.date)}</td><td class="numeric">${currency(d.cents)}</td></tr>`,
    )
    .join("");
  renderTable();
}
function renderTable() {
  const total = result.records.length;
  const visible = result.records.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE,
  );
  document.querySelector("#records-count").textContent = number(total);
  document.querySelector("#records-table").innerHTML = visible
    .map(
      (r) =>
        `<tr><td class="date-cell">${brazilianDate(r.date)}</td><td class="product-cell">${esc(r.product)}</td><td class="numeric">${number(r.quantity)}</td><td class="numeric">${currency(r.unitCents)}</td><td class="numeric revenue-cell">${currency(r.revenueCents)}</td></tr>`,
    )
    .join("");
  document.querySelector("#table-empty").hidden = total > 0;
  if (!total)
    document.querySelector("#table-empty").innerHTML =
      "<h3>Nenhuma venda neste período</h3><p>Altere as datas ou use “Todo o período”.</p>";
  document.querySelector("#table-summary").textContent = total
    ? `Exibindo ${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, total)} de ${number(total)} registros`
    : "0 registros no período";
  document.querySelector("#table-total").textContent =
    `Total do período: ${currency(result.revenueCents)}`;
  document.querySelector("#pagination").hidden = total <= PAGE_SIZE;
  document.querySelector("#page-info").textContent =
    `${page} / ${Math.ceil(total / PAGE_SIZE)}`;
  document.querySelector("#previous-page").disabled = page === 1;
  document.querySelector("#next-page").disabled = page * PAGE_SIZE >= total;
}
document.querySelector("#use-example").addEventListener("click", () => {
  importSequence++;
  document.querySelector("#import-csv").disabled = false;
  loadDataset(EXAMPLE, "Loja Aurora · dezembro de 2026", true);
});
document
  .querySelector("#import-csv")
  .addEventListener("click", () => document.querySelector("#csv-file").click());
document
  .querySelector("#csv-file")
  .addEventListener("change", async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    const sequence = ++importSequence;
    const button = document.querySelector("#import-csv");
    button.disabled = true;
    try {
      if (file.size > 5 * 1024 * 1024)
        throw new Error(
          "O arquivo excede 5 MB. Divida a planilha em arquivos menores.",
        );
      const text = new TextDecoder("utf-8", { fatal: true }).decode(
        await file.arrayBuffer(),
      );
      if (sequence !== importSequence) return;
      loadDataset(text, file.name);
    } catch (error) {
      if (sequence === importSequence)
        showErrors(
          error.errors || [
            error instanceof TypeError
              ? "Salve o CSV com codificação UTF-8 e tente novamente."
              : error.message,
          ],
        );
    } finally {
      if (sequence === importSequence) button.disabled = false;
      event.target.value = "";
    }
  });
document.querySelector("#download-template").addEventListener("click", () => {
  const url = URL.createObjectURL(
    new Blob(["\uFEFF", TEMPLATE], { type: "text/csv;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "modelo-vendas.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
for (const id of ["start-date", "end-date"])
  document.querySelector(`#${id}`).addEventListener("change", updateAnalysis);
document
  .querySelector("#period-form")
  .addEventListener("submit", (event) => event.preventDefault());
document.querySelector("#clear-period").addEventListener("click", () => {
  document.querySelector("#start-date").value = "";
  document.querySelector("#end-date").value = "";
  updateAnalysis();
});
document.querySelector("#previous-page").addEventListener("click", () => {
  if (page > 1) {
    page--;
    renderTable();
  }
});
document.querySelector("#next-page").addEventListener("click", () => {
  if (page * PAGE_SIZE < result.records.length) {
    page++;
    renderTable();
  }
});
