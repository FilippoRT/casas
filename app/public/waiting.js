(function () {
  const messages = [
    "A analisar as fotografias…",
    "A escrever a descrição…",
    "A desenhar a página…",
    "A verificar no telemóvel…",
  ];

  const done = document.querySelector('[data-status="done"]');
  if (done) {
    const id = done.dataset.id;
    if (id) window.setTimeout(() => window.location.replace(`/s/${id}/`), 1200);
    return;
  }

  const card = document.getElementById("waiting");
  if (!card) return;

  const id = card.dataset.id;
  const startedAt = new Date(card.dataset.startedAt).getTime();
  const stepEl = document.getElementById("waiting-step");
  const elapsedEl = document.getElementById("elapsed");
  const dots = Array.from(document.querySelectorAll(".waiting-dot"));

  let messageIndex = 0;
  let stopped = false;

  function formatElapsed(ms) {
    const total = Math.max(0, Math.floor(ms / 1000));
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const seconds = total % 60;
    const pad = (n) => String(n).padStart(2, "0");
    if (hours > 0) return `${hours}:${pad(minutes)}:${pad(seconds)}`;
    return `${pad(minutes)}:${pad(seconds)}`;
  }

  function tickElapsed() {
    if (!elapsedEl) return;
    const start = Number.isFinite(startedAt) ? startedAt : Date.now();
    elapsedEl.textContent = formatElapsed(Date.now() - start);
  }

  tickElapsed();
  const elapsedTimer = window.setInterval(tickElapsed, 1000);

  const rotateTimer = window.setInterval(() => {
    messageIndex = (messageIndex + 1) % messages.length;
    if (stepEl) {
      stepEl.classList.remove("fade-in");
      void stepEl.offsetWidth;
      stepEl.textContent = messages[messageIndex];
      stepEl.classList.add("fade-in");
    }
    dots.forEach((dot, index) => dot.classList.toggle("is-active", index === messageIndex));
  }, 6000);

  async function poll() {
    if (stopped) return;
    try {
      const response = await fetch(`/api/leads/${encodeURIComponent(id)}/status`, { cache: "no-store" });
      if (!response.ok) return;
      const data = await response.json();
      if (data.status === "done") {
        stopped = true;
        window.location.replace(`/s/${encodeURIComponent(id)}/`);
      } else if (data.status === "failed") {
        stopped = true;
        window.location.reload();
      }
    } catch {
      // rede instável: volta a tentar no próximo ciclo
    }
  }

  const pollTimer = window.setInterval(poll, 5000);
  window.setTimeout(poll, 2500);

  window.addEventListener("pagehide", () => {
    stopped = true;
    window.clearInterval(elapsedTimer);
    window.clearInterval(rotateTimer);
    window.clearInterval(pollTimer);
  });
})();
