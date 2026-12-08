
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

const db = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const $ = s => document.querySelector(s);

const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
}[c]));

const date = v => v
  ? new Date(v).toLocaleString("pt-BR", {
      dateStyle: "short",
      timeStyle: "short"
    })
  : "Data a confirmar";

const dateOnly = v => v
  ? new Date(v + "T12:00:00").toLocaleDateString("pt-BR")
  : "Não informada";

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + "T12:00:00");
  return !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value;
}

let currentUser = null;
let siteSettings = {};
window.bookRows = [];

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

// ============================================
// NOTIFICAÇÕES
// ============================================

async function sendLoanNotification(loanId, event) {
  try {
    const { data, error } = await db.functions.invoke(
      "enviar-email-cafca",
      { body: { loanId, event } }
    );

    if (error) throw error;
    if (!data?.success) {
      throw new Error(data?.error || "O envio não foi confirmado.");
    }

    console.info("Notificação de empréstimo enviada:", event);
    return true;
  } catch (error) {
    console.error("Falha ao enviar notificação de empréstimo:", error);
    return false;
  }
}

async function sendPublicFormNotification(type, payload) {
  try {
    const { data, error } = await db.functions.invoke(
      "enviar-email-cafca",
      { body: { type, data: payload } }
    );

    if (error) throw error;
    if (!data?.success) {
      throw new Error(data?.error || "O envio não foi confirmado.");
    }

    console.info("Notificação de formulário enviada:", type);
    return true;
  } catch (error) {
    console.error("Falha ao notificar o CAFCA:", error);
    return false;
  }
}

// ============================================
// ENVIO DE IMAGENS PARA NOTÍCIAS E AGENDA
// ============================================

async function uploadContentImage(file) {
  if (!file || !file.size) return null;

  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp"
  ];

  if (!allowedTypes.includes(file.type)) {
    throw new Error("Use uma imagem JPG, PNG ou WEBP.");
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error("A imagem deve ter no máximo 5 MB.");
  }

  const extensions = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp"
  };

  const extension = extensions[file.type];
  const path = `publicacoes/${crypto.randomUUID()}.${extension}`;

  const { error } = await db.storage
    .from("imagens-cafca")
    .upload(path, file, {
      cacheControl: "3600",
      upsert: false
    });

  if (error) throw error;

  const { data } = db.storage
    .from("imagens-cafca")
    .getPublicUrl(path);

  return data.publicUrl;
}

// ============================================
// MENU E NAVEGAÇÃO
// ============================================

$("#menuToggle").onclick = () => {
  $("#mainNav").classList.toggle("open");
};

$("#openLogin").onclick = () => {
  $("#loginDialog").showModal();
};

$("#closeLogin").onclick = () => {
  $("#loginDialog").close();
};

document.querySelectorAll(".admin-tabs button").forEach(button => {
  button.onclick = () => {
    document.querySelectorAll(".admin-tabs button,.admin-tab")
      .forEach(element => element.classList.remove("active"));

    button.classList.add("active");
    $("#" + button.dataset.tab).classList.add("active");
  };
});

// ============================================
// RECUPERAÇÃO E REDEFINIÇÃO DE SENHA
// ============================================

const recoveryDialog = document.createElement("dialog");

recoveryDialog.id = "recoveryDialog";
recoveryDialog.style.cssText =
  "width:min(420px,90%);border:0;border-radius:14px;padding:28px;box-shadow:0 15px 50px #0004;";

recoveryDialog.innerHTML = `
  <h2>Crie uma nova senha</h2>
  <p>Digite sua nova senha e confirme abaixo.</p>

  <form id="recoveryForm">
    <label for="newPassword">Nova senha</label>
    <input id="newPassword" type="password"
      autocomplete="new-password" required minlength="6"
      style="display:block;width:100%;padding:12px;margin:8px 0 16px;box-sizing:border-box;">

    <label for="confirmPassword">Confirme a nova senha</label>
    <input id="confirmPassword" type="password"
      autocomplete="new-password" required minlength="6"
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

// ============================================
// PERSONALIZAÇÃO DO SITE
// ============================================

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

    status.textContent = "Personalização salva e publicada com sucesso!";
  } catch (error) {
    console.error("Erro ao salvar personalização:", error);
    status.textContent =
      "Não foi possível salvar: " + (error.message || "Verifique as permissões.");
  } finally {
    button.disabled = false;
  }
});

// ============================================
// FORMULÁRIO PÚBLICO DE EMPRÉSTIMO
// ============================================

const loanDialog = document.createElement("dialog");

loanDialog.id = "loanDialog";
loanDialog.style.cssText = `
  width:min(480px,92%);
  max-height:90vh;
  overflow-y:auto;
  border:0;
  border-radius:16px;
  padding:28px;
  box-shadow:0 15px 50px #0004;
