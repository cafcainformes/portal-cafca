
function cards(rows, kind) {
function cards(rows, kind) {
  if (!rows?.length) {
    return '<p class="muted">Nenhum conteúdo publicado nesta seção.</p>';
  }

  return rows.map(x => `
    <article class="content-card">
      <span class="tag">
        ${esc(kind === "event" ? "Atividade" : x.category || "Acervo")}
      </span>

      ${x.image_url ? `
        <button
          type="button"
          data-full-image="${esc(x.image_url)}"
          data-image-title="${esc(x.title || "Imagem")}"
          aria-label="Ampliar imagem: ${esc(x.title || "Imagem")}"
          style="display:block;width:100%;padding:0;border:0;background:none;cursor:zoom-in;"
        >
          <img
            src="${esc(x.image_url)}"
            alt="${esc(x.title || "Imagem")}"
            loading="lazy"
            style="width:100%;height:220px;object-fit:cover;border-radius:12px;margin:12px 0;"
          >
          <small>Ampliar imagem</small>
        </button>
      ` : ""}

      <h3>${esc(x.title)}</h3>

      <p>${esc(
        kind === "book"
          ? x.author || "Autoria não informada"
          : kind === "news"
            ? x.content
            : x.description || ""
      )}</p>

      ${kind === "event" ? `
        <p>
          ${esc(date(x.event_date))}
          ·
          ${esc(x.location || "Local a confirmar")}
        </p>
      ` : ""}

      ${kind === "book" ? `
        <p>
          ${esc(x.publisher || "")}
          ${x.publication_year ? " · " + esc(x.publication_year) : ""}
        </p>
        <p>${esc(x.status || "Disponibilidade a confirmar")}</p>
        <button type="button" class="btn btn-primary"
          data-request-loan="${esc(x.id)}">
          Solicitar empréstimo
        </button>
      ` : ""}
    </article>
  `).join("");
}

// VISUALIZADOR DE IMAGENS EM TAMANHO COMPLETO
if (!document.getElementById("imageViewer")) {
  const imageViewer = document.createElement("dialog");
  imageViewer.id = "imageViewer";

  imageViewer.style.cssText = `
    width:96vw;
    max-width:1400px;
    height:94vh;
    max-height:94vh;
    padding:16px;
    border:0;
    border-radius:14px;
    background:#111;
    color:white;
    box-sizing:border-box;
  `;

  imageViewer.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px">
      <strong id="fullImageTitle"></strong>
      <button type="button" id="closeImageViewer"
        style="background:white;color:#222;border:0;border-radius:8px;padding:10px 16px;cursor:pointer">
        Fechar ×
      </button>
    </div>
    <div style="height:calc(100% - 55px);display:flex;justify-content:center;align-items:center">
      <img id="fullImage" alt=""
        style="max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain">
    </div>
  `;

  document.body.appendChild(imageViewer);

  document.addEventListener("click", e => {
    const button = e.target.closest("[data-full-image]");
    if (!button) return;

    document.getElementById("fullImage").src = button.dataset.fullImage;
    document.getElementById("fullImage").alt =
      button.dataset.imageTitle || "Imagem ampliada";
    document.getElementById("fullImageTitle").textContent =
      button.dataset.imageTitle || "Imagem";

    imageViewer.showModal();
  });

  document.getElementById("closeImageViewer").addEventListener("click", () => {
    imageViewer.close();
  });

  imageViewer.addEventListener("click", e => {
    if (e.target === imageViewer) imageViewer.close();
  });

  imageViewer.addEventListener("close", () => {
    document.getElementById("fullImage").src = "";
  });
}

  if (!rows?.length) {
    return '<p class="muted">Nenhum conteúdo publicado nesta seção.</p>';
  }

  return rows.map(x => `
    <article class="content-card">
      <span class="tag">
        ${esc(kind === "event" ? "Atividade" : x.category || "Acervo")}
      </span>

      ${x.image_url ? `
        <button
          type="button"
          data-full-image="${esc(x.image_url)}"
          data-image-title="${esc(x.title)}"
          aria-label="Ampliar imagem: ${esc(x.title)}"
          style="display:block;width:100%;padding:0;border:0;background:none;cursor:zoom-in;"
        >
          <img
            src="${esc(x.image_url)}"
            alt="${esc(x.title)}"
            loading="lazy"
            style="width:100%;height:220px;object-fit:cover;border-radius:12px;margin:12px 0;"
          >
          <small> Clique na imagem para visualizar inteira </small>
        </button>
      ` : ""}

      <h3>${esc(x.title)}</h3>

      <p>${esc(
        kind === "book"
          ? x.author || "Autoria não informada"
          : kind === "news"
            ? x.content
            : x.description || ""
      )}</p>

      ${kind === "event" ? `
        <p>
          ${esc(date(x.event_date))}
          ·
          ${esc(x.location || "Local a confirmar")}
        </p>
      ` : ""}

      ${kind === "book" ? `
        <p>
          ${esc(x.publisher || "")}
          ${x.publication_year ? " · " + esc(x.publication_year) : ""}
        </p>
        <p>${esc(x.status || "Disponibilidade a confirmar")}</p>
        <button type="button" class="btn btn-primary"
          data-request-loan="${esc(x.id)}">
          Solicitar empréstimo
        </button>
      ` : ""}
    </article>
  `).join("");
}

// VISUALIZADOR DE IMAGENS
const imageViewer = document.createElement("dialog");

imageViewer.id = "imageViewer";

imageViewer.style.cssText = `
  width:96vw;
  max-width:1400px;
  height:94vh;
  max-height:94vh;
  padding:16px;
  border:0;
  border-radius:14px;
  background:#111;
  color:white;
  box-sizing:border-box;
`;

imageViewer.innerHTML = `
  <div style="
    display:flex;
    justify-content:space-between;
    align-items:center;
    gap:12px;
    margin-bottom:12px;
  ">
    <strong id="fullImageTitle"></strong>
    <button type="button" id="closeImageViewer"
      style="
        background:white;
        color:#222;
        border:0;
        border-radius:8px;
        padding:10px 16px;
        cursor:pointer;
      ">
      Fechar ×
    </button>
  </div>

  <div style="
    height:calc(100% - 55px);
    display:flex;
    justify-content:center;
    align-items:center;
  ">
    <img id="fullImage"
      alt=""
      style="
        max-width:100%;
        max-height:100%;
        width:auto;
        height:auto;
        object-fit:contain;
      ">
  </div>
`;

document.body.appendChild(imageViewer);

document.addEventListener("click", e => {
  const button = e.target.closest("[data-full-image]");
  if (!button) return;

  $("#fullImage").src = button.dataset.fullImage;
  $("#fullImage").alt = button.dataset.imageTitle || "Imagem ampliada";
  $("#fullImageTitle").textContent =
    button.dataset.imageTitle || "Imagem";

  imageViewer.showModal();
});

$("#closeImageViewer").addEventListener("click", () => {
  imageViewer.close();
});

imageViewer.addEventListener("click", e => {
  if (e.target === imageViewer) imageViewer.close();
});

imageViewer.addEventListener("close", () => {
  $("#fullImage").src = "";
});
