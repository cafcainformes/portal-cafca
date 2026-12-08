
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

const db = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const $ = s => document.querySelector(s);

const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[c]));

const date = v => v
  ? new Date(v).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })
  : "Data a confirmar";

let currentUser = null;
let siteSettings = {};

const settingFields = [
  "hero_eyebrow",
  "hero_title",
  "hero_description",
  "hero_button_agenda",
  "hero_button_about",
  "intro_eyebrow",
  "intro_title",
  "intro_text1",
  "intro_text2",
  "footer_title",
  "footer_description"
];

// MENU E NAVEGAÇÃO
$("#menuToggle").onclick = () => $("#mainNav").classList.toggle("open");
$("#openLogin").onclick = () => $("#loginDialog").showModal();
$("#closeLogin").onclick = () => $("#loginDialog").close();

document.querySelectorAll(".admin-tabs button").forEach(b => {
  b.onclick = () => {
    document.querySelectorAll(".admin-tabs button,.admin-tab")
      .forEach(x => x.classList.remove("active"));
    b.classList.add("active");
    $("#" + b.dataset.tab).classList.add("active");
  };
});

// RECUPERAÇÃO E REDEFINIÇÃO DE SENHA
const recoveryDialog = document.createElement("dialog");
recoveryDialog.id = "recoveryDialog";
recoveryDialog.style.cssText =
  "width:min(420px,90%);border:0;border-radius:14px;padding:28px;box-shadow:0 15px 50px #0004;";

recoveryDialog.innerHTML = `
  <h2>Crie uma nova senha</h2>
  <p>Digite sua nova senha e confirme abaixo.</p>
  <form id="recoveryForm">
    <label for="newPassword">Nova senha</label>
    <input id="newPassword" type="password" autocomplete="new-password"
      required minlength="6"
      style="display:block;width:100%;padding:12px;margin:8px 0 16px;box-sizing:border-box;">
    <label for="confirmPassword">Confirme a nova senha</label>
    <input id="confirmPassword" type="password" autocomplete="new-password"
      required minlength="6"
      style="display:block;width:100%;padding:12px;margin:8px 0 16px;box-sizing:border-box;">
    <p id="recoveryStatus" role="status"></p>
    <button type="submit">Salvar nova senha</button>
    <button type="button" id="finishRecovery" style="margin-left:8px;">
      Voltar ao login
    </button>
  </form>
`;

document.body.appendChild(recoveryDialog);

db.auth.onAuthStateChange((event, session) => {
  if (event === "PASSWORD_RECOVERY" && session) {
    recoveryDialog.showModal();
  }
});

$("#recoveryForm").addEventListener("submit", async e => {
  e.preventDefault();

  const password = $("#newPassword").value;
  const confirmation = $("#confirmPassword").value;
  const status = $("#recoveryStatus");

  if (password !== confirmation) {
    status.textContent = "As senhas não coincidem.";
    return;
  }

  status.textContent = "Salvando nova senha...";

  const { error } = await db.auth.updateUser({ password });

  if (error) {
    status.textContent = "Não foi possível alterar a senha: " + error.message;
    return;
  }

  status.textContent =
    "Senha alterada com sucesso! Clique em Voltar ao login.";

  $("#recoveryForm button[type=submit]").disabled = true;
});

$("#finishRecovery").addEventListener("click", async () => {
  await db.auth.signOut();
  recoveryDialog.close();
  $("#loginStatus").textContent =
    "Sua senha foi atualizada. Entre com a nova senha.";
  $("#loginDialog").showModal();
});

