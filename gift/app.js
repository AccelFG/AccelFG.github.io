const gridEl = document.getElementById("grid");
const modalEl = document.getElementById("lyric-modal");
const closeBtn = document.getElementById("close-modal");

let topZ = 10;
let activeTile = null;

function renderGrid() {
  gridEl.innerHTML = SONGS.map((song, idx) => `
    <button
      class="tile"
      type="button"
      data-id="${song.id}"
      style="--i: ${idx};"
    >
      <img src="${song.cover}" alt="${song.title} custom cover" loading="lazy" />
    </button>
  `).join("");
}

function openModal(song) {
  document.getElementById("modal-cover").src = song.cover;
  document.getElementById("modal-cover").alt = `${song.title} custom cover`;
  document.getElementById("modal-title").textContent = song.title;
  document.getElementById("modal-artist").textContent = song.artist;
  document.getElementById("modal-lyric").textContent = song.lyric;
  document.getElementById("modal-note").textContent = song.note;

  const link = document.getElementById("spotify-link");
  link.href = song.spotifyUrl;

  if (!modalEl.open) modalEl.showModal();
}

gridEl.addEventListener("click", (event) => {
  const tile = event.target.closest("[data-id]");
  if (!tile) return;

  const song = SONGS.find((s) => s.id === tile.dataset.id);
  if (!song) return;

  if (activeTile) activeTile.classList.remove("is-active");
  tile.classList.add("is-active");
  topZ += 1;
  tile.style.zIndex = String(topZ);
  activeTile = tile;

  openModal(song);
});

closeBtn.addEventListener("click", () => modalEl.close());
modalEl.addEventListener("click", (event) => {
  if (event.target === modalEl) modalEl.close();
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

renderGrid();