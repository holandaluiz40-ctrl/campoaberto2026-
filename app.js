(() => {
  const STORAGE_KEY = "campoaberto_favorites_v1";

  const state = {
    league: "all",
    category: "Todas",
    search: "",
    onlyFavs: false,
    standingsLeague: "brasileirao",
    tzOffset: -3,
    lang: "pt-BR",
    favorites: loadFavorites()
  };

  function loadFavorites() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return Array.isArray(saved) ? saved : ["PAL", "RMA"];
    } catch {
      return ["PAL", "RMA"];
    }
  }

  function saveFavorites() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.favorites));
    updateFavBadge();
  }

  function toggleFavorite(teamCode) {
    if (state.favorites.includes(teamCode)) {
      state.favorites = state.favorites.filter((c) => c !== teamCode);
    } else {
      state.favorites.push(teamCode);
    }
    saveFavorites();
    renderAll();
  }

  function isFavTeam(code) {
    return state.favorites.includes(code);
  }

  function renderCrest(code, size = 20) {
    const t = TEAMS[code] || { code, primary: "#10B981", secondary: "#131A22" };
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 28 28" aria-hidden="true" style="flex-shrink:0">
        <path d="M14 2L24 6V14C24 20.2 19.7 24.8 14 26C8.3 24.8 4 20.2 4 14V6L14 2Z" fill="${t.primary}" stroke="#263241" stroke-width="1.5"/>
        <path d="M14 2V26C19.7 24.8 24 20.2 24 14V6L14 2Z" fill="${t.secondary}" fill-opacity="0.28"/>
        <circle cx="14" cy="14" r="4.5" fill="#0B0F14" fill-opacity="0.72"/>
      </svg>
    `;
  }

  function formatScheduledTime(baseHourBrt, baseMinute) {
    const diff = state.tzOffset - (-3);
    let hour = (baseHourBrt + diff) % 24;
    if (hour < 0) hour += 24;
    const hh = String(hour).padStart(2, "0");
    const mm = String(baseMinute).padStart(2, "0");
    return `${hh}:${mm}`;
  }

  function updateFavBadge() {
    document.getElementById("favCountBadge").textContent = state.favorites.length;
  }

  function matchesQuery(text) {
    if (!state.search.trim()) return true;
    return text.toLowerCase().includes(state.search.trim().toLowerCase());
  }

  // RENDER TICKER
  function renderTicker() {
    const track = document.getElementById("tickerTrack");
    const filtered = MATCHES.filter((m) => {
      if (state.league !== "all" && m.league !== state.league) return false;
      const home = TEAMS[m.home];
      const away = TEAMS[m.away];
      const hasFav = isFavTeam(m.home) || isFavTeam(m.away);
      if (state.onlyFavs && !hasFav) return false;
      const searchable = `${home.name} ${home.code} ${away.name} ${away.code} ${m.leagueLabel}`;
      return matchesQuery(searchable);
    });

    if (!filtered.length) {
      track.innerHTML = `<div class="empty-state" style="width:100%">Nenhuma partida encontrada para os filtros atuais.</div>`;
      return;
    }

    track.innerHTML = filtered
      .map((m) => {
        const home = TEAMS[m.home];
        const away = TEAMS[m.away];
        const hasFav = isFavTeam(m.home) || isFavTeam(m.away);

        let statusClass = "status-ft";
        let statusText = m.minute;
        if (m.statusType === "live") statusClass = "status-live";
        else if (m.statusType === "ht") statusClass = "status-ht";
        else if (m.statusType === "sched") {
          statusClass = "status-sched";
          statusText = formatScheduledTime(m.baseHourBrt, m.baseMinute);
        }

        const homeScore = m.homeScore === null ? "-" : m.homeScore;
        const awayScore = m.awayScore === null ? "-" : m.awayScore;

        return `
          <button class="match-card ${hasFav ? "is-fav" : ""}" data-match-id="${m.id}" role="listitem">
            <div class="match-card-top">
              <span class="match-league-tag">${m.leagueLabel}</span>
              <span class="match-status ${statusClass}">${statusText}</span>
            </div>
            <div class="match-team-row">
              <span class="team-ident ${isFavTeam(m.home) ? "fav-team" : ""}">
                ${renderCrest(m.home, 19)}
                <span>${home.code}</span>
              </span>
              <span class="score-num">${homeScore}</span>
            </div>
            <div class="match-team-row">
              <span class="team-ident ${isFavTeam(m.away) ? "fav-team" : ""}">
                ${renderCrest(m.away, 19)}
                <span>${away.code}</span>
              </span>
              <span class="score-num">${awayScore}</span>
            </div>
            <div class="match-card-foot">
              <span>Ver estatísticas</span>
              <span>→</span>
            </div>
          </button>
        `;
      })
      .join("");
  }

  // RENDER HERO & NEWS
  function renderNews() {
    const heroEl = document.getElementById("heroCard");
    const listEl = document.getElementById("newsList");

    const heroArticle = NEWS.find((n) => n.featured) || NEWS[0];
    heroEl.dataset.articleId = heroArticle.id;
    heroEl.innerHTML = `
      <div class="hero-media">
        <svg class="hero-pitch-art" viewBox="0 0 800 320" preserveAspectRatio="none">
          <rect x="20" y="20" width="760" height="280" fill="none" stroke="#10B981" stroke-width="3"/>
          <line x1="400" y1="20" x2="400" y2="300" stroke="#10B981" stroke-width="3"/>
          <circle cx="400" cy="160" r="65" fill="none" stroke="#10B981" stroke-width="3"/>
          <rect x="20" y="85" width="110" height="150" fill="none" stroke="#10B981" stroke-width="3"/>
          <rect x="670" y="85" width="110" height="150" fill="none" stroke="#10B981" stroke-width="3"/>
        </svg>
        <div class="hero-overlay-badges">
          <span class="badge-green">${heroArticle.leagueLabel}</span>
          <span class="badge-dark">${heroArticle.category}</span>
          <span class="badge-dark">${heroArticle.time}</span>
        </div>
      </div>
      <div class="hero-body">
        <h1>${heroArticle.title}</h1>
        <p>${heroArticle.excerpt}</p>
        <div class="hero-meta">
          <span>Por <strong>${heroArticle.author}</strong></span>
          <span class="read-more-cta">Ler análise completa →</span>
        </div>
      </div>
    `;

    const feedArticles = NEWS.filter((n) => {
      if (n.id === heroArticle.id) return false;
      if (state.league !== "all" && n.league !== state.league) return false;
      if (state.category !== "Todas" && n.category !== state.category) return false;
      const hasFav = n.teams.some((t) => isFavTeam(t));
      if (state.onlyFavs && !hasFav) return false;
      const teamNames = n.teams.map((t) => TEAMS[t]?.name || t).join(" ");
      return matchesQuery(`${n.title} ${n.excerpt} ${n.category} ${teamNames}`);
    });

    if (!feedArticles.length) {
      listEl.innerHTML = `<div class="empty-state">Nenhuma notícia corresponde aos filtros selecionados.</div>`;
      return;
    }

    listEl.innerHTML = feedArticles
      .map((n) => {
        const primaryTeam = TEAMS[n.teams[0]] || { code: "FUT", primary: "#10B981" };
        const hasFav = n.teams.some((t) => isFavTeam(t));
        return `
          <article class="news-card ${hasFav ? "is-fav" : ""}" data-article-id="${n.id}" tabindex="0" role="button">
            <div class="news-thumb" style="background: linear-gradient(135deg, ${primaryTeam.primary}33, #1A2430); color: #F3F6FA;">
              ${renderCrest(primaryTeam.code, 28)}
              <span style="margin-top:6px;font-size:0.7rem;color:#9AA7B8;">${n.leagueLabel}</span>
            </div>
            <div class="news-info">
              <div class="news-tags">
                <span class="cat-pill" data-category="${n.category}">${n.category}</span>
                <span class="news-time">${n.time} • ${n.author}</span>
              </div>
              <h3 class="news-title">${n.title}</h3>
              <p class="news-excerpt">${n.excerpt}</p>
            </div>
          </article>
        `;
      })
      .join("");
  }

  // RENDER STANDINGS & TOP SCORERS
  function renderStandings() {
    const leagueKey = state.standingsLeague;
    const rows = STANDINGS[leagueKey] || [];
    const meta = LEAGUES[leagueKey];

    document.getElementById("standingsLeagueSelect").value = leagueKey;
    document.getElementById("standingsSubtitle").textContent = meta.subtitle;

    const tbody = document.getElementById("standingsBody");
    tbody.innerHTML = rows
      .map((r) => {
        const t = TEAMS[r.team];
        const fav = isFavTeam(r.team);
        const sgFormatted = r.sg > 0 ? `+${r.sg}` : `${r.sg}`;
        return `
          <tr class="${fav ? "fav-row" : ""}">
            <td><span class="pos-cell zone-${r.zone} tabular">${r.pos}</span></td>
            <td>
              <div class="team-cell">
                ${renderCrest(r.team, 18)}
                <span>${t.name}</span>
              </div>
            </td>
            <td class="num pts-bold">${r.p}</td>
            <td class="num">${r.j}</td>
            <td class="num">${r.v}</td>
            <td class="num">${sgFormatted}</td>
            <td>
              <button class="star-btn ${fav ? "active" : ""}" data-fav-team="${r.team}" title="Favoritar ${t.name}" aria-label="Favoritar ${t.name}">
                ${fav ? "★" : "☆"}
              </button>
            </td>
          </tr>
        `;
      })
      .join("");

    document.getElementById("standingsLegend").innerHTML = meta.legend
      .map(
        (item) => `
        <span class="legend-item">
          <span class="legend-dot" style="background:${item.color}"></span>
          <span>${item.label}</span>
        </span>
      `
      )
      .join("");

    // Top Scorers synced with selected league
    const scorers = TOP_SCORERS[leagueKey] || [];
    document.getElementById("scorersSubtitle").textContent = `${meta.name} • Goleadores`;
    document.getElementById("scorersList").innerHTML = scorers
      .map((s, idx) => {
        const t = TEAMS[s.team];
        const fav = isFavTeam(s.team);
        return `
          <li class="scorer-item ${fav ? "is-fav" : ""}">
            <div class="scorer-left">
              <span class="scorer-rank">${idx + 1}º</span>
              ${renderCrest(s.team, 22)}
              <div>
                <span class="scorer-name">${s.name}</span>
                <span class="scorer-team">${t.name}</span>
              </div>
            </div>
            <span class="goals-badge">${s.goals} gols</span>
          </li>
        `;
      })
      .join("");
  }

  // MODALS
  function openMatchModal(matchId) {
    const m = MATCHES.find((item) => item.id === matchId);
    if (!m) return;

    const home = TEAMS[m.home];
    const away = TEAMS[m.away];
    const statusText =
      m.statusType === "sched" ? formatScheduledTime(m.baseHourBrt, m.baseMinute) : m.minute;

    const statRows = [
      { label: "Posse de bola (%)", h: m.stats.possession[0], a: m.stats.possession[1], suffix: "%" },
      { label: "Finalizações totais", h: m.stats.shots[0], a: m.stats.shots[1], suffix: "" },
      { label: "Chutes no alvo", h: m.stats.shotsOnTarget[0], a: m.stats.shotsOnTarget[1], suffix: "" },
      { label: "Escanteios", h: m.stats.corners[0], a: m.stats.corners[1], suffix: "" },
      { label: "Faltas cometidas", h: m.stats.fouls[0], a: m.stats.fouls[1], suffix: "" },
      { label: "Cartões amarelos", h: m.stats.yellowCards[0], a: m.stats.yellowCards[1], suffix: "" }
    ];

    const statsHtml = statRows
      .map((st) => {
        const total = st.h + st.a || 1;
        const hPct = Math.round((st.h / total) * 100);
        const aPct = 100 - hPct;
        return `
          <div class="stat-row">
            <div class="stat-labels">
              <strong class="stat-val">${st.h}${st.suffix}</strong>
              <span style="color:var(--text-secondary)">${st.label}</span>
              <strong class="stat-val">${st.a}${st.suffix}</strong>
            </div>
            <div class="stat-bar-bg">
              <div class="stat-bar-home" style="width:${hPct}%"></div>
              <div class="stat-bar-away" style="width:${aPct}%"></div>
            </div>
          </div>
        `;
      })
      .join("");

    document.getElementById("matchModalContent").innerHTML = `
      <div class="md-header">
        <div class="md-league">${m.leagueLabel} • ${statusText}</div>
        <div class="md-scoreboard" id="matchModalTitle">
          <div class="md-team">
            ${renderCrest(m.home, 42)}
            <span>${home.name}</span>
          </div>
          <div class="md-score tabular">
            ${m.homeScore === null ? "-" : m.homeScore} : ${m.awayScore === null ? "-" : m.awayScore}
          </div>
          <div class="md-team">
            ${renderCrest(m.away, 42)}
            <span>${away.name}</span>
          </div>
        </div>
        <div class="md-stadium">Estádio: ${m.stadium}</div>
      </div>

      <div>${statsHtml}</div>

      <div class="events-box">
        <h4>Eventos da Partida</h4>
        ${m.events
          .map(
            (ev) => `
            <div class="event-line">
              <span>${ev.text}</span>
              <strong class="tabular" style="color:var(--accent-amber)">${ev.min}</strong>
            </div>
          `
          )
          .join("")}
      </div>
    `;

    document.getElementById("matchModal").hidden = false;
  }

  function openArticleModal(articleId) {
    const art = NEWS.find((n) => n.id === articleId);
    if (!art) return;

    document.getElementById("articleModalContent").innerHTML = `
      <div style="display:flex;gap:8px;margin-bottom:12px;">
        <span class="badge-green">${art.leagueLabel}</span>
        <span class="badge-dark">${art.category}</span>
      </div>
      <h2 id="articleModalTitle" style="font-size:1.45rem;line-height:1.25;margin-bottom:10px;">${art.title}</h2>
      <p style="font-size:0.82rem;color:var(--text-secondary);margin-bottom:18px;">
        Por <strong>${art.author}</strong> • ${art.time}
      </p>
      <div style="display:flex;flex-direction:column;gap:14px;color:#dbe4ef;font-size:0.96rem;line-height:1.68;">
        ${art.content.map((p) => `<p style="margin:0">${p}</p>`).join("")}
      </div>
    `;

    document.getElementById("articleModal").hidden = false;
  }

  function renderFavModalGrid() {
    const grid = document.getElementById("favTeamGrid");
    grid.innerHTML = Object.values(TEAMS)
      .map((t) => {
        const selected = isFavTeam(t.code);
        return `
          <button class="fav-chip ${selected ? "selected" : ""}" data-fav-team="${t.code}">
            <span style="display:inline-flex;align-items:center;gap:8px;">
              ${renderCrest(t.code, 18)}
              <span>${t.name}</span>
            </span>
            <span>${selected ? "★" : "☆"}</span>
          </button>
        `;
      })
      .join("");
  }

  function renderAll() {
    renderTicker();
    renderNews();
    renderStandings();
    renderFavModalGrid();
  }

  // EVENT LISTENERS
  document.getElementById("leagueNav").addEventListener("click", (e) => {
    const btn = e.target.closest(".league-pill");
    if (!btn) return;
    document.querySelectorAll(".league-pill").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.league = btn.dataset.league;
    if (state.league !== "all") {
      state.standingsLeague = state.league;
    }
    renderAll();
  });

  document.getElementById("categoryTabs").addEventListener("click", (e) => {
    const btn = e.target.closest(".cat-tab");
    if (!btn) return;
    document.querySelectorAll(".cat-tab").forEach((b) => {
      b.classList.remove("active");
      b.setAttribute("aria-selected", "false");
    });
    btn.classList.add("active");
    btn.setAttribute("aria-selected", "true");
    state.category = btn.dataset.cat;
    renderNews();
  });

  document.getElementById("searchInput").addEventListener("input", (e) => {
    state.search = e.target.value;
    renderTicker();
    renderNews();
  });

  document.getElementById("toggleOnlyFavs").addEventListener("click", (e) => {
    const btn = e.currentTarget;
    state.onlyFavs = !state.onlyFavs;
    btn.setAttribute("aria-pressed", String(state.onlyFavs));
    renderTicker();
    renderNews();
  });

  document.getElementById("openFavModal").addEventListener("click", () => {
    renderFavModalGrid();
    document.getElementById("favModal").hidden = false;
  });

  document.getElementById("standingsLeagueSelect").addEventListener("change", (e) => {
    state.standingsLeague = e.target.value;
    renderStandings();
  });

  document.getElementById("tzSelect").addEventListener("change", (e) => {
    state.tzOffset = Number(e.target.value);
    const label = e.target.options[e.target.selectedIndex].text;
    document.getElementById("tickerContext").textContent = `Hoje • Horários em ${label}`;
    renderTicker();
  });

  document.getElementById("tickerPrev").addEventListener("click", () => {
    document.getElementById("tickerTrack").scrollBy({ left: -260, behavior: "smooth" });
  });

  document.getElementById("tickerNext").addEventListener("click", () => {
    document.getElementById("tickerTrack").scrollBy({ left: 260, behavior: "smooth" });
  });

  document.getElementById("resetHome").addEventListener("click", (e) => {
    e.preventDefault();
    state.league = "all";
    state.category = "Todas";
    state.search = "";
    state.onlyFavs = false;
    document.getElementById("searchInput").value = "";
    document.getElementById("toggleOnlyFavs").setAttribute("aria-pressed", "false");
    document.querySelectorAll(".league-pill").forEach((b, i) => b.classList.toggle("active", i === 0));
    document.querySelectorAll(".cat-tab").forEach((b, i) => b.classList.toggle("active", i === 0));
    renderAll();
  });

  // Delegated clicks for cards, favorites & modal closing
  document.addEventListener("click", (e) => {
    const matchCard = e.target.closest("[data-match-id]");
    if (matchCard) {
      openMatchModal(matchCard.dataset.matchId);
      return;
    }

    const articleCard = e.target.closest("[data-article-id]");
    if (articleCard) {
      openArticleModal(articleCard.dataset.articleId);
      return;
    }

    const favBtn = e.target.closest("[data-fav-team]");
    if (favBtn) {
      toggleFavorite(favBtn.dataset.favTeam);
      return;
    }

    const closeBtn = e.target.closest("[data-close-modal]");
    if (closeBtn) {
      document.getElementById(closeBtn.dataset.closeModal).hidden = true;
      return;
    }

    if (e.target.classList.contains("modal-backdrop")) {
      e.target.hidden = true;
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      document.querySelectorAll(".modal-backdrop").forEach((m) => (m.hidden = true));
    }
  });

  // INIT
  updateFavBadge();
  renderAll();
})();