// PERSONALIZAÇÃO DO SITE
function applySiteSettings(settings = {}) {
  siteSettings = settings;

  for (const key of settingFields) {
    const element = document.querySelector(`[data-setting="${key}"]`);

    if (element && settings[key] !== undefined && settings[key] !== null) {
      element.textContent = settings[key];
    }
  }

  const hero = $(".hero");

  if (hero && settings.hero_image_url) {
    const safeUrl = settings.hero_image_url.replace(/["\\\n\r]/g, "");

    hero.style.backgroundImage =
      `linear-gradient(90deg, rgba(20,35,30,.88), rgba(20,35,30,.35)), url("${safeUrl}")`;

    hero.style.backgroundSize = "cover";
    hero.style.backgroundPosition = "center";
  }
}

async function loadSiteSettings() {
  const { data, error } = await db
    .from("site_settings")
    .select("content")
    .eq("id", true)
    .maybeSingle();

  if (error) {
    console.error("Erro ao carregar personalização:", error);
    return {};
  }

  const settings = data?.content || {};
  applySiteSettings(settings);

  return settings;
}

async function fillSettingsForm() {
  const form = $("#siteSettingsForm");
  if (!form) return;

  const settings = await loadSiteSettings();

  for (const key of settingFields) {
    if (form.elements[key]) {
      form.elements[key].value = settings[key] ?? "";
    }
  }
}

$("#siteSettingsForm").addEventListener("submit", async e => {
  e.preventDefault();

  const form = e.currentTarget;
  const status = $("#siteSettingsStatus");
  const button = form.querySelector('button[type="submit"]');

  status.textContent = "Salvando personalização...";
  button.disabled = true;

  try {
    const settings = { ...siteSettings };

    for (const key of settingFields) {
      settings[key] = form.elements[key].value.trim();
    }

    const imageFile = form.elements.hero_image.files[0];

    if (imageFile) {
      if (!imageFile.type.startsWith("image/")) {
        throw new Error("Selecione um arquivo de imagem válido.");
      }

      if (imageFile.size > 5 * 1024 * 1024) {
        throw new Error("A imagem deve ter no máximo 5 MB.");
      }

      const extension = imageFile.name.split(".").pop().toLowerCase();
      const allowed = ["jpg", "jpeg", "png", "webp"];

      if (!allowed.includes(extension)) {
        throw new Error("Use uma imagem JPG, PNG ou WEBP.");
      }

      const path = `capa-${Date.now()}.${extension}`;

      const { error: uploadError } = await db.storage
        .from("cafca-site-assets")
        .upload(path, imageFile, {
          cacheControl: "3600",
          upsert: false
        });

      if (uploadError) throw uploadError;

      const { data: publicData } = db.storage
        .from("cafca-site-assets")
        .getPublicUrl(path);

      settings.hero_image_url = publicData.publicUrl;
    }

    const { error } = await db
      .from("site_settings")
      .upsert({
        id: true,
        content: settings,
        updated_at: new Date().toISOString()
      }, { onConflict: "id" });

    if (error) throw error;

    siteSettings = settings;
    applySiteSettings(settings);
    form.elements.hero_image.value = "";

    status.textContent =
      "Personalização salva e publicada com sucesso!";

  } catch (error) {
    console.error("Erro ao salvar personalização:", error);

    status.textContent =
      "Não foi possível salvar: " +
      (error.message || "Verifique as permissões.");

  } finally {
    button.disabled = false;
  }
});

// CARDS PÚBLICOS
function cards(rows, kind) {
  if (!rows?.length) {
    return '<p class="muted">Nenhum conteúdo publicado nesta seção.</p>';
  }

  return rows.map(x => `
    <article class="content-card">
      <span class="tag">${esc(kind === "event" ? "Atividade" : x.category || "Acervo")}</span>
      <h3>${esc(x.title)}</h3>
      <p>${esc(
        kind === "book"
          ? x.author || "Autoria não informada"
          : kind === "news"
            ? x.content
            : x.description || ""
      )}</p>

      ${kind === "event" ? `
        <p>${esc(date(x.event_date))} · ${esc(x.location || "Local a confirmar")}</p>
      ` : ""}

      ${kind === "book" ? `
        <p>${esc(x.publisher || "")} ${x.publication_year ? "· " + esc(x.publication_year) : ""}</p>
        <p>${esc(x.status || "Disponibilidade a confirmar")}</p>
      ` : ""}
    </article>
  `).join("");
}

// CARREGAMENTO DO SITE
async function loadPublic() {
  await loadSiteSettings();

  const specs = [
    ["events", "#events", "event", "event_date"],
    ["books", "#books", "book", "title"],
    ["documents", "#documents", "doc", "created_at"],
    ["news", "#news", "news", "created_at"]
  ];

  for (const [table, target, kind, order] of specs) {
    let q = db.from(table).select("*");

    if (table !== "books") {
      q = q.eq("published", true);
    }

    q = q.order(order, { ascending: table === "events" });

    const { data, error } = await q;

    if (error) {
      $(target).innerHTML =
        '<p class="muted">Não foi possível carregar esta seção no momento.</p>';

      console.error("Erro ao carregar " + table + ":", error);
      continue;
    }

    if (kind === "event" || kind === "book" || kind === "news") {
      $(target).innerHTML = cards(data, kind);
    }

    if (kind === "doc") {
      $(target).innerHTML = data?.length
        ? data.map(x => `
          <div class="document-row">
            <div>
              <b>${esc(x.title)}</b>
              <p>${esc(x.description || "Documento do CAFCA")}</p>
            </div>
            <a href="${esc(x.file_url || "#")}" target="_blank" rel="noopener">
              Abrir documento ↗
            </a>
          </div>
        `).join("")
        : '<p class="muted">Nenhum documento publicado.</p>';
    }

    if (kind === "book") {
      window.bookRows = data || [];
    }
  }
}

// PESQUISA DA BIBLIOTECA
$("#bookSearch").addEventListener("input", () => {
  const q = $("#bookSearch").value.toLowerCase();

  $("#books").innerHTML = cards(
    (window.bookRows || []).filter(x =>
      (x.title + " " + (x.author || "") + " " + (x.category || ""))
        .toLowerCase()
        .includes(q)
    ),
    "book"
  );
});

// FORMULÁRIOS PÚBLICOS
async function publicForm(id, table, required, statusId) {
  $(id).addEventListener("submit", async e => {
    e.preventDefault();

    const form = e.currentTarget;
    const payload = Object.fromEntries(new FormData(form));

    if (!payload[required]?.trim()) return;

    const { error } = await db.from(table).insert(payload);

    $(statusId).textContent = error
      ? "Não foi possível enviar agora. Tente novamente mais tarde."
      : "Recebemos sua mensagem. Obrigado por entrar em contato com o CAFCA.";

    if (error) {
      console.error("Erro no formulário público:", error);
    } else {
      form.reset();
    }
  });
}

publicForm("#requestForm", "student_requests", "message", "#requestStatus");
publicForm("#occurrenceForm", "occurrences", "description", "#occurrenceStatus");

// RECUPERAÇÃO DE SENHA POR E-MAIL
$("#forgotPassword").onclick = async () => {
  const email = $("#loginForm").elements.email.value.trim();

  if (!email) {
    $("#loginStatus").textContent =
      "Informe seu e-mail para receber o link de recuperação.";
    return;
  }

  const { error } = await db.auth.resetPasswordForEmail(email, {
    redirectTo: location.origin
  });

  $("#loginStatus").textContent = error
    ? "Não foi possível enviar agora. Aguarde o limite de envio e tente novamente."
    : "Se o e-mail estiver cadastrado, você receberá instruções para redefinir a senha.";
};

// LOGIN ADMINISTRATIVO
$("#loginForm").onsubmit = async e => {
  e.preventDefault();

  const f = Object.fromEntries(new FormData(e.currentTarget));

  const { data, error } = await db.auth.signInWithPassword({
    email: f.email,
    password: f.password
  });

  if (error) {
    $("#loginStatus").textContent =
      "Não foi possível entrar. Confira os dados ou recupere a senha.";
    return;
  }

  const { data: p, error: pe } = await db
    .from("profiles")
    .select("role,full_name")
    .eq("id", data.user.id)
    .single();

  if (pe || p?.role !== "admin") {
    await db.auth.signOut();

    $("#loginStatus").textContent =
      "Esta conta não possui acesso administrativo.";
    return;
  }

  currentUser = data.user;

  $("#loginDialog").close();
  $("#admin").classList.remove("hidden");
  $("#adminEmail").textContent = data.user.email;

  await loadAdmin();
  await fillSettingsForm();
};

// SAIR DA ÁREA ADMINISTRATIVA
$("#logout").onclick = async () => {
  await db.auth.signOut();

  currentUser = null;
  $("#admin").classList.add("hidden");
};

// EXCLUIR REGISTROS
async function removeRow(table, id) {
  if (!confirm("Tem certeza de que deseja excluir este registro?")) return;

  const { error } = await db.from(table).delete().eq("id", id);

  if (error) {
    console.error("Erro ao excluir:", error);
    alert("Não foi possível excluir: " + error.message);
  } else {
    await loadAdmin();
    await loadPublic();
  }
}

// EDITAR REGISTROS
async function editRow(table, row) {
  const fields = {
    events: [
      ["title", "Título"],
      ["description", "Descrição"],
      ["event_date", "Data e horário (formato ISO, ou deixe vazio)"],
      ["location", "Local"]
    ],
    books: [
      ["title", "Título"],
      ["author", "Autor"],
      ["publisher", "Editora"],
      ["publication_year", "Ano de publicação"],
      ["category", "Categoria"],
      ["status", "Disponibilidade"]
    ],
    news: [
      ["title", "Título"],
      ["content", "Conteúdo"]
    ]
  };

  const selectedFields = fields[table];

  if (!selectedFields) {
    alert("A edição ainda não está disponível para este tipo de registro.");
    return;
  }

  const changes = {};

  for (const [key, label] of selectedFields) {
    const current = row[key] ?? "";

    const value = prompt(
      "Editar " + label + ":\n\nPara manter o valor atual, não altere o texto.",
      current
    );

    if (value === null) return;

    if (value !== String(current)) {
      changes[key] = value.trim();
    }
  }

  if (Object.keys(changes).length === 0) {
    alert("Nenhuma alteração foi feita.");
    return;
  }

  if (table === "events" && changes.event_date) {
    const parsedDate = new Date(changes.event_date);

    if (Number.isNaN(parsedDate.getTime())) {
      alert("A data informada não é válida. Nenhuma alteração foi salva.");
      return;
    }

    changes.event_date = parsedDate.toISOString();
  }

  if (table === "events" && changes.event_date === "") {
    changes.event_date = null;
  }

  if (table === "books" && changes.publication_year !== undefined) {
    if (changes.publication_year === "") {
      changes.publication_year = null;
    } else {
      const year = Number(changes.publication_year);

      if (!Number.isInteger(year) || year < 0) {
        alert("Informe um ano válido.");
        return;
      }

      changes.publication_year = year;
    }
  }

  const { error } = await db
    .from(table)
    .update(changes)
    .eq("id", row.id);

  if (error) {
    console.error("Erro ao editar registro:", error);

    alert("Não foi possível salvar as alterações: " + error.message);
    return;
  }

  alert("Registro atualizado com sucesso!");

  await loadAdmin();
  await loadPublic();
}

// LISTAS ADMINISTRATIVAS
function manage(target, rows, table, titleField, bodyField) {
  const editable = ["events", "books", "news"].includes(table);

  $(target).innerHTML = rows?.length
    ? rows.map(x => `
      <article class="manage-item">
        <strong>${esc(x[titleField] || "Registro")}</strong>
        <p>${esc(x[bodyField] || "")}</p>
        <small>${esc(date(x.created_at))}</small>

        <div class="manage-actions">
          ${editable ? `
            <button type="button" data-edit="${esc(x.id)}">Editar</button>
          ` : ""}

          <button type="button" class="danger"
            data-delete="${esc(x.id)}"
            data-table="${table}">
            Excluir
          </button>
        </div>
      </article>
    `).join("")
    : '<p class="muted">Nenhum registro.</p>';

  $(target).querySelectorAll("[data-delete]").forEach(b => {
    b.onclick = () => removeRow(b.dataset.table, b.dataset.delete);
  });

  $(target).querySelectorAll("[data-edit]").forEach(b => {
    b.onclick = () => {
      const row = rows.find(x => String(x.id) === b.dataset.edit);

      if (row) editRow(table, row);
    };
  });
}

// BUSCAR DADOS
async function fetchTable(table, order = "created_at") {
  const { data, error } = await db
    .from(table)
    .select("*")
    .order(order, { ascending: false });

  if (error) {
    console.error("Erro ao buscar " + table + ":", error);
    return [];
  }

  return data || [];
}

// CARREGAR PAINEL ADMINISTRATIVO
async function loadAdmin() {
  const [ev, bo, nw, dc, req, occ, loans] = await Promise.all([
    fetchTable("events", "event_date"),
    fetchTable("books", "title"),
    fetchTable("news"),
    fetchTable("documents"),
    fetchTable("student_requests"),
    fetchTable("occurrences"),
    fetchTable("book_loans")
  ]);

  manage("#manageEvents", ev, "events", "title", "description");
  manage("#manageBooks", bo, "books", "title", "author");
  manage("#manageNews", nw, "news", "title", "content");
  manage("#manageDocs", dc, "documents", "title", "description");
  manage("#manageRequests", req, "student_requests", "category", "message");
  manage("#manageOccurrences", occ, "occurrences", "category", "description");
  manage("#manageLoans", loans, "book_loans", "status", "borrower_name");
}

// CADASTRAR EVENTOS, LIVROS E NOTÍCIAS
async function insertForm(id, table, transform = {}) {
  $(id).onsubmit = async e => {
    e.preventDefault();

    const form = e.currentTarget;
    const f = Object.fromEntries(new FormData(form));

    Object.assign(f, transform);

    // EVENTOS E NOTÍCIAS POSSUEM A COLUNA published.
    // A TABELA BOOKS NÃO RECEBE ESSE CAMPO.
    if (table === "books") {
      delete f.published;
    } else {
      f.published = true;
    }

    // TRATAR ANO DE PUBLICAÇÃO DOS LIVROS.
    if (table === "books" && "publication_year" in f) {
      if (f.publication_year === "") {
        f.publication_year = null;
      } else {
        const year = Number(f.publication_year);

        if (!Number.isInteger(year) || year < 0) {
          alert("Informe um ano de publicação válido.");
          return;
        }

        f.publication_year = year;
      }
    }

    // TRATAR DATA DOS EVENTOS.
    if (table === "events") {
      if (!f.event_date) {
        f.event_date = null;
      } else {
        const parsedDate = new Date(f.event_date);

        if (Number.isNaN(parsedDate.getTime())) {
          alert("Informe uma data válida.");
          return;
        }

        f.event_date = parsedDate.toISOString();
      }
    }

    const button = form.querySelector('button[type="submit"]');

    if (button) button.disabled = true;

    try {
      const { error } = await db.from(table).insert(f);

      if (error) {
        console.error("Erro ao cadastrar em " + table + ":", error);

        alert(
          "Não foi possível salvar.\n\n" +
          "Detalhe do erro: " + error.message
        );

        return;
      }

      form.reset();

      await loadPublic();
      await loadAdmin();

      alert(
        table === "books"
          ? "Exemplar cadastrado com sucesso!"
          : "Conteúdo salvo e publicado."
      );

    } catch (error) {
      console.error("Erro inesperado no cadastro:", error);

      alert(
        "Ocorreu um erro inesperado: " +
        (error.message || "Tente novamente.")
      );

    } finally {
      if (button) button.disabled = false;
    }
  };
}

insertForm("#eventForm", "events");
insertForm("#bookForm", "books");
insertForm("#newsForm", "news");

// PUBLICAR DOCUMENTOS
$("#documentForm").onsubmit = async e => {
  e.preventDefault();

  const form = e.currentTarget;
  const f = new FormData(form);
  const file = f.get("file");

  if (!file?.size) {
    alert("Selecione um arquivo antes de publicar.");
    return;
  }

  const path =
    `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "-")}`;

  const up = await db.storage
    .from("cafca-documents")
    .upload(path, file, { upsert: false });

  if (up.error) {
    console.error("Erro ao enviar documento:", up.error);

    alert("Falha ao enviar arquivo: " + up.error.message);
    return;
  }

  const { data } = db.storage
    .from("cafca-documents")
    .getPublicUrl(path);

  const { error } = await db.from("documents").insert({
    title: f.get("title"),
    description: f.get("description"),
    file_url: data.publicUrl,
    published: true
  });

  if (error) {
    console.error("Erro ao registrar documento:", error);

    alert(
      "Arquivo enviado, mas não foi possível registrar o documento: " +
      error.message
    );

    return;
  }

  form.reset();

  await loadPublic();
  await loadAdmin();

  alert("Documento publicado.");
};

// INICIALIZAÇÃO
loadPublic();