`;

loanDialog.innerHTML = `
  <form id="publicLoanForm">
    <button type="button" id="closeLoanDialog" style="float:right;">Fechar ×</button>
    <p class="eyebrow">BIBLIOTECA DO CAFCA</p>
    <h2>Solicitar empréstimo</h2>
    <p id="selectedBookTitle"></p>
    <input type="hidden" name="book_id" required>

    <label for="loanBorrowerName">Nome completo</label>
    <input id="loanBorrowerName" name="borrower_name" type="text"
      autocomplete="name" minlength="2" maxlength="150" required
      style="display:block;width:100%;padding:12px;margin:8px 0 16px;box-sizing:border-box;">

    <label for="loanBorrowerEmail">E-mail institucional</label>
    <input id="loanBorrowerEmail" name="borrower_email" type="email"
      autocomplete="email" maxlength="254" required
      style="display:block;width:100%;padding:12px;margin:8px 0 16px;box-sizing:border-box;">

    <label for="loanBorrowerRegistration">Número de matrícula</label>
    <input id="loanBorrowerRegistration" name="borrower_registration"
      type="text" minlength="3" maxlength="40" required
      style="display:block;width:100%;padding:12px;margin:8px 0 16px;box-sizing:border-box;">

    <p class="fineprint">
      O envio deste formulário registra uma solicitação.
      A aprovação será realizada pela gestão do CAFCA.
      A retirada e a devolução serão combinadas presencialmente.
    </p>

    <button type="submit" class="btn btn-primary" style="width:100%;">
      Enviar solicitação
    </button>

    <p id="publicLoanStatus" role="status" aria-live="polite"></p>
  </form>
