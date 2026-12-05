import { currency, brazilianDate, continuousDaily } from "./analytics.js";
export function renderChart(container, daily) {
  if (!daily.length) {
    container.innerHTML =
      '<div class="chart-empty"><p>Nenhuma venda neste período.</p><small>Escolha outro intervalo para visualizar o faturamento.</small></div>';
    return;
  }
  const data = continuousDaily(daily);
  const w = 940,
    h = 265,
    left = 85,
    right = 25,
    top = 20,
    bottom = 42;
  const max =
    data.reduce((highest, day) => Math.max(highest, day.cents), 100) * 1.15;
  const x = (i) =>
    data.length === 1
      ? (w + left - right) / 2
      : left + (i / (data.length - 1)) * (w - left - right);
  const y = (cents) => h - bottom - (cents / max) * (h - top - bottom);
  const points = data.map(
    (d, i) => `${x(i).toFixed(2)},${y(d.cents).toFixed(2)}`,
  );
  const line = `M${points.join(" L")}`;
  const area = `${line} L${x(data.length - 1)},${h - bottom} L${x(0)},${h - bottom} Z`;
  const grid = Array.from({ length: 5 }, (_, i) => {
    const value = (max * i) / 4;
    return `<g><line x1="${left}" x2="${w - right}" y1="${y(value)}" y2="${y(value)}" stroke="#e6edef" stroke-dasharray="4 5"/><text x="${left - 14}" y="${y(value) + 4}" text-anchor="end" fill="#71848e" font-size="12">${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0, notation: value >= 100_000_000 ? "compact" : "standard" }).format(value / 100)}</text></g>`;
  }).join("");
  const indices = [
    ...new Set(
      Array.from({ length: Math.min(6, data.length) }, (_, i) =>
        Math.round(
          (i * (data.length - 1)) / Math.max(1, Math.min(6, data.length) - 1),
        ),
      ),
    ),
  ];
  container.innerHTML = `<div class="chart-unit">Faturamento em reais (R$)</div><div class="chart-scroll"><svg class="revenue-chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="Faturamento diário. Use as setas do teclado para explorar os valores; a tabela por dia está abaixo." tabindex="0"><defs><linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#2ba58b" stop-opacity=".24"/><stop offset="100%" stop-color="#2ba58b" stop-opacity=".015"/></linearGradient></defs>${grid}<path d="${area}" fill="url(#area)"/><path d="${line}" fill="none" stroke="#098775" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${data.length <= 32 ? data.map((d, i) => `<circle cx="${x(i)}" cy="${y(d.cents)}" r="4" fill="#fff" stroke="#098775" stroke-width="2"/>`).join("") : ""}${indices.map((i) => `<text x="${x(i)}" y="${h - 12}" text-anchor="middle" fill="#71848e" font-size="12">${brazilianDate(data[i].date).slice(0, 5)}</text>`).join("")}<line id="chart-marker" y1="${top}" y2="${h - bottom}" stroke="#147a6b" stroke-dasharray="3 4" visibility="hidden"/><circle id="chart-dot" r="6" fill="#0a8875" stroke="white" stroke-width="3" visibility="hidden"/></svg></div><div class="chart-reading" role="status" aria-live="polite">Passe o cursor sobre o gráfico ou use as setas do teclado para explorar.</div>`;
  const svg = container.querySelector("svg");
  let active = 0;
  const show = (index) => {
    active = Math.max(0, Math.min(data.length - 1, index));
    const d = data[active],
      marker = container.querySelector("#chart-marker"),
      dot = container.querySelector("#chart-dot");
    marker.setAttribute("x1", x(active));
    marker.setAttribute("x2", x(active));
    marker.setAttribute("visibility", "visible");
    dot.setAttribute("cx", x(active));
    dot.setAttribute("cy", y(d.cents));
    dot.setAttribute("visibility", "visible");
    container.querySelector(".chart-reading").textContent =
      `${brazilianDate(d.date)} · ${currency(d.cents)}`;
  };
  svg.addEventListener("pointermove", (event) => {
    const box = svg.getBoundingClientRect();
    const px = ((event.clientX - box.left) / box.width) * w;
    show(Math.round(((px - left) / (w - left - right)) * (data.length - 1)));
  });
  svg.addEventListener("focus", () => show(active));
  svg.addEventListener("keydown", (event) => {
    if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) {
      event.preventDefault();
      show(
        event.key === "Home"
          ? 0
          : event.key === "End"
            ? data.length - 1
            : active + (event.key === "ArrowRight" ? 1 : -1),
      );
    }
  });
}
