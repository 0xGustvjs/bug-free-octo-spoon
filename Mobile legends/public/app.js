let allCards = [];

// Navegação entre abas
document.querySelectorAll(".tab-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn, .tab-content").forEach(el => el.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(btn.dataset.tab).classList.add("active");

    if (btn.dataset.tab === "cards-tab" && allCards.length === 0) {
      loadCards();
    }
  });
});

// Buscar Jogador
const searchBtn = document.getElementById("search-btn");
const tagInput = document.getElementById("tag-input");

searchBtn.addEventListener("click", () => searchPlayer(tagInput.value));
tagInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") searchPlayer(tagInput.value);
});

async function searchPlayer(rawTag) {
  const tag = rawTag.trim().replace(/^#/, "").toUpperCase();
  if (!tag) return;

  const loading = document.getElementById("player-loading");
  const errorBox = document.getElementById("player-error");
  const resultBox = document.getElementById("player-result");

  loading.classList.remove("hidden");
  errorBox.classList.add("hidden");
  resultBox.classList.add("hidden");

  try {
    // Busca perfil e batalhas em paralelo
    const [playerRes, battlesRes] = await Promise.all([
      fetch(`/api/arena?path=/player/${encodeURIComponent(tag)}`),
      fetch(`/api/arena?path=/player/${encodeURIComponent(tag)}/battlelog`)
    ]);

    if (!playerRes.ok) throw new Error("Jogador não encontrado ou TAG inválida.");

    const player = await playerRes.json();
    const battles = battlesRes.ok ? await battlesRes.json() : [];

    renderPlayer(player, Array.isArray(battles) ? battles : (battles.items || []));
  } catch (err) {
    errorBox.textContent = err.message;
    errorBox.classList.remove("hidden");
  } finally {
    loading.classList.add("hidden");
  }
}

function renderPlayer(p, battles) {
  const resultBox = document.getElementById("player-result");
  const winRate = (p.wins + p.losses) > 0
    ? ((p.wins / (p.wins + p.losses)) * 100).toFixed(1) + "%"
    : "N/A";

  const deckHtml = (p.currentDeck || []).map(card => `
    <div class="deck-card">
      <img src="${card.iconUrls?.medium || ''}" alt="${card.name}" loading="lazy" />
      <span>Nív. ${card.level || '?'}</span>
    </div>
  `).join("");

  const battlesHtml = battles.slice(0, 10).map(b => {
    const team = b.team?.[0] || {};
    const opp = b.opponent?.[0] || {};
    const won = (team.crowns || 0) > (opp.crowns || 0);
    const statusClass = (team.crowns === opp.crowns) ? "" : (won ? "win" : "loss");

    return `
      <div class="battle-item ${statusClass}">
        <div>
          <strong>${b.gameMode?.name || b.type || "Batalha"}</strong>
          <div class="player-tag">vs ${opp.name || "Oponente"} (${opp.tag || ""})</div>
        </div>
        <div class="battle-score">${team.crowns ?? 0} - ${opp.crowns ?? 0} 👑</div>
      </div>
    `;
  }).join("");

  resultBox.innerHTML = `
    <div class="player-header">
      <div class="player-title">
        <h1>${p.name}</h1>
        <div class="player-tag">${p.tag} • ${p.clan ? p.clan.name : "Sem Clã"}</div>
      </div>
      <div>
        <div class="stat-label">Arena Atual</div>
        <strong>${p.arena?.name || "N/A"}</strong>
      </div>
    </div>

    <div class="stats-grid">
      <div class="stat-card"><div class="stat-label">Troféus</div><div class="stat-value">🏆 ${p.trophies ?? 0}</div></div>
      <div class="stat-card"><div class="stat-label">Recorde</div><div class="stat-value">⭐ ${p.bestTrophies ?? 0}</div></div>
      <div class="stat-card"><div class="stat-label">Vitórias</div><div class="stat-value">${p.wins ?? 0}</div></div>
      <div class="stat-card"><div class="stat-label">Win Rate</div><div class="stat-value">${winRate}</div></div>
    </div>

    ${deckHtml ? `<h2 class="section-title">Deck Atual</h2><div class="deck-grid">${deckHtml}</div>` : ""}

    <h2 class="section-title">Últimas Batalhas</h2>
    <div class="battle-list">${battlesHtml || "<p class='player-tag'>Nenhuma batalha recente encontrada.</p>"}</div>
  `;

  resultBox.classList.remove("hidden");
}

// Catálogo de Cartas
async function loadCards() {
  const loading = document.getElementById("cards-loading");
  loading.classList.remove("hidden");

  try {
    const res = await fetch("/api/arena?path=/cards");
    const data = await res.json();
    allCards = Array.isArray(data) ? data : (data.items || []);
    renderCards(allCards);
  } catch (err) {
    document.getElementById("cards-grid").innerHTML = "<p class='status-msg error'>Erro ao carregar cartas.</p>";
  } finally {
    loading.classList.add("hidden");
  }
}

function renderCards(cards) {
  const grid = document.getElementById("cards-grid");
  grid.innerHTML = cards.map(c => `
    <div class="card-item">
      <img src="${c.iconUrls?.medium || ''}" alt="${c.name}" loading="lazy" />
      <div class="card-name">${c.name}</div>
      <div class="card-meta">Elixir: ${c.elixirCost ?? "?"} • ${c.rarity || ""}</div>
    </div>
  `).join("");
}

// Filtros do Catálogo
document.getElementById("card-search").addEventListener("input", filterCards);
document.getElementById("rarity-filter").addEventListener("change", filterCards);

function filterCards() {
  const term = document.getElementById("card-search").value.toLowerCase();
  const rarity = document.getElementById("rarity-filter").value.toLowerCase();

  const filtered = allCards.filter(c => {
    const matchesName = c.name.toLowerCase().includes(term);
    const matchesRarity = rarity === "all" || (c.rarity && c.rarity.toLowerCase() === rarity);
    return matchesName && matchesRarity;
  });

  renderCards(filtered);
}