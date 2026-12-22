const gridEl = document.getElementById("grid");
const modalEl = document.getElementById("lyric-modal");
const closeBtn = document.getElementById("close-modal");

const modalCoverEl = document.getElementById("modal-cover");
const modalTitleEl = document.getElementById("modal-title");
const modalArtistEl = document.getElementById("modal-artist");
const modalLyricEl = document.getElementById("modal-lyric");
const modalNoteEl = document.getElementById("modal-note");
const spotifyLinkEl = document.getElementById("spotify-link");
const trackKickerEl = document.getElementById("track-kicker");

let topZ = 10;
let activeTile = null;
let closeTimer = null;

// Deterministic pseudo-random helper so the floor scatter stays consistent across reloads
function seeded(n) {
  const x = Math.sin(n * 91.3458 + 17.13) * 47453.5453;
  return x - Math.floor(x);
}

function layoutScatter() {
  if (!gridEl || !Array.isArray(SONGS)) return;

  const isMobile = window.innerWidth <= 600;
  const cols = isMobile ? 2 : 3;
  const rows = Math.ceil(SONGS.length / cols);
  const rowStep = isMobile ? 235 : 275;
  const deskHeight = Math.max(520, rows * rowStep + 140);

  gridEl.style.setProperty("--desk-height", `${deskHeight}px`);

  const tiles = [...gridEl.querySelectorAll(".tile")];
  tiles.forEach((tile, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);

    const baseX = isMobile ? (col === 0 ? 28 : 72) : 18 + col * 32;
    const baseY = 125 + row * rowStep;

    const jitterX = (seeded(i + 1) - 0.5) * (isMobile ? 12 : 18);
    const jitterY = (seeded(i + 101) - 0.5) * (isMobile ? 55 : 95);
    const rot = (seeded(i + 211) - 0.5) * 34; // -17deg to +17deg
    const baseSize = isMobile ? Math.min(185, window.innerWidth * 0.44) : 225;
    const size = Math.round(baseSize * (0.86 + seeded(i + 307) * 0.28));

    tile.style.setProperty("--x", `${Math.max(16, Math.min(84, baseX + jitterX))}%`);
    tile.style.setProperty("--y", `${Math.round(baseY + jitterY)}px`);
    tile.style.setProperty("--rot", `${rot.toFixed(1)}deg`);
    tile.style.setProperty("--size", `${size}px`);

    if (!tile.style.zIndex) {
      tile.style.zIndex = String(1 + (i % 4));
    }
  });
}

function renderGrid() {
  if (!gridEl || !Array.isArray(SONGS)) return;

  gridEl.innerHTML = SONGS.map(
    (song) => `
      <button
        class="tile"
        type="button"
        data-id="${song.id}"
        aria-label="${song.title} by ${song.artist}"
      >
        <img src="${song.cover}" alt="${song.title} CD cover" loading="lazy" />
      </button>
    `
  ).join("");

  layoutScatter();
}

function renderLyrics(lyricText) {
  if (!modalLyricEl) return;

  const lines = String(lyricText || "").trim().split("\n");

  modalLyricEl.innerHTML = lines
    .map((line, i) => {
      const clean = line.trim();
      if (!clean) {
        return '<span class="lyric-break" aria-hidden="true"></span>';
      }
      const isFocus = clean.startsWith("* ");
      const text = isFocus ? clean.slice(2) : clean;
      return `<span class="lyric-line ${isFocus ? "is-focus" : ""}" style="--line-i: ${i};">${text}</span>`;
    })
    .join("");
}

function openModal(song) {
  if (!modalEl || !song) return;

  if (closeTimer) {
    clearTimeout(closeTimer);
    closeTimer = null;
  }
  modalEl.classList.remove("is-closing");

  // Close synchronously if still mid-transition from a rapid re-tap
  if (modalEl.open) {
    modalEl.close();
  }

  const index = SONGS.findIndex((s) => String(s.id) === String(song.id));
  if (trackKickerEl) {
    trackKickerEl.textContent = `Cancion ${String(Math.max(index, 0) + 1).padStart(2, "0")}`;
  }

  if (modalCoverEl) {
    modalCoverEl.style.opacity = "";
    modalCoverEl.src = song.cover;
    modalCoverEl.alt = `${song.title} CD cover`;
  }

  if (modalTitleEl) modalTitleEl.textContent = song.title;
  if (modalArtistEl) modalArtistEl.textContent = song.artist;

  renderLyrics(song.lyric);

  if (modalNoteEl) modalNoteEl.textContent = song.note;
  if (spotifyLinkEl) spotifyLinkEl.href = song.spotifyUrl || "#";

  modalEl.showModal();
  modalEl.scrollTop = 0;
}

function closeModal() {
  if (!modalEl || !modalEl.open || modalEl.classList.contains("is-closing")) {
    return;
  }

  modalEl.classList.add("is-closing");

  const finishClose = () => {
    if (closeTimer) {
      clearTimeout(closeTimer);
      closeTimer = null;
    }
    modalEl.classList.remove("is-closing");
    if (modalEl.open) modalEl.close();
  };

  closeTimer = setTimeout(finishClose, 260);
}

if (gridEl) {
  gridEl.addEventListener("click", (event) => {
    const tile = event.target.closest("button.tile[data-id]");
    if (!tile || !gridEl.contains(tile)) return;

    const id = tile.getAttribute("data-id");
    const song = Array.isArray(SONGS)
      ? SONGS.find((s) => String(s.id) === String(id))
      : null;

    // Always bring the tapped CD to the front and mark active
    if (activeTile && activeTile !== tile) {
      activeTile.classList.remove("is-active");
    }
    tile.classList.add("is-active");
    topZ += 1;
    tile.style.zIndex = String(topZ);
    activeTile = tile;

    if (!song) {
      console.warn("No matching song in SONGS for tile id:", id);
      return;
    }

    openModal(song);
  });

  // Fallback styling if a cover fails to load
  gridEl.addEventListener(
    "error",
    (event) => {
      const img = event.target;
      if (img && img.tagName === "IMG") {
        img.dataset.failed = "true";
        img.style.opacity = "0.25";
      }
    },
    true
  );
}

if (closeBtn) {
  closeBtn.addEventListener("click", closeModal);
}

if (modalEl) {
  modalEl.addEventListener("click", (event) => {
    if (event.target === modalEl) closeModal();
  });

  modalEl.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeModal();
  });
}

let resizeRaf = null;
window.addEventListener(
  "resize",
  () => {
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(layoutScatter);
  },
  { passive: true }
);

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

renderGrid();