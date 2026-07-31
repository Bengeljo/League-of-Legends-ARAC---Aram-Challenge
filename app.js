const API_BASE = "https://ddragon.leagueoflegends.com";
const DATA_LOCALE = "en_US";
const STORAGE_KEY = "aram-all-random-all-champions-v1";
const STORAGE_SCHEMA_VERSION = 1;
const RANK_MILESTONES = [
  { name: "Iron", threshold: 1 },
  { name: "Bronze", threshold: 5 },
  { name: "Silver", threshold: 15 },
  { name: "Gold", threshold: 30 },
  { name: "Platinum", threshold: 50 },
  { name: "Diamond", threshold: 100 },
  { name: "Master", threshold: 150 },
];

const championGrid = document.querySelector("#championGrid");
const statusText = document.querySelector("#statusText");
const errorBox = document.querySelector("#errorBox");
const retryBtn = document.querySelector("#retryBtn");
const resetProgressBtn = document.querySelector("#resetProgressBtn");
const metaInfo = document.querySelector("#metaInfo");
const rankLabel = document.querySelector("#rankLabel");
const nextTargetText = document.querySelector("#nextTargetText");
const checkedCountText = document.querySelector("#checkedCountText");
const rosterText = document.querySelector("#rosterText");
const rankProgressBar = document.querySelector("#rankProgressBar");
const rosterProgressBar = document.querySelector("#rosterProgressBar");
const rankBarText = document.querySelector("#rankBarText");
const rosterBarText = document.querySelector("#rosterBarText");

const appState = {
  patchVersion: null,
  champions: [],
  checkedIds: new Set(),
};

init();

async function init() {
  bindUI();
  await loadChampions();
}

function bindUI() {
  retryBtn.addEventListener("click", async () => {
    await loadChampions();
  });

  resetProgressBtn.addEventListener("click", () => {
    if (!appState.champions.length) {
      return;
    }

    const accepted = window.confirm("Reset all checked champions? This cannot be undone.");
    if (!accepted) {
      return;
    }

    appState.checkedIds.clear();
    persistProgress();
    renderChampionGrid();
    updateProgressUI();
  });

  championGrid.addEventListener("click", (event) => {
    const card = event.target.closest(".champion-card");
    if (!card) {
      return;
    }

    const championId = card.dataset.championId;
    toggleChampion(championId);
  });

  championGrid.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") {
      return;
    }

    const card = event.target.closest(".champion-card");
    if (!card) {
      return;
    }

    event.preventDefault();
    toggleChampion(card.dataset.championId);
  });
}

async function loadChampions() {
  setLoadingState();

  try {
    const patchVersion = await fetchLatestPatchVersion();
    const champions = await fetchChampionCatalog(patchVersion);

    appState.patchVersion = patchVersion;
    appState.champions = champions;
    appState.checkedIds = loadStoredCheckedIds(champions);

    metaInfo.textContent = `Patch ${patchVersion}`;
    renderChampionGrid();
    updateProgressUI();
    setReadyState();
  } catch (error) {
    console.error(error);
    setErrorState();
  }
}

function setLoadingState() {
  statusText.textContent = "Loading champions from Data Dragon...";
  statusText.classList.remove("hidden");
  errorBox.classList.add("hidden");
  championGrid.innerHTML = "";
}

function setReadyState() {
  statusText.classList.add("hidden");
  errorBox.classList.add("hidden");
}

function setErrorState() {
  statusText.classList.add("hidden");
  errorBox.classList.remove("hidden");
  metaInfo.textContent = "Patch unavailable";
}

async function fetchLatestPatchVersion() {
  const response = await fetch(`${API_BASE}/api/versions.json`);
  if (!response.ok) {
    throw new Error("Failed to fetch Data Dragon versions");
  }

  const versions = await response.json();
  if (!Array.isArray(versions) || versions.length === 0) {
    throw new Error("Data Dragon versions response is empty");
  }

  return versions[0];
}

async function fetchChampionCatalog(patchVersion) {
  const response = await fetch(
    `${API_BASE}/cdn/${patchVersion}/data/${DATA_LOCALE}/champion.json`
  );

  if (!response.ok) {
    throw new Error("Failed to fetch champion catalog");
  }

  const payload = await response.json();
  const rawChampions = Object.values(payload.data ?? {});

  return rawChampions
    .filter((champion) => !champion.id.includes("_"))
    .map((champion) => ({
      id: champion.id,
      key: Number(champion.key),
      name: champion.name,
      imageUrl: `${API_BASE}/cdn/${patchVersion}/img/champion/${champion.image.full}`,
    }))
    .sort((left, right) => left.name.localeCompare(right.name));
}