`;

document.body.appendChild(loanDialog);

$("#closeLoanDialog").onclick = () => loanDialog.close();

// ============================================
// CARDS PÚBLICOS
// ============================================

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
        <img
          src="${esc(x.image_url)}"
          alt="${esc(x.title)}"
          loading="lazy"
          style="
            width:100%;
            height:220px;
            object-fit:cover;
            border-radius:12px;
            margin:12px 0;
          "
        >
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

// ============================================
// CARREGAMENTO DO SITE
// ============================================

async function loadPublic() {
  await loadSiteSettings();

  const specs = [
    ["events", "#events", "event", "display_order"],
    ["books", "#books", "book", "title"],
    ["documents", "#documents", "doc", "created_at"],
    ["news", "#news", "news", "created_at"]
  ];

  for (const [table, target, kind, order] of specs) {
    let q = db.from(table).select("*");

    if (table !== "books") {
      q = q.eq("published", true);
    }

    if (table === "events") {
      q = q
        .order("display_order", { ascending: true })
        .order("event_date", {
          ascending: true,
          nullsFirst: false
        });
    } else {
      q = q.order(order, {
        ascending: table === "books"
      });
    }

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

// ============================================
// PESQUISA DA BIBLIOTECA
// ============================================

$("#bookSearch").addEventListener("input", () => {
  const q = $("#bookSearch").value.toLowerCase();

  const filtered = (window.bookRows || []).filter(x =>
    (
      (x.title || "") + " " +
      (x.author || "") + " " +
      (x.category || "")
    ).toLowerCase().includes(q)
  );

  $("#books").innerHTML = cards(filtered, "book");
});

// ============================================
// ABRIR SOLICITAÇÃO DE EMPRÉSTIMO
// ============================================

$("#books").addEventListener("click", e => {
  const button = e.target.closest("[data-request-loan]");
  if (!button) return;

  const book = (window.bookRows || []).find(
    x => String(x.id) === button.dataset.requestLoan
  );

  if (!book) {
    alert("Não foi possível localizar este livro.");
    return;
  }

  const form = $("#publicLoanForm");
  form.reset();
  form.elements.book_id.value = book.id;

  $("#selectedBookTitle").textContent = "Livro escolhido: " + book.title;
  $("#publicLoanStatus").textContent = "";

  const submit = form.querySelector('button[type="submit"]');
  submit.disabled = false;
  submit.textContent = "Enviar solicitação";

  loanDialog.showModal();
});

// ============================================
// ENVIAR SOLICITAÇÃO AO SUPABASE
// ============================================

$("#publicLoanForm").addEventListener("submit", async e => {
  e.preventDefault();

  const form = e.currentTarget;
  const button = form.querySelector('button[type="submit"]');
  const status = $("#publicLoanStatus");
  const payload = Object.fromEntries(new FormData(form));

  payload.borrower_name = payload.borrower_name.trim();
  payload.borrower_email = payload.borrower_email.trim();
  payload.borrower_registration = payload.borrower_registration.trim();
  payload.status = "Solicitado";

  if (
    !payload.book_id ||
    payload.borrower_name.length < 2 ||
    payload.borrower_email.length < 5 ||
    payload.borrower_registration.length < 3
  ) {
    status.textContent = "Confira os dados preenchidos antes de enviar.";
    return;
  }

  button.disabled = true;
  status.textContent = "Enviando solicitação...";

  try {
    const { error } = await db.from("book_loans").insert(payload);
    if (error) throw error;

    status.textContent =
      "Solicitação recebida! A gestão do CAFCA fará a avaliação e combinará a retirada.";

    form.reset();
    button.textContent = "Solicitação enviada";
  } catch (error) {
    console.error("Erro ao solicitar empréstimo:", error);
    status.textContent =
      "Não foi possível enviar a solicitação. Tente novamente mais tarde.";
    button.disabled = false;
  }
});

// ============================================
// FORMULÁRIOS PÚBLICOS E NOTIFICAÇÕES
// ============================================

async function publicForm(id, table, required, statusId) {
  const formElement = $(id);

  if (!formElement) {
    console.warn("Formulário não encontrado:", id);
    return;
  }

  formElement.addEventListener("submit", async e => {
    e.preventDefault();

    const form = e.currentTarget;
    const status = $(statusId);
    const button = form.querySelector('button[type="submit"]');
    const formData = new FormData(form);

    const payload = {
      name: String(formData.get("name") || "").trim(),
      email: String(formData.get("email") || "").trim(),
      phone: String(formData.get("phone") || "").trim(),
      category: String(formData.get("category") || "").trim()
    };

    const isOccurrence = table === "occurrences";

    if (isOccurrence) {
      payload.location = String(formData.get("location") || "").trim();
      payload.description = String(formData.get("description") || "").trim();
    } else {
      payload.message = String(formData.get("message") || "").trim();
    }

    const message = isOccurrence ? payload.description : payload.message;

    if (!message || message.length < 10) {
      status.textContent = "Escreva uma mensagem com pelo menos 10 caracteres.";
      return;
    }

    if (message.length > 15000) {
      status.textContent = "A mensagem ultrapassa o limite permitido.";
      return;
    }

    if (!isOccurrence && !payload.email) {
      status.textContent = "Informe seu e-mail para enviar a mensagem.";
      return;
    }

    if (
      payload.email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)
    ) {
      status.textContent = "Informe um endereço de e-mail válido.";
      return;
    }

    if (isOccurrence && !payload.email && !payload.phone) {
      status.textContent =
        "Informe um e-mail ou telefone para que o CAFCA possa entrar em contato, se necessário.";
      return;
    }

    if (button) button.disabled = true;
    status.textContent = "Enviando sua mensagem...";

    try {
      const { error: insertError } = await db.from(table).insert(payload);
      if (insertError) throw insertError;

      const notificationType = isOccurrence
        ? "new_occurrence"
        : "new_request";

      const emailSent = await sendPublicFormNotification(
        notificationType,
        payload
      );

      form.reset();

      status.textContent = emailSent
        ? "Sua mensagem foi recebida e registrada. A equipe do CAFCA também foi notificada por e-mail. Obrigado por entrar em contato!"
        : "Sua mensagem foi registrada no portal, mas não foi possível confirmar o envio da notificação por e-mail à equipe do CAFCA.";
    } catch (error) {
      console.error("Erro ao registrar formulário público:", error);
      status.textContent =
        "Não foi possível registrar sua mensagem. Confira os campos e tente novamente.";
    } finally {
      if (button) button.disabled = false;
    }
  });
}

publicForm("#requestForm", "student_requests", "message", "#requestStatus");
publicForm("#occurrenceForm", "occurrences", "description", "#occurrenceStatus");

// ============================================
// RECUPERAÇÃO DE SENHA POR E-MAIL
// ============================================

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

// ============================================
// LOGIN ADMINISTRATIVO
// ============================================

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

  const { data: profile, error: profileError } = await db
    .from("profiles")
    .select("role,full_name")
    .eq("id", data.user.id)
    .single();

  if (profileError || profile?.role !== "admin") {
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

// ============================================
// SAIR DA ÁREA ADMINISTRATIVA
// ============================================

$("#logout").onclick = async () => {
  await db.auth.signOut();
  currentUser = null;
  $("#admin").classList.add("hidden");
};

// ============================================
// EXCLUIR REGISTROS
// ============================================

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

// ============================================
// EDITAR REGISTROS
// ============================================

async function editRow(table, row) {
  const fields = {
    events: [
      ["title", "Título"],
      ["description", "Descrição"],
      ["event_date", "Data e horário (formato ISO, ou deixe vazio)"],
      ["location", "Local"],
      ["display_order", "Ordem de exibição (0 = primeiro)"]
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

  if (table === "events" && changes.display_order !== undefined) {
    const order = Number(changes.display_order);

    if (
      changes.display_order === "" ||
      !Number.isInteger(order) ||
      order < 0
    ) {
      alert("Informe uma ordem válida, usando número inteiro igual ou maior que zero.");
      return;
    }

    changes.display_order = order;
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

// ============================================
// LISTAS ADMINISTRATIVAS
// ============================================

function manage(target, rows, table, titleField, bodyField) {
  const editable = ["events", "books", "news"].includes(table);

  $(target).innerHTML = rows?.length
    ? rows.map(x => {
        const isPublicMessage = [
          "student_requests",
          "occurrences"
        ].includes(table);

        const contactEmail = x.email || x.contact || "";

        const extraDetails = isPublicMessage ? `
          <div class="admin-message-details">
            ${x.name ? `<p><b>Nome:</b> ${esc(x.name)}</p>` : ""}
            ${contactEmail ? `<p><b>E-mail:</b> ${esc(contactEmail)}</p>` : ""}
            ${x.phone ? `<p><b>Telefone:</b> ${esc(x.phone)}</p>` : ""}
            ${x.location ? `<p><b>Local:</b> ${esc(x.location)}</p>` : ""}
          </div>
        ` : "";

        const eventOrderControl = table === "events" ? `
          <div style="
            display:flex;
            align-items:center;
            gap:10px;
            flex-wrap:wrap;
            margin:14px 0;
            padding:12px;
            background:#f1f5f2;
            border-radius:10px;
          ">
            <label style="font-weight:600;">
              Ordem na agenda:
              <input
                type="number"
                min="0"
                step="1"
                value="${Number(x.display_order ?? 0)}"
                data-order-input="${esc(x.id)}"
                style="
                  width:85px;
                  padding:9px;
                  margin-left:6px;
                  border:1px solid #bbb;
                  border-radius:6px;
                "
              >
            </label>

            <button
              type="button"
              data-save-order="${esc(x.id)}"
            >
              Salvar ordem
            </button>
          </div>
        ` : "";

        const imageControl = ["events", "news"].includes(table) ? `
          <div style="
            margin:14px 0;
            padding:12px;
            background:#f1f5f2;
            border-radius:10px;
          ">
            <strong>Imagem da publicação</strong>

            ${x.image_url ? `
              <img
                src="${esc(x.image_url)}"
                alt="Imagem atual de ${esc(x[titleField])}"
                loading="lazy"
                style="
                  display:block;
                  width:100%;
                  max-width:360px;
                  max-height:200px;
                  object-fit:cover;
                  border-radius:10px;
                  margin:10px 0;
                "
              >
              <button
                type="button"
                class="danger"
                data-remove-image="${esc(x.id)}"
              >
                Retirar imagem
              </button>
            ` : `
              <p class="muted">Nenhuma imagem cadastrada.</p>
            `}

            <label style="display:block;margin-top:10px;">
              ${x.image_url ? "Substituir imagem:" : "Adicionar imagem:"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                data-image-upload="${esc(x.id)}"
                style="display:block;margin-top:8px;"
              >
            </label>

            <small>JPG, PNG ou WEBP. Tamanho máximo: 5 MB.</small>
          </div>
        ` : "";

        return `
          <article class="manage-item">
            <strong>${esc(x[titleField] || "Registro")}</strong>

            ${eventOrderControl}

            ${imageControl}

            ${extraDetails}

            <p style="white-space:pre-wrap">
              ${esc(x[bodyField] || "")}
            </p>

            <small>${esc(date(x.created_at))}</small>

            <div class="manage-actions">
              ${editable ? `
                <button type="button" data-edit="${esc(x.id)}">
                  Editar
                </button>
              ` : ""}

              <button
                type="button"
                class="danger"
                data-delete="${esc(x.id)}"
                data-table="${table}"
              >
                Excluir
              </button>
            </div>
          </article>
        `;
      }).join("")
    : '<p class="muted">Nenhum registro.</p>';

  // Excluir registros
  $(target).querySelectorAll("[data-delete]").forEach(button => {
    button.onclick = () => {
      removeRow(button.dataset.table, button.dataset.delete);
    };
  });

  // Editar registros
  $(target).querySelectorAll("[data-edit]").forEach(button => {
    button.onclick = () => {
      const row = rows.find(x => String(x.id) === button.dataset.edit);
      if (row) editRow(table, row);
    };
  });

  // Salvar diretamente a ordem da atividade
  $(target).querySelectorAll("[data-save-order]").forEach(button => {
    button.onclick = async () => {
      const id = button.dataset.saveOrder;

      const input = $(target).querySelector(
        `[data-order-input="${CSS.escape(id)}"]`
      );

      const value = input?.value.trim();

      if (
        value === "" ||
        !Number.isInteger(Number(value)) ||
        Number(value) < 0
      ) {
        alert("Informe um número inteiro igual ou maior que zero.");
        return;
      }

      button.disabled = true;
      button.textContent = "Salvando...";

      try {
        const { error } = await db
          .from("events")
          .update({ display_order: Number(value) })
          .eq("id", id);

        if (error) throw error;

        alert("Ordem da atividade atualizada com sucesso!");

        await loadAdmin();
        await loadPublic();

      } catch (error) {
        console.error("Erro ao atualizar ordem:", error);
        alert("Não foi possível salvar a ordem: " + error.message);

        button.disabled = false;
        button.textContent = "Salvar ordem";
      }
    };
  });

  // Adicionar ou substituir imagem
  $(target).querySelectorAll("[data-image-upload]").forEach(input => {
    input.addEventListener("change", async () => {
      const file = input.files?.[0];
      if (!file) return;

      const id = input.dataset.imageUpload;

      input.disabled = true;

      try {
        const imageUrl = await uploadContentImage(file);

        const { error } = await db
          .from(table)
          .update({ image_url: imageUrl })
          .eq("id", id);

        if (error) throw error;

        alert("Imagem salva com sucesso!");

        await loadAdmin();
        await loadPublic();

      } catch (error) {
        console.error("Erro ao enviar imagem:", error);
        alert("Não foi possível salvar a imagem: " + error.message);
        input.disabled = false;
      }
    });
  });

  // Retirar imagem da publicação
  $(target).querySelectorAll("[data-remove-image]").forEach(button => {
    button.onclick = async () => {
      const id = button.dataset.removeImage;

      if (!confirm("Deseja retirar a imagem desta publicação?")) return;

      button.disabled = true;

      try {
        const { error } = await db
          .from(table)
          .update({ image_url: null })
          .eq("id", id);

        if (error) throw error;

        alert("Imagem retirada da publicação.");

        await loadAdmin();
        await loadPublic();

      } catch (error) {
        console.error("Erro ao retirar imagem:", error);
        alert("Não foi possível retirar a imagem: " + error.message);
        button.disabled = false;
      }
    };
  });
}

// ============================================
// BUSCAR DADOS
// ============================================

async function fetchTable(table, order = "created_at", ascending = false) {
  const { data, error } = await db
    .from(table)
    .select("*")
    .order(order, { ascending });

  if (error) {
    console.error("Erro ao buscar " + table + ":", error);
    return [];
  }

  return data || [];
}

// ============================================
// GERENCIAR EMPRÉSTIMOS
// ============================================

async function renderLoans() {
  const target = $("#manageLoans");

  const [loans, books] = await Promise.all([
    fetchTable("book_loans"),
    fetchTable("books", "title")
  ]);

  if (!loans.length) {
    target.innerHTML =
      '<p class="muted">Nenhuma solicitação ou empréstimo registrado.</p>';
    return;
  }

  target.innerHTML = loans.map(loan => {
    const book = books.find(b => String(b.id) === String(loan.book_id));

    let actions = "";

    if (loan.status === "Solicitado") {
      actions = `
        <button type="button" data-loan-action="aprovar"
          data-loan-id="${esc(loan.id)}">Aprovar solicitação</button>
        <button type="button" class="danger"
          data-loan-action="recusar" data-loan-id="${esc(loan.id)}">
          Recusar
        </button>
      `;
    }

    if (loan.status === "Aprovado") {
      actions = `
        <button type="button" data-loan-action="retirada"
          data-loan-id="${esc(loan.id)}">Registrar retirada</button>
      `;
    }

    if (loan.status === "Emprestado") {
      actions = `
        <button type="button" data-loan-action="renovacao"
          data-loan-id="${esc(loan.id)}">Renovar empréstimo</button>
        <button type="button" data-loan-action="devolucao"
          data-loan-id="${esc(loan.id)}">Registrar devolução</button>
      `;
    }

    const history = Array.isArray(loan.renewal_history)
      ? loan.renewal_history
      : [];

    return `
      <article class="manage-item">
        <strong>${esc(book?.title || "Livro não localizado")}</strong>
        <p><b>Estudante:</b> ${esc(loan.borrower_name)}</p>
        <p><b>E-mail:</b> ${esc(loan.borrower_email)}</p>
        <p><b>Matrícula:</b> ${esc(loan.borrower_registration)}</p>
        <p><b>Situação:</b> ${esc(loan.status)}</p>

        ${loan.loan_date ? `<p><b>Retirada:</b> ${esc(dateOnly(loan.loan_date))}</p>` : ""}
        ${loan.due_date ? `<p><b>Devolução prevista:</b> ${esc(dateOnly(loan.due_date))}</p>` : ""}

        <p><b>Renovações realizadas:</b> ${Number(loan.renewal_count || 0)}</p>

        ${history.length ? `
          <details>
            <summary>Histórico de renovações</summary>
            ${history.map((item, index) => `
              <p>
                <b>Renovação ${index + 1}</b><br>
                Prazo anterior: ${esc(dateOnly(item.previous_due_date))}<br>
                Novo prazo: ${esc(dateOnly(item.new_due_date))}<br>
                Realizada em: ${esc(date(item.renewed_at))}<br>
                Responsável: ${esc(item.renewed_by || "Gestão do CAFCA")}
              </p>
            `).join("")}
          </details>
        ` : ""}

        ${loan.returned_at ? `<p><b>Devolvido em:</b> ${esc(date(loan.returned_at))}</p>` : ""}
        <small>Solicitação recebida: ${esc(date(loan.created_at))}</small>
        <div class="manage-actions">${actions}</div>
      </article>
    `;
  }).join("");
}

// ============================================
// AÇÕES ADMINISTRATIVAS DOS EMPRÉSTIMOS
// ============================================

$("#manageLoans").addEventListener("click", async e => {
  const button = e.target.closest("[data-loan-action]");
  if (!button) return;

  const id = button.dataset.loanId;
  const action = button.dataset.loanAction;
  const changes = {};

  if (action === "aprovar") {
    if (!confirm("Deseja aprovar esta solicitação?")) return;
    changes.status = "Aprovado";
  }

  if (action === "recusar") {
    if (!confirm("Deseja recusar esta solicitação?")) return;
    changes.status = "Recusado";
  }

  if (action === "retirada") {
    const dueDate = prompt("Informe a data prevista para devolução (AAAA-MM-DD):");
    if (!dueDate) return;

    if (!isValidDate(dueDate)) {
      alert("Informe uma data válida no formato AAAA-MM-DD.");
      return;
    }

    const today = new Date().toISOString().slice(0, 10);

    if (dueDate <= today) {
      alert("A data prevista deve ser posterior à data de hoje.");
      return;
    }

    changes.status = "Emprestado";
    changes.loan_date = today;
    changes.due_date = dueDate;
  }

  if (action === "renovacao") {
    const { data: currentLoan, error: fetchError } = await db
      .from("book_loans")
      .select("*")
      .eq("id", id)
      .single();

    if (fetchError) {
      alert("Não foi possível consultar o empréstimo: " + fetchError.message);
      return;
    }

    if (currentLoan.status !== "Emprestado") {
      alert("Somente empréstimos em andamento podem ser renovados.");
      return;
    }

    const oldDueDate = currentLoan.due_date;

    if (!oldDueDate) {
      alert("Este empréstimo não possui uma data de devolução registrada.");
      return;
    }

    const newDueDate = prompt(
      "Data atual de devolução: " + dateOnly(oldDueDate) +
      "\n\nInforme a nova data de devolução (AAAA-MM-DD):"
    );

    if (!newDueDate) return;

    if (!isValidDate(newDueDate)) {
      alert("Informe uma data válida no formato AAAA-MM-DD.");
      return;
    }

    const today = new Date().toISOString().slice(0, 10);

    if (newDueDate <= today) {
      alert("A nova data precisa ser posterior à data de hoje.");
      return;
    }

    if (newDueDate <= oldDueDate) {
      alert("A nova data precisa ser posterior ao prazo atual.");
      return;
    }

    const history = Array.isArray(currentLoan.renewal_history)
      ? currentLoan.renewal_history
      : [];

    const renewalRecord = {
      previous_due_date: oldDueDate,
      new_due_date: newDueDate,
      renewed_at: new Date().toISOString(),
      renewed_by: currentUser?.email || "Gestão do CAFCA"
    };

    changes.due_date = newDueDate;
    changes.renewal_count = Number(currentLoan.renewal_count || 0) + 1;
    changes.renewal_history = [...history, renewalRecord];

    if (!confirm(
      "Confirmar renovação?\n\n" +
      "Prazo anterior: " + dateOnly(oldDueDate) + "\n" +
      "Novo prazo: " + dateOnly(newDueDate)
    )) return;
  }

  if (action === "devolucao") {
    if (!confirm("Confirmar a devolução deste livro?")) return;
    changes.status = "Devolvido";
    changes.returned_at = new Date().toISOString();
  }

  button.disabled = true;

  try {
    const { data: loan, error: loanError } = await db
      .from("book_loans")
      .select("book_id")
      .eq("id", id)
      .single();

    if (loanError) throw loanError;

    const { error } = await db
      .from("book_loans")
      .update(changes)
      .eq("id", id);

    if (error) throw error;

    if (action === "retirada" && loan.book_id) {
      const { error: bookError } = await db
        .from("books")
        .update({ status: "Emprestado" })
        .eq("id", loan.book_id);

      if (bookError) {
        console.error("Erro ao atualizar disponibilidade:", bookError);
        alert("O empréstimo foi registrado, mas não foi possível atualizar a disponibilidade: " + bookError.message);
      }
    }

    if (action === "devolucao" && loan.book_id) {
      const { error: bookError } = await db
        .from("books")
        .update({ status: "Disponível" })
        .eq("id", loan.book_id);

      if (bookError) {
        console.error("Erro ao atualizar disponibilidade:", bookError);
        alert("A devolução foi registrada, mas não foi possível atualizar a disponibilidade: " + bookError.message);
      }
    }

    const notificationEvents = {
      aprovar: "approved",
      retirada: "pickup",
      renovacao: "renewed",
      devolucao: "returned"
    };

    const notificationEvent = notificationEvents[action];
    let emailSent = null;

    if (notificationEvent) {
      emailSent = await sendLoanNotification(id, notificationEvent);
    }

    await renderLoans();
    await loadPublic();

    if (action === "aprovar") {
      alert(emailSent
        ? "Solicitação aprovada! O e-mail de confirmação foi enviado ao estudante."
        : "Solicitação aprovada, mas não foi possível confirmar o envio do e-mail. Verifique os Logs da função no Supabase.");
    }

    if (action === "retirada") {
      alert(emailSent
        ? "Retirada registrada! O e-mail com o prazo de devolução foi enviado ao estudante."
        : "Retirada registrada, mas não foi possível confirmar o envio do e-mail. Verifique os Logs da função no Supabase.");
    }

    if (action === "renovacao") {
      alert(emailSent
        ? "Empréstimo renovado! O histórico foi atualizado e o e-mail com o novo prazo foi enviado."
        : "Empréstimo renovado e histórico atualizado, mas não foi possível confirmar o envio do e-mail. Verifique os Logs da função no Supabase.");
    }

    if (action === "devolucao") {
      alert(emailSent
        ? "Devolução registrada! O e-mail de confirmação foi enviado ao estudante."
        : "Devolução registrada, mas não foi possível confirmar o envio do e-mail. Verifique os Logs da função no Supabase.");
    }

    if (action === "recusar") {
      alert("Solicitação recusada.");
    }
  } catch (error) {
    console.error("Erro ao atualizar empréstimo:", error);
    alert("Não foi possível atualizar o empréstimo: " + (error.message || "Erro desconhecido."));
    button.disabled = false;
  }
});

// ============================================
// CARREGAR PAINEL ADMINISTRATIVO
// ============================================

async function loadAdmin() {
  const [ev, bo, nw, dc, req, occ] = await Promise.all([
    fetchTable("events", "display_order", true),
    fetchTable("books", "title"),
    fetchTable("news"),
    fetchTable("documents"),
    fetchTable("student_requests"),
    fetchTable("occurrences")
  ]);

  manage("#manageEvents", ev, "events", "title", "description");
  manage("#manageBooks", bo, "books", "title", "author");
  manage("#manageNews", nw, "news", "title", "content");
  manage("#manageDocs", dc, "documents", "title", "description");
  manage("#manageRequests", req, "student_requests", "category", "message");
  manage("#manageOccurrences", occ, "occurrences", "category", "description");

  await renderLoans();
}

// ============================================
// CADASTRAR EVENTOS, LIVROS E NOTÍCIAS
// ============================================

async function insertForm(id, table, transform = {}) {
  $(id).onsubmit = async e => {
    e.preventDefault();

    const form = e.currentTarget;
    const formData = new FormData(form);
    const f = Object.fromEntries(formData);

    const imageFile = formData.get("image");
    delete f.image;

    Object.assign(f, transform);

    if (table === "books") {
      delete f.published;
    } else {
      f.published = true;
    }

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

    if (table === "events") {
      const order = f.display_order === "" ? 0 : Number(f.display_order);

      if (!Number.isInteger(order) || order < 0) {
        alert("Informe uma ordem válida, usando um número inteiro igual ou maior que zero.");
        return;
      }

      f.display_order = order;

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
      // Envia a imagem antes de cadastrar o conteúdo
      if (
        ["events", "news"].includes(table) &&
        imageFile &&
        imageFile.size
      ) {
        f.image_url = await uploadContentImage(imageFile);
      }

      const { error } = await db.from(table).insert(f);

      if (error) {
        console.error("Erro ao cadastrar em " + table + ":", error);
        alert("Não foi possível salvar.\n\nDetalhe do erro: " + error.message);
        return;
      }

      form.reset();

      await loadPublic();
      await loadAdmin();

      alert(table === "books"
        ? "Exemplar cadastrado com sucesso!"
        : "Conteúdo salvo e publicado.");
    } catch (error) {
      console.error("Erro inesperado no cadastro:", error);
      alert("Ocorreu um erro: " + (error.message || "Tente novamente."));
    } finally {
      if (button) button.disabled = false;
    }
  };
}

insertForm("#eventForm", "events");
insertForm("#bookForm", "books");
insertForm("#newsForm", "news");

// ============================================
// PUBLICAR DOCUMENTOS
// ============================================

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
    alert("Arquivo enviado, mas não foi possível registrar o documento: " + error.message);
    return;
  }

  form.reset();
  await loadPublic();
  await loadAdmin();

  alert("Documento publicado.");
};

// ============================================
// INICIALIZAÇÃO
// ============================================

loadPublic();
