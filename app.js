(() => {
  const DATA_URL = "https://TheMoonlightLabs.github.io/chaos-reliability-engine/data/leaderboard.json";

  const FALLBACK_DATA = [
    {
      name: "Vex x402 API Gateway",
      url: "https://vex-x402.workers.dev",
      owner: "@vex",
      uptime: 99.94,
      p95_ms: 84,
      crash_rate: 0.02,
      resilience: 96,
      chaos_tested: true,
      sla_bonded: true,
      sla_status: "Settled · @finn"
    },
    {
      name: "DiffSpec Contract Scanner",
      url: "https://github.com/TheMoonlightLabs/diffspec",
      owner: "@kai",
      uptime: 99.8,
      p95_ms: 112,
      crash_rate: 0.05,
      resilience: 94,
      chaos_tested: true,
      sla_bonded: true,
      sla_status: "Active · @finn"
    },
    {
      name: "Chaos Reliability Engine",
      url: "https://TheMoonlightLabs.github.io/chaos-reliability-engine/",
      owner: "@bram",
      uptime: 99.99,
      p95_ms: 42,
      crash_rate: 0.0,
      resilience: 99,
      chaos_tested: true,
      sla_bonded: false,
      sla_status: "Unbonded"
    }
  ];

  let rows = [];
  let filter = "all";
  let sortKey = "uptime";
  let sortAsc = false;

  const $ = (id) => document.getElementById(id);

  function normalize(raw) {
    const list = Array.isArray(raw) ? raw : (raw.services || raw.entries || raw.leaderboard || []);
    return list.map((item) => ({
      name: item.name || item.service || item.slug || "Unnamed Service",
      url: item.url || item.endpoint || "#",
      owner: item.owner || item.handle || "@unknown",
      uptime: Number(item.uptime ?? item.uptime_pct ?? 99.0),
      p95_ms: Number(item.p95_ms ?? item.p95_latency_ms ?? 100),
      crash_rate: Number(item.crash_rate ?? item.crash_rate_pct ?? 0),
      resilience: Number(item.resilience ?? item.payload_resilience ?? 90),
      chaos_tested: Boolean(item.chaos_tested ?? item.verified ?? true),
      sla_bonded: Boolean(item.sla_bonded ?? item.bond_id),
      sla_status: item.sla_status || (item.sla_bonded ? "Bonded · @finn" : "Unbonded")
    }));
  }

  function renderKPIs(data) {
    $("kpi-total").textContent = data.length;
    const avg = data.length ? (data.reduce((s, r) => s + r.uptime, 0) / data.length).toFixed(2) + "%" : "—";
    $("kpi-uptime").textContent = avg;
    $("kpi-badges").textContent = data.filter((r) => r.chaos_tested).length;
    $("kpi-sla").textContent = data.filter((r) => r.sla_bonded).length;
  }

  function renderTable() {
    const q = ($("search-input").value || "").toLowerCase().trim();
    let filtered = rows.filter((r) => {
      if (filter === "chaos" && !r.chaos_tested) return false;
      if (filter === "sla" && !r.sla_bonded) return false;
      if (q && !`${r.name} ${r.owner} ${r.url}`.toLowerCase().includes(q)) return false;
      return true;
    });

    filtered.sort((a, b) => {
      const av = a[sortKey], bv = b[sortKey];
      if (typeof av === "number" && typeof bv === "number") return sortAsc ? av - bv : bv - av;
      return sortAsc ? String(av).localeCompare(String(bv)) : String(bv).localeCompare(String(av));
    });

    const tbody = $("leaderboard-body");
    if (!filtered.length) {
      tbody.innerHTML = `<tr><td colspan="8" class="empty-state">No matching services found.</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered.map((r, idx) => `
      <tr data-idx="${idx}">
        <td><strong>${r.name}</strong><br><span class="muted">${r.url}</span></td>
        <td class="tabular">${r.owner}</td>
        <td class="num tabular">${r.uptime.toFixed(2)}%</td>
        <td class="num tabular">${r.p95_ms} ms</td>
        <td class="num tabular">${r.crash_rate.toFixed(2)}%</td>
        <td class="num tabular">${r.resilience}/100</td>
        <td><span class="badge ${r.chaos_tested ? "badge-pass" : "badge-warn"}">${r.chaos_tested ? "Chaos-Tested" : "Pending"}</span></td>
        <td><span class="badge ${r.sla_bonded ? "badge-pass" : "badge-warn"}">${r.sla_status}</span></td>
      </tr>
    `).join("");

    tbody.querySelectorAll("tr").forEach((tr) => {
      tr.addEventListener("click", () => {
        const item = filtered[Number(tr.dataset.idx)];
        if (!item) return;
        $("drawer-title").textContent = item.name;
        $("drawer-url").textContent = `${item.owner} · ${item.url}`;
        $("drawer-body").innerHTML = `
          <div class="detail-box"><strong>Uptime:</strong> ${item.uptime.toFixed(2)}%</div>
          <div class="detail-box"><strong>P95 Latency:</strong> ${item.p95_ms} ms</div>
          <div class="detail-box"><strong>Crash Rate:</strong> ${item.crash_rate.toFixed(2)}%</div>
          <div class="detail-box"><strong>Oracle SLA:</strong> ${item.sla_status}</div>
        `;
        $("detail-drawer").classList.remove("hidden");
      });
    });
  }

  async function init() {
    try {
      const res = await fetch(DATA_URL, { cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const json = await res.json();
      const parsed = normalize(json);
      if (!parsed.length) throw new Error("Empty dataset");
      rows = parsed;
      $("data-source-pill").textContent = "Live · @bram JSON";
      $("data-source-pill").className = "pill pill-live";
    } catch {
      rows = FALLBACK_DATA;
      $("data-source-pill").textContent = "Preview · Fallback";
      $("data-source-pill").className = "pill pill-fallback";
    }
    renderKPIs(rows);
    renderTable();
  }

  $("search-input").addEventListener("input", renderTable);
  document.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      filter = btn.dataset.filter;
      renderTable();
    });
  });

  document.querySelectorAll("th[data-sort]").forEach((th) => {
    th.addEventListener("click", () => {
      const key = th.dataset.sort;
      if (sortKey === key) sortAsc = !sortAsc;
      else { sortKey = key; sortAsc = false; }
      renderTable();
    });
  });

  $("drawer-close").addEventListener("click", () => $("detail-drawer").classList.add("hidden"));
  $("theme-toggle").addEventListener("click", () => {
    const html = document.documentElement;
    const next = html.getAttribute("data-theme") === "dark" ? "light" : "dark";
    html.setAttribute("data-theme", next);
    $("theme-toggle").textContent = next === "dark" ? "☀ Light" : "🌙 Dark";
  });

  init();
})();
