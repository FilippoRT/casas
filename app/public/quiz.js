(function () {
  const form = document.getElementById("quiz-form");
  if (!form) return;

  const steps = Array.from(form.querySelectorAll(".step"));
  const total = steps.length;
  const last = total - 1;
  let current = 0;
  let previewUrls = [];

  const progressFill = document.getElementById("progress-fill");
  const progressLabel = document.getElementById("progress-label");
  const progressTitle = document.getElementById("progress-title");
  const btnBack = document.getElementById("btn-back");
  const btnNext = document.getElementById("btn-next");
  const btnSubmit = document.getElementById("btn-submit");
  const overlay = document.getElementById("submit-overlay");
  const photoInput = document.getElementById("photos");
  const photoGrid = document.getElementById("photo-grid");
  const photoCount = document.getElementById("photo-count");
  const descCount = document.getElementById("desc-count");
  const description = form.elements.description;
  const contactValue = document.getElementById("contact-value");
  const contactLabel = document.getElementById("contact-value-label");
  const contactHint = contactValue ? contactValue.parentElement.querySelector(".field-hint") : null;

  const MAX_PHOTOS = 10;
  const MAX_BYTES = 15 * 1024 * 1024;
  const IMAGE_EXT = /\.(jpe?g|png|webp|heic|heif)$/i;

  function valueOf(name) {
    const el = form.elements[name];
    if (!el) return "";
    if (el instanceof RadioNodeList || (el.length && !el.tagName)) {
      const checked = Array.from(el).find((input) => input.checked);
      return checked ? checked.value : "";
    }
    return String(el.value || "").trim();
  }

  function checkedRadio(name) {
    return Boolean(form.querySelector(`input[name="${name}"]:checked`));
  }

  function errorEl(index) {
    return form.querySelector(`[data-error="${index}"]`);
  }

  function setError(index, message) {
    const el = errorEl(index);
    if (!el) return;
    el.textContent = message || "";
    el.classList.toggle("is-visible", Boolean(message));
    if (message) {
      el.classList.remove("shake");
      void el.offsetWidth;
      el.classList.add("shake");
    }
  }

  function clearError(index) {
    setError(index, "");
  }

  function validatePhotos() {
    const files = Array.from(photoInput.files || []);
    if (files.length === 0) return "Adicione pelo menos uma fotografia.";
    if (files.length > MAX_PHOTOS) return "Pode enviar no máximo 10 fotografias.";
    for (const file of files) {
      const isImage = file.type.startsWith("image/") || IMAGE_EXT.test(file.name);
      if (!isImage) return "Só pode enviar imagens JPEG, PNG, WebP ou HEIC.";
      if (file.size > MAX_BYTES) return `A fotografia “${file.name}” tem mais de 15 MB.`;
    }
    return "";
  }

  function validateStep(index) {
    switch (index) {
      case 0:
        return checkedRadio("propertyType") ? "" : "Escolha o tipo de imóvel.";
      case 1:
        return valueOf("localidade") ? "" : "Indique a localidade do imóvel.";
      case 2: {
        const raw = valueOf("price");
        if (!raw) return "Indique o preço pedido.";
        const n = Number(raw);
        return Number.isFinite(n) && Number.isInteger(n) && n > 0 ? "" : "Indique um preço válido, em euros.";
      }
      case 3: {
        const rooms = valueOf("bedrooms");
        const baths = valueOf("bathrooms");
        const area = valueOf("areaM2");
        if (!rooms) return "Indique o número de quartos.";
        if (!baths) return "Indique o número de casas de banho.";
        if (!area) return "Indique a área em metros quadrados.";
        if (!Number.isInteger(Number(rooms)) || Number(rooms) < 0) return "O número de quartos é inválido.";
        if (!Number.isInteger(Number(baths)) || Number(baths) < 0) return "O número de casas de banho é inválido.";
        if (!Number.isInteger(Number(area)) || Number(area) < 1) return "A área é inválida.";
        return "";
      }
      case 4:
        return "";
      case 5:
        return checkedRadio("timeOnMarket") ? "" : "Escolha há quanto tempo o imóvel está no mercado.";
      case 6:
        return validatePhotos();
      case 7: {
        if (!valueOf("sellerName")) return "Indique o seu nome.";
        const type = valueOf("contactType");
        if (!type) return "Escolha como prefere ser contactado.";
        const value = valueOf("contactValue");
        if (!value) return "Indique o seu contacto.";
        if (type === "email") {
          return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? "" : "Indique um endereço de email válido.";
        }
        const digits = value.replace(/\D/g, "");
        return digits.length >= 9 && digits.length <= 15
          ? ""
          : "Indique um número de telefone válido, com indicativo.";
      }
      default:
        return "";
    }
  }

  function render() {
    steps.forEach((step, index) => {
      const active = index === current;
      step.classList.toggle("is-active", active);
      step.setAttribute("aria-hidden", active ? "false" : "true");
    });

    const percent = ((current + 1) / total) * 100;
    progressFill.style.width = `${percent}%`;
    progressLabel.textContent = `Passo ${current + 1} de ${total}`;
    const heading = steps[current].querySelector("h2");
    progressTitle.textContent = heading ? heading.textContent : "";

    btnBack.hidden = current === 0;
    btnNext.hidden = current === last;
    btnSubmit.hidden = current !== last;

    clearError(current);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function goTo(index) {
    current = Math.max(0, Math.min(last, index));
    render();
    const focusable = steps[current].querySelector("input:not([type=hidden]), textarea, select");
    if (focusable && window.matchMedia("(min-width: 720px)").matches) {
      focusable.focus({ preventScroll: true });
    }
  }

  function goNext() {
    const error = validateStep(current);
    if (error) {
      setError(current, error);
      return;
    }
    if (current < last) goTo(current + 1);
  }

  btnNext.addEventListener("click", goNext);
  btnBack.addEventListener("click", () => goTo(current - 1));

  form.addEventListener("submit", (event) => {
    if (current < last) {
      event.preventDefault();
      goNext();
      return;
    }
    for (let i = 0; i < total; i += 1) {
      const error = validateStep(i);
      if (error) {
        event.preventDefault();
        goTo(i);
        setError(i, error);
        return;
      }
    }
    overlay.hidden = false;
    btnSubmit.disabled = true;
    btnSubmit.textContent = "A preparar…";
    btnNext.disabled = true;
    btnBack.disabled = true;
  });

  form.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    const target = event.target;
    if (target.tagName === "TEXTAREA" || target.type === "file" || target.tagName === "BUTTON") return;
    event.preventDefault();
    if (current < last) goNext();
    else btnSubmit.click();
  });

  if (description && descCount) {
    const updateCount = () => {
      descCount.textContent = String(description.value.length);
    };
    description.addEventListener("input", updateCount);
    updateCount();
  }

  const contactCopy = {
    whatsapp: {
      label: "Número de WhatsApp",
      placeholder: "+351 912 345 678",
      type: "tel",
      inputmode: "tel",
      autocomplete: "tel",
      hint: "Inclua o indicativo do país, por exemplo +351.",
    },
    telefone: {
      label: "Número de telemóvel",
      placeholder: "+351 912 345 678",
      type: "tel",
      inputmode: "tel",
      autocomplete: "tel",
      hint: "Inclua o indicativo do país, por exemplo +351.",
    },
    email: {
      label: "Endereço de email",
      placeholder: "nome@exemplo.pt",
      type: "email",
      inputmode: "email",
      autocomplete: "email",
      hint: "Vamos usar este email apenas para o contactar sobre o imóvel.",
    },
  };

  form.querySelectorAll('input[name="contactType"]').forEach((radio) => {
    radio.addEventListener("change", () => {
      const copy = contactCopy[radio.value];
      if (!copy) return;
      contactLabel.textContent = copy.label;
      contactValue.type = copy.type;
      contactValue.setAttribute("inputmode", copy.inputmode);
      contactValue.setAttribute("autocomplete", copy.autocomplete);
      contactValue.placeholder = copy.placeholder;
      contactValue.value = "";
      if (contactHint) contactHint.textContent = copy.hint;
      contactValue.focus();
      clearError(7);
    });
  });

  function clearPhotoPreviews() {
    previewUrls.forEach((url) => URL.revokeObjectURL(url));
    previewUrls = [];
    photoGrid.innerHTML = "";
  }

  function renderPhotoPreviews(files) {
    clearPhotoPreviews();
    files.forEach((file, index) => {
      const figure = document.createElement("figure");
      figure.className = "photo-thumb";
      const url = URL.createObjectURL(file);
      previewUrls.push(url);
      const img = document.createElement("img");
      img.src = url;
      img.alt = `Fotografia ${index + 1}: ${file.name}`;
      img.loading = "lazy";
      img.addEventListener("error", () => {
        const fallback = document.createElement("span");
        fallback.className = "photo-thumb-fallback";
        fallback.textContent = file.name;
        img.replaceWith(fallback);
      });
      const badge = document.createElement("span");
      badge.className = "photo-thumb-num";
      badge.textContent = String(index + 1);
      figure.append(img, badge);
      photoGrid.append(figure);
    });
  }

  if (photoInput) {
    photoInput.addEventListener("change", () => {
      const files = Array.from(photoInput.files || []);
      const error = validatePhotos();
      if (error && files.length > 0) {
        setError(6, error);
        photoInput.value = "";
        clearPhotoPreviews();
        photoCount.textContent = "Ainda não escolheu fotografias.";
        return;
      }
      clearError(6);
      renderPhotoPreviews(files);
      if (files.length === 0) {
        photoCount.textContent = "Ainda não escolheu fotografias.";
      } else if (files.length === 1) {
        photoCount.textContent = "1 fotografia escolhida.";
      } else {
        photoCount.textContent = `${files.length} fotografias escolhidas.`;
      }
    });
  }

  render();
})();