function loadStoredCheckedIds(champions) {
  const validIds = new Set(champions.map((champion) => champion.id));

  try {
    const rawValue = window.localStorage.getItem(STORAGE_KEY);
    if (!rawValue) {
      return new Set();
    }

    const parsed = JSON.parse(rawValue);
    const wrongSchema =
      !parsed || parsed.schemaVersion !== STORAGE_SCHEMA_VERSION || !Array.isArray(parsed.checkedChampionIds);

    if (wrongSchema) {
      return new Set();
    }

    return new Set(parsed.checkedChampionIds.filter((id) => validIds.has(id)));
  } catch (error) {
    console.warn("Could not parse local progress, resetting storage.", error);
    return new Set();
  }
}

function persistProgress() {
  const payload = {
    schemaVersion: STORAGE_SCHEMA_VERSION,
    checkedChampionIds: [...appState.checkedIds],
    updatedAt: Date.now(),
  };

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
}

function renderChampionGrid() {
  const fragment = document.createDocumentFragment();

  for (const champion of appState.champions) {
    const isChecked = appState.checkedIds.has(champion.id);
    const button = document.createElement("button");
    button.type = "button";
    button.className = `champion-card${isChecked ? " checked" : ""}`;
    button.dataset.championId = champion.id;
    button.setAttribute("aria-pressed", String(isChecked));
    button.setAttribute("aria-label", `${champion.name}${isChecked ? " checked" : " unchecked"}`);

    button.innerHTML = `
      <div class="champion-frame">
        <img src="${champion.imageUrl}" alt="${champion.name}" loading="lazy" />
        <span class="check-badge" aria-hidden="true">✓</span>
      </div>
      <div class="champion-name">${champion.name}</div>
    `;

    fragment.appendChild(button);
  }

  championGrid.innerHTML = "";
  championGrid.appendChild(fragment);
}

function toggleChampion(championId) {
  if (!championId) {
    return;
  }

  if (appState.checkedIds.has(championId)) {
    appState.checkedIds.delete(championId);
  } else {
    appState.checkedIds.add(championId);
  }

  persistProgress();

  const card = championGrid.querySelector(`[data-champion-id="${championId}"]`);
  if (card) {
    const checked = appState.checkedIds.has(championId);
    card.classList.toggle("checked", checked);
    card.setAttribute("aria-pressed", String(checked));
    const champ = appState.champions.find((item) => item.id === championId);
    if (champ) {
      card.setAttribute("aria-label", `${champ.name}${checked ? " checked" : " unchecked"}`);
    }
  }

  updateProgressUI();
}

function updateProgressUI() {
  const total = appState.champions.length;
  const checked = appState.checkedIds.size;
  const lastMilestone = RANK_MILESTONES[RANK_MILESTONES.length - 1];

  checkedCountText.textContent = `${checked} / ${total}`;
  rosterText.textContent = total ? `${Math.round((checked / total) * 100)}% roster complete` : "Roster completion";

  const currentRank = getCurrentRank(checked);
  rankLabel.textContent = currentRank;

  const next = getNextMilestone(checked);
  if (!next) {
    nextTargetText.textContent = "Master completed. Keep finishing the full roster.";
  } else {
    const remaining = Math.max(0, next.threshold - checked);
    nextTargetText.textContent = `${remaining} to ${next.name}`;
  }

  const rankPercent = getMilestonePercent(checked, lastMilestone.threshold);
  rankProgressBar.style.width = `${rankPercent}%`;
  rankBarText.textContent = `${Math.round(rankPercent)}%`;

  const rankBarTrack = rankProgressBar.parentElement;
  if (rankBarTrack) {
    rankBarTrack.setAttribute("aria-valuenow", String(Math.round(rankPercent)));
  }

  const rosterPercent = total ? Math.min(100, (checked / total) * 100) : 0;
  rosterProgressBar.style.width = `${rosterPercent}%`;
  rosterBarText.textContent = `${Math.round(rosterPercent)}%`;

  const rosterBarTrack = rosterProgressBar.parentElement;
  if (rosterBarTrack) {
    rosterBarTrack.setAttribute("aria-valuenow", String(Math.round(rosterPercent)));
  }
}

function getCurrentRank(checkedCount) {
  let rankName = "Unranked";

  for (const milestone of RANK_MILESTONES) {
    if (checkedCount >= milestone.threshold) {
      rankName = milestone.name;
      continue;
    }

    break;
  }

  return rankName;
}

function getNextMilestone(checkedCount) {
  return RANK_MILESTONES.find((milestone) => checkedCount < milestone.threshold) ?? null;
}

function getMilestonePercent(checkedCount, maxMilestoneThreshold) {
  if (maxMilestoneThreshold <= 0) {
    return 0;
  }

  return Math.min(100, (checkedCount / maxMilestoneThreshold) * 100);
}
