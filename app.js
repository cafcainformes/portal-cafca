/* CAFCA_MANAGEMENT_RENDER_V6: renderiza cada integrante como registro independente; deduplica por nome. */
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { SUPABASE_URL, SUPABASE_ANON_KEY, VAPID_PUBLIC_KEY } from "./config.js";

const ADMIN_REMEMBER_KEY = "cafca_admin_remember";

const authStorage = {
  getItem(key) {
    const remember = localStorage.getItem(ADMIN_REMEMBER_KEY) !== "false";
    return (remember ? localStorage : sessionStorage).getItem(key);
  },
  setItem(key, value) {
    const remember = localStorage.getItem(ADMIN_REMEMBER_KEY) !== "false";
    if (remember) {
      localStorage.setItem(key, value);
      sessionStorage.removeItem(key);
    } else {
      sessionStorage.setItem(key, value);
      localStorage.removeItem(key);
    }
  },
  removeItem(key) {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  }
};

const db = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { storage: authStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});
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

const defaultCurrentManagement={name:"Gestão Lélia Gonzalez",period:"2026/2027",description:"Uma gestão construída por estudantes, com diferentes frentes de atuação e compromisso com a vida acadêmica, a participação e a defesa da universidade pública.",intro_title:"Gestão Lélia Gonzalez · 2026/2027",intro_text:"Pluralidade, democracia, acolhimento e construção coletiva orientam o trabalho desta gestão do Centro Acadêmico de Filosofia da UFMG.",cards:[
{role:"Coordenação Geral",members:[{name:"Bianca Luiza",title:""},{name:"Juliana Correa",title:""}]},
{role:"Secretaria Geral",members:[{name:"Azrael",title:"Secretário-Geral"},{name:"Lucas Ryan",title:"1º Secretário"},{name:"Vitor Moisés",title:"2º Secretário"}]},
{role:"Diretoria Financeira",members:[{name:"Guilherme",title:""}]},
{role:"Diretoria de Cultura",members:[{name:"Mateus Silva",title:""},{name:"Mateus Drumond",title:""},{name:"Davi",title:""}]},
{role:"Acessibilidade e Inclusão",members:[{name:"Nataniel",title:""}]},
{role:"Diretoria de Mulheres",members:[{name:"Natali Cândido",title:""}]},
{role:"Diretoria de Negritude",members:[{name:"Kayke",title:""},{name:"Maria Eduarda",title:""}]}
]};
function currentManagementData(){const saved=siteSettings.current_management;const data=saved&&Array.isArray(saved.cards)?{...defaultCurrentManagement,...saved,cards:saved.cards}:defaultCurrentManagement;return {...data,cards:normalizeCurrentManagementCards(data.cards||[])};}
function currentBoardKey(value){return String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("pt-BR").replace(/[^a-z0-9]+/g," ").trim();}
function normalizeCurrentManagementCards(cards){const merged=new Map();(cards||[]).forEach(card=>{const role=String(card.role||"Diretoria").trim();const key=currentBoardKey(role);if(!key)return;if(!merged.has(key))merged.set(key,{...card,role,members:[...(card.members||[])]});else merged.get(key).members.push(...(card.members||[]));});return [...merged.values()].map(card=>({...card,members:normalizeCurrentBoardMembers(card.members)}));}
function renderCurrentManagement(data=currentManagementData()){
const heading=$("#currentBoardHeading"),description=$("#currentBoardDescription"),it=$("#currentBoardIntroTitle"),ip=$("#currentBoardIntroText"),cards=$("#currentBoardCards"),eyebrow=document.querySelector("#gestao-atual .section-title .eyebrow");
if(heading)heading.textContent=data.name||defaultCurrentManagement.name;if(eyebrow)eyebrow.textContent="CAFCA · GESTÃO "+(data.period||"2026/2027");if(description)description.textContent=data.description||"";if(it)it.textContent=data.intro_title||((data.name||"Gestão atual")+" · "+(data.period||""));if(ip)ip.textContent=data.intro_text||"";
if(cards)cards.innerHTML=(data.cards||[]).map((card,i)=>'<article class="board-card '+(i===0?'board-coordination':'')+'"><span class="board-role">'+esc(card.role||"Diretoria")+'</span><ul class="board-members">'+normalizeCurrentBoardMembers(card.members).map(person=>'<li><span>'+esc(person.name||"")+(person.title?' <small>'+esc(person.title)+'</small>':"")+'</span></li>').join("")+'</ul></article>').join("");
}
renderCurrentManagement(); // Renderiza a composição padrão enquanto as configurações são carregadas.
function parseCurrentBoardMembers(value){return String(value||"").split(/\r?\n/).map(x=>x.trim()).filter(Boolean).map(line=>{const p=line.split("|");return{name:(p[0]||"").trim(),title:p.slice(1).join("|").trim()};}).filter(x=>x.name);}
function normalizeCurrentBoardMembers(members){const unique=new Map();(members||[]).flatMap(person=>{const raw=String(person.name||"").trim().replace(/^\s*-\s*/,"");if(!raw)return[];const title=String(person.title||"").trim();const pieces=raw.split(/\s*(?:;|\s+e\s+)\s*/i).map(x=>x.trim().replace(/[.,;]+$/,"")).filter(Boolean);const names=title?[raw]:pieces;return names.map(name=>({name,title}));}).forEach(person=>{const key=currentBoardKey(person.name);if(!key)return;if(!unique.has(key))unique.set(key,person);else if(!unique.get(key).title&&person.title)unique.get(key).title=person.title;});return [...unique.values()];}
function renderCurrentBoardEditor(data=currentManagementData()){
const target=$("#currentBoardEditor");if(!target)return;target.innerHTML=(data.cards||[]).map((card,i)=>'<article class="current-board-editor-card"><div class="current-board-editor-card-head"><strong>Card '+(i+1)+'</strong><div class="manage-actions"><button type="button" data-board-up="'+i+'" '+(i===0?'disabled':'')+'>↑</button><button type="button" data-board-down="'+i+'" '+(i===data.cards.length-1?'disabled':'')+'>↓</button><button type="button" class="danger" data-board-remove="'+i+'">Excluir</button></div></div><label>Nome da diretoria / cargo<input data-board-role="'+i+'" maxlength="120" value="'+esc(card.role||"")+'" required></label><label>Integrantes (um por linha: Nome | função)<textarea data-board-members="'+i+'" rows="4" maxlength="5000">'+esc(normalizeCurrentBoardMembers(card.members).map(p=>p.name+(p.title?" | "+p.title:"")).join("\n"))+'</textarea></label></article>').join("")||'<p class="muted">Nenhuma diretoria adicionada. Use o botão acima para criar o primeiro card.</p>';
}
function fillCurrentManagementEditor(data=currentManagementData()){const f=$("#currentManagementForm");if(!f)return;for(const k of ["name","period","description","intro_title","intro_text"])f.elements[k].value=data[k]||"";renderCurrentBoardEditor(data);}
function collectCurrentManagementEditor(){const f=$("#currentManagementForm"),cards=[...$("#currentBoardEditor").querySelectorAll(".current-board-editor-card")].map(c=>({role:c.querySelector("[data-board-role]").value.trim(),members:parseCurrentBoardMembers(c.querySelector("[data-board-members]").value)}));return{name:f.elements.name.value.trim(),period:f.elements.period.value.trim(),description:f.elements.description.value.trim(),intro_title:f.elements.intro_title.value.trim(),intro_text:f.elements.intro_text.value.trim(),cards};}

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
// PWA / INSTALAÇÃO NO CELULAR
// ============================================

let deferredInstallPrompt = null;
const installAppButton = $("#installAppButton");

if ("serviceWorker" in navigator && location.protocol === "https:") {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" })
      .then(async registration => {
        console.info("Portal CAFCA disponível para uso como PWA.", registration.scope);
        try { await registration.update(); }
        catch (error) { console.warn("Não foi possível verificar uma atualização do aplicativo:", error); }
      })
      .catch(error => console.error("Não foi possível registrar o modo offline:", error));
  });
}

window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  deferredInstallPrompt = event;
  if (installAppButton) installAppButton.textContent = "Instalar";
});

window.addEventListener("appinstalled", () => {
  deferredInstallPrompt = null;
  if (installAppButton) {
    installAppButton.textContent = "Portal instalado";
    installAppButton.disabled = true;
  }
});

const isStandalonePWA = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
if (isStandalonePWA && installAppButton) {
  installAppButton.textContent = "Portal instalado";
  installAppButton.disabled = true;
}

installAppButton?.addEventListener("click", async () => {
  if (deferredInstallPrompt) {
    const installEvent = deferredInstallPrompt;
    deferredInstallPrompt = null;
    try {
      await installEvent.prompt();
      const choice = await installEvent.userChoice;
      if (choice?.outcome === "accepted") {
        installAppButton.textContent = "Portal instalado";
        installAppButton.disabled = true;
      }
    } catch (error) {
      console.error("Não foi possível iniciar a instalação do Portal do CAFCA:", error);
      alert("Não foi possível abrir a instalação agora. Atualize o portal e tente novamente.");
    }
    return;
  }

  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  alert(isIOS
    ? 'A instalação pelo botão não está disponível neste momento. No iPhone, a instalação depende do menu Compartilhar do Safari.'
    : 'O Chrome ainda não disponibilizou a instalação do Portal do CAFCA como aplicativo neste dispositivo. Não escolha "Criar atalho" ou "Adicionar à tela inicial", pois essas opções criam apenas um atalho. Tente novamente depois de atualizar o portal.');
});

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

const dialogReturnFocus = new WeakMap();
function openAccessibleDialog(dialog, opener = document.activeElement) {
  if (!dialog || dialog.open) return;
  if (opener instanceof HTMLElement && opener !== document.body) {
    dialogReturnFocus.set(dialog, opener);
  }
  dialog.showModal();
}
document.addEventListener("close", event => {
  const dialog = event.target;
  if (!(dialog instanceof HTMLDialogElement)) return;
  const opener = dialogReturnFocus.get(dialog);
  dialogReturnFocus.delete(dialog);
  if (opener?.isConnected) opener.focus();
}, true);

const mainNav = $("#mainNav");
const menuToggle = $("#menuToggle");

function closeMainNav({ returnFocus = false } = {}) {
  mainNav.classList.remove("open");
  mainNav.querySelectorAll("details.nav-group[open]").forEach(group => group.removeAttribute("open"));
  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.setAttribute("aria-label", "Abrir menu");
  menuToggle.textContent = "☰";
  if (returnFocus) menuToggle.focus();
}

menuToggle.onclick = () => {
  const isOpen = mainNav.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(isOpen));
  menuToggle.setAttribute("aria-label", isOpen ? "Fechar menu" : "Abrir menu");
  menuToggle.textContent = isOpen ? "×" : "☰";
};

mainNav.querySelectorAll("a[href^='#']").forEach(link => {
  link.addEventListener("click", () => closeMainNav());
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape" && mainNav.classList.contains("open")) {
    closeMainNav({ returnFocus: true });
  }
});

$("#openLogin").onclick = event => {
  openAccessibleDialog($("#loginDialog"), event.currentTarget);
};

$("#closeLogin").onclick = () => {
  $("#loginDialog").close();
};

const adminTabButtons = [...document.querySelectorAll(".admin-tabs [role='tab']")];
adminTabButtons.forEach((button, index) => {
  button.addEventListener("click", () => {
    adminTabButtons.forEach(tab => {
      const selected = tab === button;
      tab.classList.toggle("active", selected);
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });
    document.querySelectorAll(".admin-area > .admin-tab").forEach(panel => {
      const selected = panel.id === button.getAttribute("aria-controls");
      panel.classList.toggle("active", selected);
    });
  });
  button.addEventListener("keydown", event => {
    const current = adminTabButtons.indexOf(button);
    let next = current;
    if (event.key === "ArrowRight") next = (current + 1) % adminTabButtons.length;
    else if (event.key === "ArrowLeft") next = (current - 1 + adminTabButtons.length) % adminTabButtons.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = adminTabButtons.length - 1;
    else return;
    event.preventDefault();
    adminTabButtons[next].focus();
    adminTabButtons[next].click();
  });
});


document.querySelectorAll(".management-view-tabs").forEach(tablist => {
  tablist.addEventListener("click", event => {
    const button = event.target.closest("button[data-management-view],button[data-admin-management-view]");
    if (!button || !tablist.contains(button)) return;
    const admin = button.hasAttribute("data-admin-management-view");
    const targetId = button.getAttribute(admin ? "data-admin-management-view" : "data-management-view");
    tablist.querySelectorAll("button").forEach(tab => {
      const selected = tab === button;
      tab.classList.toggle("active", selected);
      tab.setAttribute("aria-selected", String(selected));
    });
    const container = tablist.parentElement;
    container.querySelectorAll(admin ? ".management-subpanel" : ".management-view-panel").forEach(panel => {
      panel.classList.toggle("active", panel.id === targetId);
    });
  });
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
    openAccessibleDialog(recoveryDialog, $("#openLogin"));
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

  openAccessibleDialog($("#loginDialog"), $("#openLogin"));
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

  renderAcademicContacts(settings);
  renderCurrentManagement(currentManagementData());
  applyCustomCopy(settings.text_overrides || {});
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
  delete settings.teacher_contacts;
  applySiteSettings(settings);
  return settings;
}

async function fillSettingsForm() {
  const form = $("#siteSettingsForm");
  if (!form) return;

  const settings = await loadSiteSettings();
  buildCustomCopyEditor();
  fillCurrentManagementEditor(currentManagementData());

  for (const key of settingFields) {
    if (form.elements[key]) {
      form.elements[key].value = settings[key] ?? "";
    }
  }
  const contactsForm = $("#teacherContactsForm");
  if (contactsForm) {
    const { data: privateData, error: contactsError } = await db
      .from("teacher_contacts_private").select("contacts").eq("id", true).maybeSingle();
    if (contactsError) {
      console.error("Não foi possível carregar os contatos privados:", contactsError);
      $("#teacherContactsStatus").textContent = "Acesso aos contatos restrito à conta administrativa autorizada.";
    } else {
      contactsForm.elements.contacts.value = (privateData?.contacts || [])
        .map(x => [x.name, x.subject, x.email].join(" | ")).join("\n");
    }
  }
  const hoursForm = $("#collegiateHoursForm");
  if (hoursForm) {
    hoursForm.elements.month.value = settings.collegiate_month || "";
    hoursForm.elements.hours.value =
      (settings.collegiate_hours || []).map(x => [x.date, x.time, x.location, x.notes].join(" | ")).join("\n");
  }
}


function getCustomCopyTargets() {
  const roots = [...document.querySelectorAll("header, main, footer")];
  const excluded = ".content-card,.manage-item,.card-grid,.document-row,dialog,#admin,.admin-area,#currentBoardCards";
  const targets = [];
  roots.forEach(root => {
    root.querySelectorAll("label").forEach(label => {
      if (label.closest(excluded)) return;
      [...label.childNodes]
        .filter(node => node.nodeType === Node.TEXT_NODE && node.textContent.trim())
        .forEach(node => {
          const span = document.createElement("span");
          span.className = "custom-copy-inline";
          span.textContent = node.textContent.trim();
          label.replaceChild(span, node);
        });
    });

    const addTarget = (el, attr = null) => {
      if (el.closest(excluded) || el.matches("#menuToggle,.nav-admin,script,style,svg")) return;
      const value = attr ? (el.getAttribute(attr) || "").trim() : (el.textContent || "").trim();
      if (!value || !/[A-Za-zÀ-ÿ0-9]/.test(value)) return;
      const section = el.closest("section[id]");
      const base = section || root;
      const baseKey = section ? section.id : root.tagName.toLowerCase();
      const parts = [];
      let node = el;
      while (node && node !== base) {
        const parent = node.parentElement;
        if (!parent) break;
        parts.unshift(String(Array.prototype.indexOf.call(parent.children, node)));
        node = parent;
      }
      targets.push({
        el, attr,
        key: baseKey + "/" + parts.join(".") + (attr ? "/" + attr : ""),
        section: section?.id || (root.tagName === "HEADER" ? "Cabeçalho" : "Rodapé"),
        value
      });
    };

    root.querySelectorAll("*").forEach(el => {
      if (el.children.length === 0) addTarget(el);
    });
    root.querySelectorAll("[placeholder],[aria-label],[title],[alt],[value]").forEach(el => {
      ["placeholder", "aria-label", "title", "alt", "value"].forEach(attr => {
        if (el.hasAttribute(attr) && (attr !== "value" || /^(INPUT|BUTTON)$/i.test(el.tagName))) {
          addTarget(el, attr);
        }
      });
    });
  });
  return targets;
}

function applyCustomCopy(overrides = siteSettings.text_overrides || {}) {
  getCustomCopyTargets().forEach(item => {
    if (!Object.prototype.hasOwnProperty.call(overrides, item.key)) return;
    if (item.attr) item.el.setAttribute(item.attr, overrides[item.key]);
    else item.el.textContent = overrides[item.key];
  });
}

function buildCustomCopyEditor() {
  const target = $("#customCopyEditorList");
  if (!target) return;

  const overrides = siteSettings.text_overrides || {};
  const items = getCustomCopyTargets();
  const groups = new Map();
  items.forEach(item => {
    if (!groups.has(item.section)) groups.set(item.section, []);
    groups.get(item.section).push(item);
  });

  let index = 0;
  target.innerHTML = [...groups.entries()].map(([section, sectionItems]) => {
    const fields = sectionItems.map(item => {
      index += 1;
      const current = Object.prototype.hasOwnProperty.call(overrides, item.key) ? overrides[item.key] : item.value;
      const label = item.attr ? item.attr.toUpperCase() + " — " + item.value.slice(0, 90) : item.value.slice(0, 110);
      const searchable = (section + " " + item.value + " " + current + " " + label).toLocaleLowerCase("pt-BR");
      return `<label class="custom-copy-item" data-copy-search="${esc(searchable)}"><span>${esc(label)}</span><textarea rows="2" data-custom-copy-input="${esc(item.key)}" aria-label="Editar texto ${index}">${esc(current)}</textarea></label>`;
    }).join('');
    return `<section class="custom-copy-group" data-copy-group="${esc(section)}"><h4 class="custom-copy-heading"><span>${esc(section)}</span><small>${sectionItems.length} textos</small></h4><div class="custom-copy-group-fields">${fields}</div></section>`;
  }).join('') || '<p class="muted">Não foram encontrados textos fixos para editar.</p>';

  const search = $("#customCopySearch");
  const updateSearch = () => {
    const term = search.value.trim().toLocaleLowerCase("pt-BR");
    target.querySelectorAll(".custom-copy-group").forEach(group => {
      const fields = [...group.querySelectorAll(".custom-copy-item")];
      let visible = 0;
      fields.forEach(field => {
        const match = !term || field.dataset.copySearch.includes(term);
        field.hidden = !match;
        if (match) visible += 1;
      });
      group.hidden = visible === 0;
    });
    const count = target.querySelectorAll(".custom-copy-item:not([hidden])").length;
    const countLabel = $("#customCopyResultsCount");
    if (countLabel) countLabel.textContent = term ? count + " texto(s) encontrado(s)" : items.length + " textos disponíveis para personalização";
  };
  search.oninput = updateSearch;
  updateSearch();
}

$("#saveCustomCopy")?.addEventListener("click", async () => {
  const button = $("#saveCustomCopy"), status = $("#customCopyStatus");
  button.disabled = true;
  status.textContent = "Salvando textos...";
  try {
    const overrides = { ...(siteSettings.text_overrides || {}) };
    document.querySelectorAll("[data-custom-copy-input]").forEach(input => {
      overrides[input.dataset.customCopyInput] = input.value;
    });
    const settings = { ...siteSettings, text_overrides: overrides };
    const { error } = await db.from("site_settings")
      .upsert({ id: true, content: settings, updated_at: new Date().toISOString() }, { onConflict: "id" });
    if (error) throw error;
    siteSettings = settings;
    applyCustomCopy(overrides);
    status.textContent = "Textos personalizados e publicados com sucesso.";
    buildCustomCopyEditor();
  } catch (error) {
    console.error(error);
    status.textContent = "Não foi possível salvar: " + (error.message || "verifique as permissões.");
  } finally {
    button.disabled = false;
  }
});

$("#resetCustomCopy")?.addEventListener("click", async () => {
  if (!confirm("Restaurar os textos fixos para a redação original do site? Esta ação remove as personalizações feitas nesta lista.")) return;
  const button = $("#resetCustomCopy"), status = $("#customCopyStatus");
  button.disabled = true;
  try {
    const settings = { ...siteSettings };
    delete settings.text_overrides;
    const { error } = await db.from("site_settings")
      .upsert({ id: true, content: settings, updated_at: new Date().toISOString() }, { onConflict: "id" });
    if (error) throw error;
    siteSettings = settings;
    location.reload();
  } catch (error) {
    status.textContent = "Não foi possível restaurar: " + (error.message || "erro desconhecido.");
    button.disabled = false;
  }
});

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


$("#addCurrentBoardCard")?.addEventListener("click",()=>{const d=collectCurrentManagementEditor();d.cards.push({role:"Nova diretoria",members:[]});renderCurrentBoardEditor(d);});
$("#currentBoardEditor")?.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const d=collectCurrentManagementEditor();if(b.hasAttribute("data-board-remove"))d.cards.splice(Number(b.dataset.boardRemove),1);else if(b.hasAttribute("data-board-up")){const i=Number(b.dataset.boardUp);if(i>0)[d.cards[i-1],d.cards[i]]=[d.cards[i],d.cards[i-1]];}else if(b.hasAttribute("data-board-down")){const i=Number(b.dataset.boardDown);if(i<d.cards.length-1)[d.cards[i+1],d.cards[i]]=[d.cards[i],d.cards[i+1]];}else return;renderCurrentBoardEditor(d);});
$("#currentManagementForm")?.addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget,b=f.querySelector('button[type="submit"]'),status=$("#currentManagementStatus"),d=collectCurrentManagementEditor();if(!d.name||!d.period){status.textContent="Informe o nome e o período da gestão.";return;}if(d.cards.some(c=>!c.role)){status.textContent="Preencha o nome de todas as diretorias.";return;}if(d.cards.some(c=>!c.members.length)){status.textContent="Adicione pelo menos uma pessoa em cada card ou exclua o card vazio.";return;}b.disabled=true;status.textContent="Salvando composição…";try{const settings={...siteSettings,current_management:d};const{error}=await db.from("site_settings").upsert({id:true,content:settings,updated_at:new Date().toISOString()},{onConflict:"id"});if(error)throw error;siteSettings=settings;applySiteSettings(settings);status.textContent="Composição da gestão salva e publicada no portal.";}catch(error){console.error("Erro ao salvar composição da gestão:",error);status.textContent="Não foi possível salvar: "+(error.message||"verifique as permissões.");}finally{b.disabled=false;}});

// ============================================
// CONTATOS DOCENTES E HORÁRIOS DO COLEGIADO
// ============================================

function parsePipeRows(value, fields) {
  return String(value || "").split("\n").map(line => {
    const parts = line.split("|").map(part => part.trim());
    const row = {};
    fields.forEach((field, index) => row[field] = parts[index] || "");
    return row;
  }).filter(row => Object.values(row).some(Boolean));
}

async function renderAcademicContacts(settings = siteSettings) {
  const contactsTarget = $("#teacherContacts");
  const hoursTarget = $("#collegiateHours");
  if (contactsTarget) {
    contactsTarget.innerHTML = '<p class="muted">Carregando contatos docentes…</p>';
    try {
      const { data, error } = await db.from("teacher_contacts_private")
        .select("contacts").eq("id", true).maybeSingle();
      if (error) throw error;
      const contacts = Array.isArray(data?.contacts) ? data.contacts : [];
      const contactCards = contacts.map(person => {
        const name = esc(person.name || "Docente");
        const subject = person.subject ? `<p>${esc(person.subject)}</p>` : "";
        const email = String(person.email || "").trim();
        const emailLink = /^[^\s@]+@[^\s@]+\\.[^\s@]+$/.test(email)
          ? `<p><a href="mailto:${esc(email)}">${esc(email)}</a></p>`
          : "";
        return name || subject || emailLink
          ? `<article class="content-card academic-contact-card"><h3>${name}</h3>${subject}${emailLink}</article>`
          : "";
      }).filter(Boolean);
      contactsTarget.innerHTML = contactCards.length
        ? renderWithShowMore(contactCards, card => card, "contatos")
        : '<p class="muted">A lista de contatos docentes será atualizada em breve.</p>';
    } catch (error) {
      console.error("Não foi possível carregar os contatos docentes públicos:", error);
      contactsTarget.innerHTML = '<p class="muted">Os contatos docentes estão temporariamente indisponíveis. Tente novamente mais tarde.</p>';
    }
  }
  if (hoursTarget) {
    const hours = Array.isArray(settings.collegiate_hours) ? settings.collegiate_hours : [];
    const month = settings.collegiate_month || "";
    const monthLabel = month
      ? new Date(month + "-15T12:00:00").toLocaleDateString("pt-BR", {month:"long", year:"numeric"})
      : "";
    hoursTarget.innerHTML = hours.length ? `
      <div class="academic-hours-heading"><h3>${esc(monthLabel ? monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1) : "Atendimento do Colegiado")}</h3></div>
      ${renderWithShowMore(hours, item => `
        <article class="content-card academic-contact-card">
          ${item.date ? `<h3>${esc(item.date)}</h3>` : ""}
          ${item.time ? `<p><b>Horário:</b> ${esc(item.time)}</p>` : ""}
          ${item.location ? `<p><b>Local:</b> ${esc(item.location)}</p>` : ""}
          ${item.notes ? `<p>${esc(item.notes)}</p>` : ""}
        </article>
      `, "horários")}
    ` : '<p class="muted">Os horários de atendimento deste mês ainda não foram divulgados.</p>';
  }
}

async function saveAcademicSettings(updates, status, button) {
  button.disabled = true;
  status.textContent = "Salvando informações...";
  try {
    const settings = { ...siteSettings, ...updates };
    const { error } = await db.from("site_settings").upsert({
      id: true, content: settings, updated_at: new Date().toISOString()
    }, { onConflict: "id" });
    if (error) throw error;
    siteSettings = settings;
    renderAcademicContacts(settings);
    status.textContent = "Informações salvas e publicadas no portal.";
  } catch (error) {
    console.error("Erro ao salvar contatos e horários:", error);
    status.textContent = "Não foi possível salvar: " + (error.message || "Verifique as permissões.");
  } finally {
    button.disabled = false;
  }
}

$("#teacherContactsForm").addEventListener("submit", async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const contacts = parsePipeRows(form.elements.contacts.value, ["name", "subject", "email"]);
  const invalid = contacts.find(person => person.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(person.email));
  if (invalid) {
    $("#teacherContactsStatus").textContent = "Confira o endereço de e-mail: " + invalid.email;
    return;
  }
  const button = form.querySelector('button[type="submit"]');
  const status = $("#teacherContactsStatus");
  button.disabled = true;
  status.textContent = "Salvando contatos em área restrita...";
  try {
    const { error } = await db.from("teacher_contacts_private").upsert({
      id: true, contacts, updated_at: new Date().toISOString()
    }, { onConflict: "id" });
    if (error) throw error;
    status.textContent = "Contatos salvos. A lista pública foi atualizada no portal.";
  } catch (error) {
    console.error("Erro ao salvar contatos privados:", error);
    status.textContent = "Não foi possível salvar: " + (error.message || "verifique a permissão administrativa.");
  } finally {
    button.disabled = false;
  }
});

$("#collegiateHoursForm").addEventListener("submit", async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const month = form.elements.month.value;
  const hours = parsePipeRows(form.elements.hours.value, ["date", "time", "location", "notes"]);
  await saveAcademicSettings(
    { collegiate_month: month, collegiate_hours: hours },
    $("#collegiateHoursStatus"),
    form.querySelector('button[type="submit"]')
  );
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

function renderWithShowMore(rows, renderCard, label, limit = 4, gridClass = "card-grid") {
  if (!rows?.length) return '<p class="muted">Nenhum conteúdo publicado nesta seção.</p>';
  const visible = rows.slice(0, limit).map(renderCard).join("");
  if (rows.length <= limit) return visible;
  const remaining = rows.slice(limit).map(renderCard).join("");
  return visible + '<div class="show-more-wrap"><details class="show-more-details"><summary><span>Conteúdo adicional</span> <span class="show-more-count">(' + (rows.length - limit) + ')</span></summary><div class="show-more-grid ' + gridClass + '">' + remaining + '</div></details></div>';
}
function cards(rows, kind) {
  if (!rows?.length) {
    return '<p class="muted">Nenhum conteúdo publicado nesta seção.</p>';
  }

  return rows.map(x => {
    if (kind === "book") {
      return `
        <article class="content-card book-compact-card">
          <span class="tag">${esc(x.category || "Acervo")}</span>
          <h3>${esc(x.title)}</h3>
          <p class="book-author">${esc(x.author || "Autoria não informada")}</p>
          <p class="book-status">${esc(x.status || "Disponibilidade a confirmar")}</p>
          <details class="card-details">
            <summary>Ver todas as informações</summary>
            <div class="card-details-content">
              ${x.image_url ? `<img src="${esc(x.image_url)}" alt="Capa de ${esc(x.title)}" loading="lazy">` : ""}
              ${x.publisher ? `<p><b>Editora:</b> ${esc(x.publisher)}</p>` : ""}
              ${x.publication_year ? `<p><b>Ano:</b> ${esc(x.publication_year)}</p>` : ""}
              <button type="button" class="btn btn-primary"
                data-request-loan="${esc(x.id)}">
                Solicitar empréstimo
              </button>
            </div>
          </details>
        </article>
      `;
    }

    const detail = kind === "news" ? (x.content || "") : (x.description || "");
    const newsParts = kind === "news" ? String(x.category || "").split("::") : [];
    const newsType = newsParts.length > 1 ? newsParts[0] : "Notícia";
    const newsTopic = newsParts.length > 1 ? newsParts.slice(1).join("::") : (newsParts[0] || "");
    return `
      <article class="content-card">
        ${kind === "news" ? `
          <div class="tag-row">
            <span class="tag">${esc(newsType)}</span>
            ${newsTopic ? `<span class="tag">${esc(newsTopic)}</span>` : ""}
          </div>
        ` : `<span class="tag">${esc(kind === "event" ? "Atividade" : x.category || "Acervo")}</span>`}
        ${x.image_url ? (kind === "news" ? `
          <button type="button" class="news-image-open"
            data-image-src="${esc(x.image_url)}"
            data-image-alt="${esc(x.title)}"
            aria-label="Ampliar imagem: ${esc(x.title)}">
            <img src="${esc(x.image_url)}" alt="${esc(x.title)}" loading="lazy">
          </button>
        ` : `
          <img src="${esc(x.image_url)}" alt="${esc(x.title)}"
            loading="lazy" style="width:100%;height:220px;object-fit:cover;border-radius:12px;margin:12px 0;">
        `) : ""}
        <h3>${esc(x.title)}</h3>
        ${detail ? `<p>${esc(detail)}</p>` : ""}
        ${kind === "event" ? `
          ${x.event_date ? `<p>${esc(date(x.event_date))}</p>` : ""}
          ${x.location ? `<p>${esc(x.location)}</p>` : ""}
        ` : ""}
      </article>
    `;
  }).join("");
}

// Visualização ampliada em sobreposição fixa, sem diálogo nativo ou alteração do scroll.
const newsImageDialog = document.createElement("div");
newsImageDialog.id = "newsImageDialog";
newsImageDialog.className = "news-image-dialog";
newsImageDialog.hidden = true;
newsImageDialog.setAttribute("role", "dialog");
newsImageDialog.setAttribute("aria-modal", "true");
newsImageDialog.setAttribute("aria-label", "Imagem ampliada da notícia");
newsImageDialog.innerHTML = `
  <div class="news-image-dialog-content">
    <button type="button" class="news-image-close" aria-label="Fechar imagem">×</button>
    <img id="newsImagePreview" alt="">
    <p id="newsImageCaption"></p>
  </div>
`;
document.body.appendChild(newsImageDialog);

let newsImageTrigger = null;
function closeNewsImage() {
  if (newsImageDialog.hidden) return;
  newsImageDialog.hidden = true;
  if (newsImageTrigger?.isConnected) newsImageTrigger.focus({ preventScroll: true });
  newsImageTrigger = null;
}
function openNewsImage(trigger) {
  newsImageTrigger = trigger;
  const preview = $("#newsImagePreview");
  preview.src = trigger.dataset.imageSrc;
  preview.alt = trigger.dataset.imageAlt || "Imagem da notícia";
  $("#newsImageCaption").textContent = trigger.dataset.imageAlt || "";
  newsImageDialog.hidden = false;
  newsImageDialog.querySelector(".news-image-close").focus({ preventScroll: true });
}
document.addEventListener("click", event => {
  const trigger = event.target.closest(".news-image-open");
  if (trigger) {
    event.preventDefault();
    event.stopPropagation();
    openNewsImage(trigger);
    return;
  }
  if (event.target.closest(".news-image-close")) {
    event.preventDefault();
    closeNewsImage();
  }
});
newsImageDialog.addEventListener("click", event => {
  if (event.target === newsImageDialog) closeNewsImage();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !newsImageDialog.hidden) closeNewsImage();
});

// NOVAS SEÇÕES DO PORTAL CAFCA
const portalSections = {
  producao: "#portalProducao", biblioteca_digital: "#digitalLibrary",
  ufmg: "#portalUfmg", memoria: "#portalMemoria",
  calouros: "#portalCalouros", oportunidades: "#portalOpportunities", contatos_fafich: "#portalFafichContacts", atas_assembleias: "#portalMinutes", comunicacao_gestao: "#portalManagementComms"
};
const portalSectionNames = {
  biblioteca_digital: "Biblioteca Digital do CAFCA",
  ufmg: "Informações UFMG", memoria: "Memória do CAFCA",
  calouros: "Espaço dos calouros", oportunidades: "Oportunidades", contatos_fafich: "Contatos institucionais da FAFICH", atas_assembleias: "Atas e assembleias", comunicacao_gestao: "Comunicação da gestão"
};

function blogSlug(value) {
  return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase()
    .replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,72) || "artigo";
}
function blogPermalink(row) {
  return location.origin + location.pathname + "#blog/" + blogSlug(row.title) + "-" + String(row.id);
}
function blogDate(row) {
  const stamp = row.published_at || row.created_at;
  return stamp ? new Date(stamp).toLocaleDateString("pt-BR",{day:"2-digit",month:"long",year:"numeric"}) : "";
}
function blogCard(row, featured=false) {
  const image = safeHttpUrl(row.image_url);
  const href = blogPermalink(row);
  return '<article class="blog-card ' + (featured ? "blog-card-featured" : "") + '">' +
    (image ? '<a class="blog-card-image-link" href="' + esc(href) + '" data-blog-open="' + esc(row.id) + '"><img class="blog-card-image" src="' + esc(image) + '" alt="" loading="lazy"></a>' : '<a class="blog-card-placeholder" href="' + esc(href) + '" data-blog-open="' + esc(row.id) + '">CAFCA · IDEIAS EM CIRCULAÇÃO</a>') +
    '<div class="blog-card-body"><span class="blog-category">' + esc(row.management || "Blog do CAFCA") + '</span>' +
    '<h3><a href="' + esc(href) + '" data-blog-open="' + esc(row.id) + '">' + esc(row.title || "Publicação sem título") + '</a></h3>' +
    (row.summary ? '<p class="blog-card-summary">' + esc(row.summary) + '</p>' : '') +
    '<p class="blog-byline">' + (row.author_name ? 'Por ' + esc(row.author_name) : '') + (blogDate(row) ? (row.author_name ? ' · ' : '') + esc(blogDate(row)) : '') + '</p>' +
    '<a class="text-button blog-read-button" href="' + esc(href) + '" data-blog-open="' + esc(row.id) + '">Ler artigo ↗</a></div></article>';
}
function renderBlogPosts(rows) {
  const target = $("#blogPosts"), featuredTarget = $("#blogFeatured"), empty = $("#blogEmpty");
  if (!target || !featuredTarget) return;
  const search = normalizeLibrarySearch($("#blogSearch")?.value);
  const category = String($("#blogCategory")?.value || "");
  const categories = [...new Set((window.blogPostRows || []).map(row => row.management).filter(Boolean))].sort((a,b) => a.localeCompare(b,"pt-BR"));
  const select = $("#blogCategory");
  if (select) {
    const current = select.value;
    select.innerHTML = '<option value="">Todas as categorias</option>' + categories.map(item => '<option value="' + esc(item) + '">' + esc(item) + '</option>').join("");
    select.value = categories.includes(current) ? current : "";
  }
  const activeCategory = String($("#blogCategory")?.value || category);
  const filtered = rows.filter(row => {
    const haystack = normalizeLibrarySearch([row.title,row.summary,row.content,row.author_name,row.management].join(" "));
    return (!search || haystack.includes(search)) && (!activeCategory || row.management === activeCategory);
  });
  featuredTarget.innerHTML = "";
  target.innerHTML = "";
  if (!filtered.length) {
    if (empty) empty.hidden = false;
    const status = $("#blogSearchStatus");
    if (status) status.textContent = "Nenhuma publicação encontrada.";
    target.hidden = true;
    return;
  }
  if (empty) empty.hidden = true;
  const status = $("#blogSearchStatus");
  if (status) status.textContent = (search || activeCategory)
    ? filtered.length + (filtered.length === 1 ? " publicação encontrada." : " publicações encontradas.")
    : filtered.length + (filtered.length === 1 ? " publicação no Blog." : " publicações no Blog.");
  target.hidden = false;
  if (!search && !activeCategory) {
    featuredTarget.innerHTML = blogCard(filtered[0],true);
    target.innerHTML = filtered.slice(1).map(row => blogCard(row)).join("");
  } else {
    target.innerHTML = filtered.map(row => blogCard(row)).join("");
  }
  document.querySelectorAll("[data-blog-open]").forEach(link => {
    if (link.dataset.blogBound) return;
    link.dataset.blogBound = "true";
    link.addEventListener("click", event => {
      event.preventDefault();
      openBlogArticle(link.dataset.blogOpen,true);
    });
  });
}
function openBlogArticle(id, updateUrl=false) {
  const row = (window.blogPostRows || []).find(item => String(item.id) === String(id));
  const dialog = $("#blogArticleDialog"), target = $("#blogArticleContent");
  if (!row || !dialog || !target) return;
  const image = safeHttpUrl(row.image_url), source = safeHttpUrl(row.source_url);
  const href = blogPermalink(row);
  const paragraphs = String(row.content || "").split(/\n{2,}/).map(part => '<p>' + esc(part).replace(/\n/g,"<br>") + '</p>').join("");
  target.innerHTML = '<div class="blog-article-topline"><span class="blog-category">' + esc(row.management || "Blog do CAFCA") + '</span><a href="#blog" data-blog-back>Voltar ao Blog</a></div>' +
    '<h2 id="blogArticleTitle">' + esc(row.title) + '</h2>' +
    (row.summary ? '<p class="blog-article-lead">' + esc(row.summary) + '</p>' : '') +
    '<p class="blog-byline">' + (row.author_name ? 'Por ' + esc(row.author_name) : '') + (blogDate(row) ? (row.author_name ? ' · ' : '') + esc(blogDate(row)) : '') + '</p>' +
    (image ? '<img class="blog-article-cover" src="' + esc(image) + '" alt="">' : '') +
    '<div class="blog-article-text">' + paragraphs + '</div>' +
    (source ? '<p class="blog-source"><a href="' + esc(source) + '" target="_blank" rel="noopener noreferrer">Acessar referência complementar ↗</a></p>' : '') +
    '<div class="blog-share-row"><button type="button" class="btn btn-outline" data-blog-share>Compartilhar artigo</button><span class="blog-permalink-label">Link permanente desta publicação</span></div>';
  if (updateUrl && location.hash !== new URL(href).hash) history.pushState({blogArticle:String(row.id)}, "", href);
  if (!dialog.open) openAccessibleDialog(dialog, document.activeElement);
  target.querySelector("[data-blog-back]")?.addEventListener("click", event => {
    event.preventDefault();
    history.pushState({}, "", location.pathname + location.search + "#blog");
    dialog.close();
  });
  target.querySelector("[data-blog-share]")?.addEventListener("click", async () => {
    const shareData = {title:row.title,text:row.summary || "Leia no Blog do CAFCA",url:href};
    try {
      if (navigator.share) await navigator.share(shareData);
      else { await navigator.clipboard.writeText(href); alert("Link do artigo copiado!"); }
    } catch (error) {
      if (error.name !== "AbortError") {
        try { await navigator.clipboard.writeText(href); alert("Link do artigo copiado!"); }
        catch { alert("Copie o endereço desta página para compartilhar o artigo."); }
      }
    }
  });
}
function loadBlogFromRows(rows) {
  const published = rows.filter(row => row.section === "noticias" && row.status === "publicado")
    .sort((a,b) => new Date(b.published_at || b.created_at || 0) - new Date(a.published_at || a.created_at || 0));
  window.blogPostRows = published;
  renderBlogPosts(published);
  openBlogFromHash();
}
function openBlogFromHash() {
  const match = location.hash.match(/^#blog\/.*-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i);
  if (!match) return;
  const row = (window.blogPostRows || []).find(item => String(item.id) === match[1]);
  if (row) openBlogArticle(row.id,false);
}
window.addEventListener("popstate", () => {
  if (location.hash.startsWith("#blog/")) openBlogFromHash();
  else $("#blogArticleDialog")?.close();
});
window.addEventListener("hashchange", () => {
  if (location.hash.startsWith("#blog/")) openBlogFromHash();
  else if (location.hash === "#blog") $("#blogArticleDialog")?.close();
})
$("#blogSearch")?.addEventListener("input", () => renderBlogPosts(window.blogPostRows || []));
$("#blogCategory")?.addEventListener("change", () => renderBlogPosts(window.blogPostRows || []));
$("#blogArticleDialog")?.addEventListener("click", event => {
  if (event.target === event.currentTarget || event.target.closest("[data-blog-close]")) event.currentTarget.close();
});

function normalizeLibrarySearch(value) {
  return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR").trim();
}
function renderPhysicalBookSearch() {
  const term = normalizeLibrarySearch($("#bookSearch")?.value);
  const rows = window.bookRows || [];
  const filtered = term ? rows.filter(book =>
    [book.title, book.author, book.category, book.publisher]
      .some(value => normalizeLibrarySearch(value).includes(term))
  ) : rows;
  const target = $("#books");
  if (target) target.innerHTML = filtered.length
    ? renderWithShowMore(filtered, book => cards([book], "book"), "livros")
    : '<p class="muted">Nenhum livro encontrado. Experimente buscar por outro título, autoria ou categoria.</p>';
  const status = $("#bookSearchStatus");
  if (status) status.textContent = term
    ? filtered.length + (filtered.length === 1 ? " livro encontrado." : " livros encontrados.") + " Os resultados aparecem logo abaixo da busca."
    : rows.length + (rows.length === 1 ? " livro disponível no acervo. Consulte a disponibilidade para empréstimo presencial." : " livros disponíveis no acervo. Consulte a disponibilidade para empréstimo presencial.");
}
function renderDigitalLibrarySearch() {
  const term = normalizeLibrarySearch($("#digitalBookSearch")?.value);
  const rows = (window.portalContentRows || []).filter(item => item.section === "biblioteca_digital");
  const filtered = term ? rows.filter(book =>
    [book.title, book.author_name, book.management, book.summary, book.content]
      .some(value => normalizeLibrarySearch(value).includes(term))
  ) : rows;
  const target = $("#digitalLibrary");
  if (target) target.innerHTML = filtered.length
    ? renderWithShowMore(filtered, book => portalCards([book]), "materiais")
    : '<p class="muted">Nenhum material encontrado. Experimente buscar por outro título, autoria ou área.</p>';
  const status = $("#digitalBookSearchStatus");
  if (status) status.textContent = term
    ? filtered.length + (filtered.length === 1 ? " material encontrado." : " materiais encontrados.")
    : rows.length + (rows.length === 1 ? " material disponível para consulta." : " materiais disponíveis para consulta.");
}

function safeHttpUrl(value) {
  try {
    const url = new URL(String(value || ""));
    return ["http:", "https:"].includes(url.protocol) ? url.href : "";
  } catch { return ""; }
}
function portalCards(rows) {
  if (!rows?.length) return '<p class="muted">Nenhum conteúdo publicado nesta seção.</p>';
  return rows.map(x => {
    const meta = x.extra_links && typeof x.extra_links === "object" ? x.extra_links : {};
    const img = safeHttpUrl(x.image_url), link = safeHttpUrl(x.source_url);
    if (x.section === "atas_assembleias" || x.section === "comunicacao_gestao") {
      const type = meta.record_type || (x.section === "atas_assembleias" ? "Registro" : "Comunicado");
      const date = meta.record_date ? new Date(meta.record_date + "T12:00:00").toLocaleDateString("pt-BR") : "";
      const pdfUrl = safeHttpUrl(meta.pdf_url);
      return `<article class="content-card compact-info-card portal-record-card">${type ? `<span class="tag">${esc(type)}</span>` : ""}${x.title ? `<h3>${esc(x.title)}</h3>` : ""}${date ? `<p class="fineprint">Data: ${date}</p>` : ""}${x.summary ? `<p class="portal-preview">${esc(x.summary)}</p>` : ""}<details class="card-details portal-more"><summary>Ver mais</summary><div class="card-details-content">${x.summary ? `<p>${esc(x.summary)}</p>` : ""}${x.content ? `<p style="white-space:pre-wrap">${esc(x.content)}</p>` : ""}${pdfUrl ? `<p><a href="${esc(pdfUrl)}" target="_blank" rel="noopener noreferrer">Abrir PDF ↗</a></p>` : ""}${link ? `<p><a href="${esc(link)}" target="_blank" rel="noopener noreferrer">Abrir link / Google Drive ↗</a></p>` : ""}</div></details></article>`;
    }
    if (x.section === "producao") {
      const workType = meta.work_type || "Produção estudantil";
      const details = Boolean(x.content || link);
      return `<article class="content-card production-card">
        <span class="tag">${esc(workType)}</span>
        <h3>${esc(x.title || "Produção sem título")}</h3>
        ${x.summary ? `<p class="production-summary">${esc(x.summary)}</p>` : ""}
        <p class="production-byline">${x.author_name ? "Por " + esc(x.author_name) : "Autoria não informada"}${meta.course ? " · " + esc(meta.course) : ""}</p>
        ${details ? `<details class="card-details portal-more"><summary>Conhecer a produção</summary><div class="card-details-content">${x.content ? `<p style="white-space:pre-wrap">${esc(x.content)}</p>` : ""}${link ? `<p><a href="${esc(link)}" target="_blank" rel="noopener noreferrer">Acessar trabalho ou material ↗</a></p>` : ""}</div></details>` : ""}
      </article>`;
    }
    if (x.section === "ufmg") {
      const type = meta.record_type || "Informação UFMG";
      const hasMore = Boolean(x.content || x.summary || link || img);
      return `<article class="content-card compact-info-card portal-record-card">
        <span class="tag">${esc(type)}</span>
        <h3>${esc(x.title)}</h3>
        ${x.summary ? `<p class="portal-preview">${esc(x.summary)}</p>` : ""}
        ${hasMore ? `<details class="card-details portal-more"><summary>Ver mais</summary><div class="card-details-content">
          ${x.summary ? `<p>${esc(x.summary)}</p>` : ""}
          ${x.content ? `<p style="white-space:pre-wrap">${esc(x.content)}</p>` : ""}
          ${img ? `<img src="${esc(img)}" alt="${esc(x.title)}" loading="lazy" class="portal-content-image">` : ""}
          ${link ? `<p><a href="${esc(link)}" target="_blank" rel="noopener noreferrer">Acessar notícia ou página oficial ↗</a></p>` : ""}
        </div></details>` : ""}
      </article>`;
    }
    if (x.section === "memoria") {
      const recordType = meta.record_type || x.management || "Registro histórico";
      const recordDate = meta.record_date
        ? new Date(meta.record_date + "T12:00:00").toLocaleDateString("pt-BR")
        : (x.semester || "");
      const hasDetails = Boolean(x.content || link);
      return `<article class="content-card memory-card">
        <span class="tag">${esc(recordType)}</span>
        ${img ? `<button type="button" class="news-image-open memory-image-open" data-image-src="${esc(img)}" data-image-alt="${esc(x.title)}" aria-label="Ampliar imagem: ${esc(x.title)}"><img src="${esc(img)}" alt="${esc(x.title)}" loading="lazy"></button>` : ""}
        <h3>${esc(x.title)}</h3>
        ${recordDate ? `<p class="memory-date">${esc(recordDate)}</p>` : ""}
        ${x.summary ? `<p class="memory-summary">${esc(x.summary)}</p>` : ""}
        ${hasDetails ? `<details class="card-details memory-details"><summary>Ver registro completo</summary><div class="card-details-content">${x.content ? `<p style="white-space:pre-wrap">${esc(x.content)}</p>` : ""}${link ? `<p><a href="${esc(link)}" target="_blank" rel="noopener noreferrer">Acessar documento ou material ↗</a></p>` : ""}</div></details>` : ""}
      </article>`;
    }
    if (x.section === "oportunidades") { const m=x.extra_links||{}; const extras=[["Prazo",m.deadline],["Modalidade",m.mode],["Bolsa / remuneração",m.pay],["Carga horária",m.hours],["Localização",m.location]].filter(v=>v[1]).map(v=>`<p><b>${v[0]}:</b> ${esc(v[1])}</p>`).join(""); return `<article class="content-card compact-info-card"><span class="tag">${esc(m.opportunity_type||"Oportunidade")}</span><h3>${esc(x.title)}</h3>${m.organization?`<p><b>Instituição:</b> ${esc(m.organization)}</p>`:""}${x.summary?`<p>${esc(x.summary)}</p>`:""}<details class="card-details"><summary>Ver detalhes e requisitos</summary><div class="card-details-content">${x.content?`<p style="white-space:pre-wrap">${esc(x.content)}</p>`:""}${extras}${link?`<p><a href="${esc(link)}" target="_blank" rel="noopener noreferrer">Ver oportunidade / inscrever-se ↗</a></p>`:""}</div></details></article>`; }
    if (x.section === "calouros") {
      return `<article class="content-card compact-info-card"><h3>${esc(x.title)}</h3><details class="card-details"><summary>Ver orientações e materiais</summary><div class="card-details-content">${x.summary ? `<p>${esc(x.summary)}</p>` : ""}${x.content ? `<p style="white-space:pre-wrap">${esc(x.content)}</p>` : ""}${link ? `<p><a href="${esc(link)}" target="_blank" rel="noopener noreferrer">Acessar materiais e links ↗</a></p>` : ""}</div></details></article>`;
    }
    if (x.section === "contatos_fafich") {
      return `<article class="content-card compact-info-card"><h3>${esc(x.title)}</h3>${x.summary ? `<p>${esc(x.summary)}</p>` : ""}<details class="card-details"><summary>Ver contatos e atendimento</summary><div class="card-details-content">${x.content ? `<p style="white-space:pre-wrap">${esc(x.content)}</p>` : ""}${meta.contact_email ? `<p><b>E-mail:</b> <a href="mailto:${esc(meta.contact_email)}">${esc(meta.contact_email)}</a></p>` : ""}${meta.contact_phone ? `<p><b>Telefone:</b> <a href="tel:${esc(String(meta.contact_phone).replace(/[^+0-9]/g, ""))}">${esc(meta.contact_phone)}</a></p>` : ""}${meta.contact_location ? `<p><b>Local:</b> ${esc(meta.contact_location)}</p>` : ""}${meta.contact_hours ? `<p><b>Horário:</b> ${esc(meta.contact_hours)}</p>` : ""}${link ? `<p><a href="${esc(link)}" target="_blank" rel="noopener noreferrer">Página oficial ↗</a></p>` : ""}</div></details></article>`;
    }
    if (x.section === "biblioteca_digital") {
      return `<article class="content-card digital-book-compact-card">
        ${x.management ? `<span class="tag">${esc(x.management)}</span>` : ""}
        <h3>${esc(x.title)}</h3>
        ${x.author_name ? `<p><b>Autoria:</b> ${esc(x.author_name)}</p>` : ""}
        <details class="card-details">
          <summary>Ver todas as informações</summary>
          <div class="card-details-content">
            ${img ? `<img src="${esc(img)}" alt="${esc(x.title)}" loading="lazy">` : ""}
            ${x.summary ? `<p>${esc(x.summary)}</p>` : ""}
            ${link ? `<p><a href="${esc(link)}" target="_blank" rel="noopener noreferrer">Acessar livro no Google Drive ↗</a></p>` : ""}
          </div>
        </details>
      </article>`;
    }
    return `<article class="content-card">
      ${img ? `<img src="${esc(img)}" alt="${esc(x.title)}" loading="lazy" style="width:100%;max-height:260px;object-fit:cover;border-radius:12px;margin:10px 0;">` : ""}
      <span class="tag">${esc(meta.work_type || "CAFCA")}</span>
      <h3>${esc(x.title)}</h3>
      ${x.author_name ? `<p><b>Autoria:</b> ${esc(x.author_name)}</p>` : ""}
      ${x.semester ? `<p><b>Período:</b> ${esc(x.semester)}</p>` : ""}
      ${x.management ? `<p><b>Gestão:</b> ${esc(x.management)}</p>` : ""}
      ${x.summary ? `<p>${esc(x.summary)}</p>` : ""}
      ${x.content ? `<p style="white-space:pre-wrap">${esc(x.content)}</p>` : ""}
      ${link ? `<p><a href="${esc(link)}" target="_blank" rel="noopener noreferrer">Acessar material / notícia ↗</a></p>` : ""}
    </article>`;
  }).join("");
}
async function loadPortalPublic() {
  const { data, error } = await db.from("portal_conteudos").select("*")
    .eq("status", "publicado")
    .order("published_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });
  if (error) {
    console.error("Erro ao carregar conteúdos do portal:", error);
    Object.values(portalSections).forEach(sel => {
      const el = $(sel);
      if (el) el.innerHTML = '<p class="muted">Não foi possível carregar esta seção no momento.</p>';
    });
    return;
  }
  window.portalContentRows = data || [];
  loadBlogFromRows(data || []);
  for (const [section, sel] of Object.entries(portalSections)) {
    const el = $(sel);
    if (!el) continue;
    let rows = (data || []).filter(x => x.section === section);
    if (["calouros", "contatos_fafich", "atas_assembleias", "comunicacao_gestao"].includes(section)) rows.sort((a,b) => Number(a.extra_links?.display_order ?? 0) - Number(b.extra_links?.display_order ?? 0) || new Date(b.published_at || b.created_at || 0) - new Date(a.published_at || a.created_at || 0));
    if (section === "oportunidades") {
      renderOpportunitySearch();
    } else if (section === "producao") {
      renderStudentProductionSearch();
    } else if (section === "memoria") {
      renderMemorySearch();
    } else if (section === "biblioteca_digital") {
      renderDigitalLibrarySearch();
    } else {
      const label = ({
        producao: "produções", ufmg: "informações", memoria: "registros",
        calouros: "conteúdos", oportunidades: "oportunidades",
        contatos_fafich: "contatos", atas_assembleias: "registros",
        comunicacao_gestao: "comunicados"
      })[section] || "itens";
      el.innerHTML = renderWithShowMore(rows, item => portalCards([item]), label);
    }
  }
}

function renderOpportunitySearch() {
  const term = normalizeLibrarySearch($("#opportunitySearch")?.value);
  const type = $("#opportunityType")?.value || "";
  const rows = (window.portalContentRows || []).filter(x => x.section === "oportunidades");
  const select = $("#opportunityType");
  if (select && !select.dataset.optionsReady) {
    const types = [...new Set(rows.map(x => x.extra_links?.opportunity_type).filter(Boolean))].sort((a,b) => a.localeCompare(b,"pt-BR"));
    types.forEach(value => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = value;
      select.append(option);
    });
    select.dataset.optionsReady = "true";
  }
  const filtered = rows.filter(x => {
    const meta = x.extra_links && typeof x.extra_links === "object" ? x.extra_links : {};
    const matchesType = !type || meta.opportunity_type === type;
    const matchesTerm = !term || [x.title, x.summary, x.content, x.management, meta.opportunity_type,
      meta.organization, meta.deadline, meta.mode, meta.pay, meta.hours, meta.location]
      .some(value => normalizeLibrarySearch(value).includes(term));
    return matchesType && matchesTerm;
  });
  const target = $("#portalOpportunities");
  if (target) target.innerHTML = filtered.length
    ? renderWithShowMore(filtered, item => portalCards([item]), "oportunidades")
    : '<p class="muted">Nenhuma oportunidade encontrada. Experimente outro termo ou modalidade.</p>';
  const status = $("#opportunitySearchStatus");
  if (status) status.textContent = term || type
    ? filtered.length + (filtered.length === 1 ? " oportunidade encontrada." : " oportunidades encontradas.")
    : rows.length + (rows.length === 1 ? " oportunidade publicada." : " oportunidades publicadas.");
}
$("#opportunitySearch")?.addEventListener("input", renderOpportunitySearch);
$("#opportunityType")?.addEventListener("change", renderOpportunitySearch);

function renderStudentProductionSearch() {
  const term = normalizeLibrarySearch($("#productionSearch")?.value);
  const type = $("#productionType")?.value || "";
  const rows = (window.portalContentRows || []).filter(x => x.section === "producao");
  const filtered = rows.filter(x => {
    const meta = x.extra_links && typeof x.extra_links === "object" ? x.extra_links : {};
    const matchesType = !type || meta.work_type === type;
    const matchesTerm = !term || [x.title, x.summary, x.content, x.author_name, meta.course, meta.work_type]
      .some(value => normalizeLibrarySearch(value).includes(term));
    return matchesType && matchesTerm;
  });
  const target = $("#portalProducao");
  if (target) target.innerHTML = filtered.length
    ? renderWithShowMore(filtered, item => portalCards([item]), "produções")
    : '<p class="muted">Nenhuma produção encontrada com essa busca. Experimente outro termo ou formato.</p>';
  const status = $("#productionSearchStatus");
  if (status) status.textContent = term || type
    ? filtered.length + (filtered.length === 1 ? " produção encontrada." : " produções encontradas.")
    : rows.length + (rows.length === 1 ? " produção publicada." : " produções publicadas.");
}
$("#productionSearch")?.addEventListener("input", renderStudentProductionSearch);
$("#productionType")?.addEventListener("change", renderStudentProductionSearch);

function renderMemorySearch() {
  const term = normalizeLibrarySearch($("#memorySearch")?.value);
  const rows = (window.portalContentRows || []).filter(x => x.section === "memoria");
  const filtered = term ? rows.filter(x =>
    [x.title, x.summary, x.content, x.management, x.semester, x.extra_links?.record_type,
     x.extra_links?.record_date]
      .some(value => normalizeLibrarySearch(value).includes(term))
  ) : rows;
  const target = $("#portalMemoria");
  if (target) target.innerHTML = filtered.length
    ? renderWithShowMore(filtered, item => portalCards([item]), "registros")
    : '<p class="muted">Nenhum registro encontrado. Experimente buscar por outro nome, período ou assunto.</p>';
  const status = $("#memorySearchStatus");
  if (status) status.textContent = term
    ? filtered.length + (filtered.length === 1 ? " registro encontrado." : " registros encontrados.")
    : rows.length + (rows.length === 1 ? " registro histórico disponível." : " registros históricos disponíveis.");
}
$("#memorySearch")?.addEventListener("input", renderMemorySearch);

$("#digitalBookSearch")?.addEventListener("input", renderDigitalLibrarySearch);
function setupStudentWorkForm() {
  const form = $("#studentWorkForm");
  if (!form || form.dataset.ready) return;
  form.dataset.ready = "true";
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    const status = $("#studentWorkStatus");
    const d = new FormData(form);
    const payload = {
      section: "producao",
      title: String(d.get("title") || "").trim(),
      summary: String(d.get("summary") || "").trim(),
      content: String(d.get("content") || "").trim(),
      author_name: String(d.get("author_name") || "").trim(),
      extra_links: {
        author_email: String(d.get("author_email") || "").trim(),
        course: String(d.get("course") || "").trim(),
        work_type: String(d.get("work_type") || "").trim()
      },
      website: String(d.get("website") || "").trim(),
      status: "pendente", published_at: null
    };
    if (!payload.title || !payload.summary || !payload.content ||
        !payload.author_name || !payload.extra_links.author_email) {
      status.textContent = "Preencha os campos obrigatórios antes de enviar.";
      return;
    }
    button.disabled = true;
    status.textContent = "Enviando sua produção para avaliação...";
    try {
      // O arquivo de imagem do formulário não é enviado publicamente.
      // A gestão poderá adicionar a imagem após a avaliação.
      const { data: result, error } = await db.functions.invoke("submit-cafca-public-form", {
        body: { type: "student_work", data: payload }
      });
      if (error) throw error;
      if (!result?.success) throw new Error(result?.error || "Não foi possível registrar a produção.");
      form.reset();
      status.textContent = "Recebemos sua produção! Ela ficará pendente até a avaliação da gestão do CAFCA. A gestão poderá incluir uma imagem após a aprovação.";
    } catch (error) {
      console.error("Erro ao enviar produção estudantil:", error);
      status.textContent = "Não foi possível enviar sua produção. Tente novamente mais tarde.";
    } finally { button.disabled = false; }
  });
}

function renderPortalAdmin(rows = []) {
  const target = $("#managePortalContents");
  const digitalTarget = $("#manageDigitalLibrary");
  const studentTarget = $("#manageStudentWorks");
  if (!target || !digitalTarget || !studentTarget) return;
  const ordered = [...rows].sort((a,b) => {
    const rank = { pendente:0, aprovado:1, publicado:2, recusado:3 };
    return (rank[a.status] ?? 4) - (rank[b.status] ?? 4) ||
      new Date(b.created_at || 0) - new Date(a.created_at || 0);
  });
  const labels = { pendente:"Pendente de avaliação", aprovado:"Aprovado — aguardando publicação", publicado:"Publicado", recusado:"Recusado" };
  const digitalBooks = ordered.filter(x => x.section === "biblioteca_digital");
  const blogPosts = ordered.filter(x => x.section === "noticias");
  const blogTarget = $("#manageBlogPosts");
  if (blogTarget) blogTarget.innerHTML = blogPosts.length ? blogPosts.map(row =>
    '<article class="manage-item"><div class="notification-meta"><span class="tag">' + esc(row.management || "Sem categoria") + '</span><span class="notification-state ' + (row.status === "publicado" ? "is-published" : "is-draft") + '">' + (row.status === "publicado" ? "Publicado" : "Rascunho") + '</span></div><strong>' + esc(row.title || "Sem título") + '</strong><p>' + esc(row.summary || "") + '</p><small>' + esc(row.author_name || "Autoria não informada") + '</small><div class="manage-actions"><button type="button" data-blog-toggle="' + esc(row.id) + '" data-status="' + esc(row.status) + '">' + (row.status === "publicado" ? "Retirar do Blog" : "Publicar") + '</button><button type="button" class="danger" data-blog-delete="' + esc(row.id) + '">Excluir</button></div></article>'
  ).join("") : '<p class="muted">Nenhuma publicação cadastrada.</p>';
  const submissions = ordered.filter(x => x.section === "blog_submissions");
  const submissionsTarget = $("#manageBlogSubmissions");
  if (submissionsTarget) submissionsTarget.innerHTML = submissions.length ? submissions.map(row => {
    const meta = row.extra_links && typeof row.extra_links === "object" ? row.extra_links : {};
    const statusLabel = row.status === "pendente" ? "Aguardando avaliação" : row.status === "recusado" ? "Recusado" : row.status;
    return '<article class="manage-item blog-submission-item"><div class="notification-meta"><span class="tag">' + esc(row.management || "Sem categoria") + '</span><span class="notification-state ' + (row.status === "pendente" ? "is-draft" : "is-published") + '">' + esc(statusLabel) + '</span></div><strong>' + esc(row.title || "Texto sem título") + '</strong><p>' + esc(row.summary || "") + '</p><p><b>Autoria:</b> ' + esc(row.author_name || "Não informada") + '</p><p><b>E-mail de contato:</b> ' + esc(meta.author_email || "Não informado") + '</p><details class="card-details"><summary>Ler texto enviado</summary><div class="blog-submission-preview">' + esc(row.content || "").replace(/\n/g,"<br>") + '</div>' + (safeHttpUrl(row.source_url) ? '<p><a href="' + esc(safeHttpUrl(row.source_url)) + '" target="_blank" rel="noopener noreferrer">Abrir referência ↗</a></p>' : '') + '</details>' +
    (row.status === "pendente" ? '<details class="card-details blog-review-editor"><summary>Editar e preparar publicação</summary><form data-blog-review="' + esc(row.id) + '"><label>Título<input name="title" maxlength="220" required value="' + esc(row.title || "") + '"></label><label>Resumo<textarea name="summary" rows="3" maxlength="1000" required>' + esc(row.summary || "") + '</textarea></label><div class="form-grid"><label>Autoria<input name="author_name" maxlength="160" required value="' + esc(row.author_name || "") + '"></label><label>Categoria<select name="management" required>' + ["Filosofia","Universidade","Movimento estudantil","Cultura","Produção estudantil","CAFCA"].map(cat => '<option' + (row.management === cat ? ' selected' : '') + '>' + cat + '</option>').join("") + '</select></label></div><label>Link complementar<input name="source_url" type="url" value="' + esc(row.source_url || "") + '"></label><label>Texto revisado<textarea name="content" rows="12" maxlength="50000" required>' + esc(row.content || "") + '</textarea></label><button type="submit" class="btn btn-primary">Salvar e publicar no Blog</button></form></details><div class="manage-actions"><button type="button" class="danger" data-blog-submission-reject="' + esc(row.id) + '">Recusar envio</button><button type="button" class="danger" data-blog-submission-delete="' + esc(row.id) + '">Excluir</button></div>' : '<div class="manage-actions"><button type="button" class="danger" data-blog-submission-delete="' + esc(row.id) + '">Excluir registro</button></div>') + '</article>';
  }).join("") : '<p class="muted">Nenhum texto enviado pela comunidade até o momento.</p>';
  const freshers = ordered.filter(x => x.section === "calouros").sort((a,b) => Number(a.extra_links?.display_order ?? 0) - Number(b.extra_links?.display_order ?? 0));
  const minutes = ordered.filter(x => x.section === "atas_assembleias").sort((a,b) => Number(a.extra_links?.display_order ?? 0) - Number(b.extra_links?.display_order ?? 0));
  const managementComms = ordered.filter(x => x.section === "comunicacao_gestao").sort((a,b) => Number(a.extra_links?.display_order ?? 0) - Number(b.extra_links?.display_order ?? 0));
  const renderManagedRecords = (items, targetId, key) => { const el = $(targetId); if (el) el.innerHTML = items.length ? items.map(x => `<article class="manage-item">${x.title ? `<strong>${esc(x.title)}</strong>` : "<strong>Publicação sem título</strong>"}${x.extra_links?.record_type ? `<p>${esc(x.extra_links.record_type)}</p>` : ""}${x.extra_links?.record_date ? `<p>Data: ${esc(new Date(x.extra_links.record_date + "T12:00:00").toLocaleDateString("pt-BR"))}</p>` : ""}${x.summary ? `<p>${esc(x.summary)}</p>` : ""}${x.extra_links?.pdf_url ? `<p><a href="${esc(safeHttpUrl(x.extra_links.pdf_url))}" target="_blank" rel="noopener noreferrer">Abrir PDF ↗</a></p>` : ""}${x.source_url ? `<p><a href="${esc(safeHttpUrl(x.source_url))}" target="_blank" rel="noopener noreferrer">Abrir link / Drive ↗</a></p>` : ""}<div class="manage-actions"><button type="button" data-record-delete="${esc(x.id)}" data-record-section="${key}">Excluir</button></div></article>`).join("") : '<p class="muted">Nenhuma publicação cadastrada.</p>'; };
  renderManagedRecords(minutes, "#manageMinutes", "atas_assembleias");
  renderManagedRecords(managementComms, "#manageManagementComms", "comunicacao_gestao");
  const fafichContacts = ordered.filter(x => x.section === "contatos_fafich").sort((a,b) => Number(a.extra_links?.display_order ?? 0) - Number(b.extra_links?.display_order ?? 0));
  const fafichList = $("#manageFafichContacts");
  if (fafichList) fafichList.innerHTML = fafichContacts.length ? fafichContacts.map(x => `
    <article class="manage-item"><strong>${esc(x.title)}</strong>
      ${x.summary ? `<p>${esc(x.summary)}</p>` : ""}
      ${x.extra_links?.contact_email ? `<p>${esc(x.extra_links.contact_email)}</p>` : ""}
      <label>Ordem de exibição<input type="number" step="1" value="${Number(x.extra_links?.display_order ?? 0)}" data-fafich-order="${esc(x.id)}"></label>
      <div class="manage-actions"><button type="button" data-fafich-save-order="${esc(x.id)}">Salvar ordem</button><button type="button" data-fafich-edit="${esc(x.id)}">Editar</button><button type="button" class="danger" data-fafich-delete="${esc(x.id)}">Excluir</button></div>
    </article>`).join("") : '<p class="muted">Nenhum contato cadastrado.</p>';
  const freshersList = $("#manageFreshersList");
  if (freshersList) freshersList.innerHTML = freshers.length ? freshers.map(x => `
    <article class="manage-item">
      <strong>${esc(x.title)}</strong>
      <details class="card-details"><summary>Ver conteúdo cadastrado</summary>
        ${x.summary ? `<p>${esc(x.summary)}</p>` : ""}
        ${x.content ? `<p style="white-space:pre-wrap">${esc(x.content)}</p>` : ""}
        ${safeHttpUrl(x.source_url) ? `<p><a href="${esc(safeHttpUrl(x.source_url))}" target="_blank" rel="noopener noreferrer">Abrir material ↗</a></p>` : ""}
      </details>
      <label>Ordem de exibição<input type="number" step="1" value="${Number(x.extra_links?.display_order ?? 0)}" data-freshers-order="${esc(x.id)}"></label>
      <div class="manage-actions"><button type="button" data-freshers-save-order="${esc(x.id)}">Salvar ordem</button><button type="button" class="danger" data-freshers-delete="${esc(x.id)}">Excluir</button></div>
    </article>
  `).join("") : '<p class="muted">Nenhum conteúdo cadastrado para os calouros.</p>';
  const studentWorks = ordered.filter(x => x.section === "producao");
  const workCounts = {pendente:0,aprovado:0,publicado:0,recusado:0};
  studentWorks.forEach(x => { if (Object.prototype.hasOwnProperty.call(workCounts,x.status)) workCounts[x.status]++; });
  studentTarget.innerHTML = `
    <div class="admin-stats" style="margin:18px 0 24px;">
      <article class="admin-stat"><span>Pendentes de avaliação</span><strong>${workCounts.pendente}</strong></article>
      <article class="admin-stat"><span>Aprovados</span><strong>${workCounts.aprovado}</strong></article>
      <article class="admin-stat"><span>Publicados</span><strong>${workCounts.publicado}</strong></article>
      <article class="admin-stat"><span>Recusados</span><strong>${workCounts.recusado}</strong></article>
    </div>
    <div class="manage-list">
      ${["pendente","aprovado","publicado","recusado"].map(status => {
        const items = studentWorks.filter(x => x.status === status);
        return `<section class="student-work-group">
          <h3>${labels[status]} <small>(${items.length})</small></h3>
          ${items.length ? items.map(x => {
            const meta = x.extra_links && typeof x.extra_links === "object" ? x.extra_links : {};
            const img = safeHttpUrl(x.image_url);
            return `<article class="manage-item">
              <strong>${esc(x.title || "Produção sem título")}</strong>
              <p><b>Autoria:</b> ${esc(x.author_name || "Não informada")}</p>
              ${meta.course ? `<p><b>Curso/vínculo:</b> ${esc(meta.course)}</p>` : ""}
              ${meta.work_type ? `<p><b>Tipo de produção:</b> ${esc(meta.work_type)}</p>` : ""}
              ${meta.author_email ? `<p><b>E-mail:</b> ${esc(meta.author_email)}</p>` : ""}
              ${x.summary ? `<p><b>Resumo:</b> ${esc(x.summary)}</p>` : ""}
              ${x.content ? `<details class="card-details"><summary>Ver trabalho / conteúdo</summary><p style="white-space:pre-wrap">${esc(x.content)}</p></details>` : ""}
              ${img ? `<img src="${esc(img)}" alt="${esc(x.title)}" style="display:block;max-width:320px;max-height:190px;object-fit:cover;border-radius:10px;margin:10px 0;">` : ""}
              <label>Adicionar/substituir imagem<input type="file" accept="image/jpeg,image/png,image/webp" data-portal-image="${esc(x.id)}"></label>
              <div class="manage-actions">
                <button type="button" data-portal-edit="${esc(x.id)}">Editar texto</button>
                ${status === "publicado" ? `<button type="button" data-portal-unpublish="${esc(x.id)}">Retirar do ar</button>` : `<button type="button" data-portal-publish="${esc(x.id)}">Publicar</button>`}
                ${status !== "recusado" ? `<button type="button" class="danger" data-portal-reject="${esc(x.id)}">Recusar</button>` : ""}
                <button type="button" class="danger" data-portal-delete="${esc(x.id)}">Excluir</button>
              </div><small>Recebido em ${esc(date(x.created_at))}</small>
            </article>`;
          }).join("") : '<p class="muted">Nenhum trabalho nesta situação.</p>'}
        </section>`;
      }).join("")}
    </div>`;
  const otherContents = ordered.filter(x => !["producao", "biblioteca_digital", "contatos_fafich", "atas_assembleias", "comunicacao_gestao"].includes(x.section));
  digitalTarget.innerHTML = `
    <div class="admin-columns" style="margin-bottom:30px;">
      <form id="digitalBookForm" class="form-card">
        <h3>Cadastrar livro na Biblioteca Digital</h3>
        <label>Título do livro<input name="title" maxlength="200" required></label>
        <label>Autor(a)<input name="author_name" maxlength="150"></label>
        <label>Área / categoria<input name="management" maxlength="120" placeholder="Ex.: Filosofia política, Ética, Estética"></label>
        <label>Descrição breve<textarea name="summary" rows="4" maxlength="1000" placeholder="Apresentação do livro (opcional)"></textarea></label>
        <label>Link do Google Drive (opcional)<input name="source_url" type="url" placeholder="https://drive.google.com/..."></label>
        <p class="fineprint">Somente o título é obrigatório. Autoria, categoria, descrição e link são opcionais; campos vazios não aparecerão no site. Configure o compartilhamento do Drive para permitir o acesso pelo link.</p>
        <button type="submit" class="btn btn-primary">Adicionar livro ao acervo</button>
        <p id="digitalBookStatus" role="status"></p>
      </form>
      <div>
        <h3>Livros cadastrados</h3>
        <div id="digitalBookAdminList" class="manage-list">
          ${digitalBooks.length ? digitalBooks.map(x => `
            <article class="manage-item">
              <strong>${esc(x.title)}</strong>
              ${x.author_name ? `<p><b>Autoria:</b> ${esc(x.author_name)}</p>` : ""}
              ${x.management ? `<p><b>Categoria:</b> ${esc(x.management)}</p>` : ""}
              ${x.summary ? `<p>${esc(x.summary)}</p>` : ""}
              ${safeHttpUrl(x.source_url) ? `<p><a href="${esc(safeHttpUrl(x.source_url))}" target="_blank" rel="noopener noreferrer">Abrir link cadastrado ↗</a></p>` : ""}
              <div class="manage-actions">
                <button type="button" data-digital-edit="${esc(x.id)}">Editar</button>
                <button type="button" class="danger" data-digital-delete="${esc(x.id)}">Excluir</button>
              </div>
            </article>
          `).join("") : '<p class="muted">Nenhum livro cadastrado.</p>'}
        </div>
      </div>
    </div>
`;
  target.innerHTML = `
    <h3>Outras publicações e conteúdos recebidos</h3>
    <form id="portalAdminForm" class="form-card" style="margin-bottom:24px;">
      <h3>Publicar conteúdo em uma seção</h3>
      <label>Seção<select name="section" required>
        <option value="ufmg">Informações UFMG</option>
        <option value="memoria">Memória do CAFCA</option>
        <option value="calouros">Espaço dos calouros</option>
        <option value="oportunidades">Oportunidades</option>
      </select></label>
      <label>Título<input name="title" maxlength="200" required></label>
      <label>Apresentação breve<textarea name="summary" rows="3" maxlength="1000"></textarea></label>
      <label>Texto / informações<textarea name="content" rows="6" maxlength="30000"></textarea></label>
      <label>Autoria (opcional)<input name="author_name" maxlength="150"></label>
      <div class="form-grid">
        <label>Semestre<input name="semester" placeholder="Ex.: 2027.1" maxlength="30"></label>
        <label>Gestão / categoria<input name="management" maxlength="150" placeholder="Gestão responsável ou categoria do acervo"></label>
      </div>
      <div class="form-grid"><label>Instituição / empresa<input name="opportunity_org" maxlength="200"></label><label>Categoria<input name="opportunity_type" placeholder="Estágio, emprego, bolsa..."></label><label>Prazo de inscrição<input name="opportunity_deadline" type="date"></label><label>Modalidade<input name="opportunity_mode" placeholder="Presencial, remoto ou híbrido"></label><label>Bolsa / remuneração<input name="opportunity_pay"></label><label>Carga horária<input name="opportunity_hours"></label><label>Localização<input name="opportunity_location"></label></div>
      <label>Link externo<input name="source_url" type="url" placeholder="https://"></label>
      <label>Imagem<input name="image" type="file" accept="image/jpeg,image/png,image/webp"></label>
      <p class="fineprint">JPG, PNG ou WEBP, até 5 MB. Conteúdo publicado pela área administrativa.</p>
      <button type="submit" class="btn btn-primary">Publicar conteúdo</button>
      <p id="portalAdminStatus" role="status"></p>
    </form>
    <h3>Conteúdos recebidos e publicados</h3>
    <div id="portalAdminList" class="manage-list">
      ${otherContents.length ? otherContents.map(x => {
        const meta = x.extra_links && typeof x.extra_links === "object" ? x.extra_links : {};
        const img = safeHttpUrl(x.image_url);
        return `<article class="manage-item">
          <strong>${esc(x.title)}</strong>
          <p><b>Seção:</b> ${esc(portalSectionNames[x.section] || "Produção estudantil")}</p>
          <p><b>Situação:</b> ${esc(labels[x.status] || x.status)}</p>
          ${x.author_name ? `<p><b>Autoria:</b> ${esc(x.author_name)}</p>` : ""}
          ${meta.author_email ? `<p><b>E-mail:</b> ${esc(meta.author_email)}</p>` : ""}
          ${meta.course ? `<p><b>Curso/vínculo:</b> ${esc(meta.course)}</p>` : ""}
          ${meta.work_type ? `<p><b>Tipo:</b> ${esc(meta.work_type)}</p>` : ""}
          ${x.summary ? `<p>${esc(x.summary)}</p>` : ""}
          ${x.content ? `<p style="white-space:pre-wrap">${esc(x.content)}</p>` : ""}
          ${img ? `<img src="${esc(img)}" alt="${esc(x.title)}" style="display:block;max-width:320px;max-height:190px;object-fit:cover;border-radius:10px;margin:10px 0;">` : ""}
          <label>Adicionar/substituir imagem<input type="file" accept="image/jpeg,image/png,image/webp" data-portal-image="${esc(x.id)}"></label>
          <div class="manage-actions">
            <button type="button" data-portal-edit="${esc(x.id)}">Editar texto</button>
            ${x.status === "publicado" ? `<button type="button" data-portal-unpublish="${esc(x.id)}">Retirar do ar</button>` : `<button type="button" data-portal-publish="${esc(x.id)}">Publicar</button>`}
            ${x.status !== "recusado" ? `<button type="button" class="danger" data-portal-reject="${esc(x.id)}">Recusar</button>` : ""}
            <button type="button" class="danger" data-portal-delete="${esc(x.id)}">Excluir</button>
          </div><small>Recebido em ${esc(date(x.created_at))}</small>
        </article>`;
      }).join("") : '<p class="muted">Nenhum conteúdo cadastrado ou recebido.</p>'}
    </div>`;

  $("#digitalBookForm").addEventListener("submit", async e => {
    e.preventDefault();
    const form = e.currentTarget;
    const button = form.querySelector('button[type="submit"]');
    const status = $("#digitalBookStatus");
    const d = new FormData(form);
    const rawLink = String(d.get("source_url") || "").trim();
    const source_url = rawLink ? safeHttpUrl(rawLink) : null;
    if (rawLink && !source_url) {
      status.textContent = "O link deve começar com http:// ou https://.";
      return;
    }
    const payload = {
      section: "biblioteca_digital",
      title: String(d.get("title") || "").trim(),
      author_name: String(d.get("author_name") || "").trim() || null,
      management: String(d.get("management") || "").trim() || null,
      summary: String(d.get("summary") || "").trim() || null,
      content: "",
      source_url,
      status: "publicado",
      published_at: new Date().toISOString()
    };
    if (!payload.title) { status.textContent = "Informe o título do livro."; return; }
    button.disabled = true;
    status.textContent = "Adicionando livro ao acervo...";
    try {
      const { error } = await db.from("portal_conteudos").insert(payload);
      if (error) throw error;
      form.reset();
      await loadAdmin();
      await loadPublic();
      alert("Livro adicionado à Biblioteca Digital!");
    } catch (error) {
      console.error("Erro ao cadastrar livro digital:", error);
      status.textContent = "Não foi possível cadastrar o livro: " + (error.message || "verifique as permissões.");
    } finally { button.disabled = false; }
  });

  $("#digitalBookAdminList").addEventListener("click", async e => {
    const button = e.target.closest("button");
    if (!button) return;
    const row = digitalBooks.find(x => String(x.id) === (button.dataset.digitalEdit || button.dataset.digitalDelete));
    if (!row) return;
    if (button.dataset.digitalDelete) {
      if (!confirm("Excluir este livro da Biblioteca Digital?")) return;
      const { error } = await db.from("portal_conteudos").delete().eq("id", row.id);
      if (error) alert("Não foi possível excluir: " + error.message);
      else { await loadAdmin(); await loadPublic(); }
      return;
    }
    const title = prompt("Título do livro:", row.title || ""); if (title === null) return;
    const author_name = prompt("Autor(a):", row.author_name || ""); if (author_name === null) return;
    const management = prompt("Área / categoria:", row.management || ""); if (management === null) return;
    const summary = prompt("Descrição breve:", row.summary || ""); if (summary === null) return;
    const rawLink = prompt("Link do Google Drive:", row.source_url || ""); if (rawLink === null) return;
    const source_url = rawLink.trim() ? safeHttpUrl(rawLink.trim()) : null;
    if (rawLink.trim() && !source_url) { alert("O link deve começar com http:// ou https://."); return; }
    const { error } = await db.from("portal_conteudos").update({
      title: title.trim(), author_name: author_name.trim() || null,
      management: management.trim() || null,
      summary: summary.trim() || null, source_url
    }).eq("id", row.id);
    if (error) alert("Não foi possível atualizar o livro: " + error.message);
    else { await loadAdmin(); await loadPublic(); }
  });

  $("#manageFreshersList").addEventListener("click", async e => {
    const orderButton = e.target.closest("[data-freshers-save-order]");
    if (orderButton) {
      const id = orderButton.dataset.freshersSaveOrder;
      const row = freshers.find(x => String(x.id) === id);
      const input = $("#manageFreshersList").querySelector(`[data-freshers-order="${id}"]`);
      const extra_links = { ...(row?.extra_links && typeof row.extra_links === "object" ? row.extra_links : {}), display_order: Number(input?.value || 0) };
      const { error } = await db.from("portal_conteudos").update({ extra_links }).eq("id", id).eq("section", "calouros");
      if (error) alert("Não foi possível salvar a ordem: " + error.message);
      else { await loadAdmin(); await loadPublic(); }
      return;
    }
    const button = e.target.closest("[data-freshers-delete]");
    if (!button) return;
    if (!confirm("Tem certeza de que deseja excluir este conteúdo do Espaço dos calouros?")) return;
    button.disabled = true;
    try {
      const { error } = await db.from("portal_conteudos").delete().eq("id", button.dataset.freshersDelete).eq("section", "calouros");
      if (error) throw error;
      await loadAdmin();
      await loadPublic();
    } catch (error) {
      console.error("Erro ao excluir conteúdo dos calouros:", error);
      alert("Não foi possível excluir: " + (error.message || "verifique as permissões."));
      button.disabled = false;
    }
  });

  const bindManagementPublication = (formId, statusId, section) => {
    const form = $(formId); if (!form) return;
    form.addEventListener("submit", async e => {
      e.preventDefault();
      const d = new FormData(form), status = $(statusId), button = form.querySelector('button[type="submit"]');
      const rawUrl = String(d.get("source_url") || "").trim(), source_url = rawUrl ? safeHttpUrl(rawUrl) : null;
      const pdf = d.get("pdf_file");
      if (rawUrl && !source_url) { status.textContent = "O link deve começar com http:// ou https://."; return; }
      if (pdf?.size && (pdf.type !== "application/pdf" || !/\.pdf$/i.test(pdf.name))) { status.textContent = "Envie um arquivo PDF."; return; }
      if (pdf?.size > 20 * 1024 * 1024) { status.textContent = "O PDF deve ter no máximo 20 MB."; return; }
      button.disabled = true; status.textContent = "Publicando…";
      try {
        let pdf_url = null;
        if (pdf?.size) {
          const safeName = pdf.name.replace(/[^a-zA-Z0-9._-]/g, "-");
          const path = "portal-registros/" + section + "/" + Date.now() + "-" + safeName;
          const up = await db.storage.from("cafca-documents").upload(path, pdf, { upsert: false, contentType: "application/pdf" });
          if (up.error) throw new Error("Falha ao enviar PDF: " + up.error.message);
          pdf_url = db.storage.from("cafca-documents").getPublicUrl(path).data.publicUrl;
        }
        const extra_links = {
          record_type: String(d.get("record_type") || "").trim(),
          record_date: String(d.get("record_date") || "").trim(),
          display_order: Number(d.get("display_order") || 0),
          pdf_url
        };
        const { error } = await db.from("portal_conteudos").insert({
          section, title: String(d.get("title") || "").trim() || null,
          summary: String(d.get("summary") || "").trim() || null,
          content: String(d.get("content") || "").trim() || null,
          source_url, extra_links, status: "publicado", published_at: new Date().toISOString()
        });
        if (error) throw error;
        form.reset(); if (form.elements.display_order) form.elements.display_order.value = "0";
        status.textContent = "Publicação realizada com sucesso.";
        await loadAdmin(); await loadPublic();
      } catch (error) { console.error(error); status.textContent = "Não foi possível publicar: " + error.message; }
      finally { button.disabled = false; }
    });
  };
  bindManagementPublication("#minutesForm", "#minutesStatus", "atas_assembleias");
  bindManagementPublication("#managementCommsForm", "#managementCommsStatus", "comunicacao_gestao");
  ["#manageMinutes", "#manageManagementComms"].forEach(selector => {
    const el = $(selector); if (!el) return;
    el.addEventListener("click", async e => {
      const b = e.target.closest("[data-record-delete]"); if (!b) return;
      if (!confirm("Excluir esta publicação?")) return;
      const { error } = await db.from("portal_conteudos").delete().eq("id", b.dataset.recordDelete).eq("section", b.dataset.recordSection);
      if (error) alert("Não foi possível excluir: " + error.message); else { await loadAdmin(); await loadPublic(); }
    });
  });

  $("#fafichContactForm").addEventListener("submit", async e => {
    e.preventDefault();
    const form = e.currentTarget, d = new FormData(form), button = form.querySelector('button[type="submit"]');
    const status = $("#fafichContactStatus"), rawUrl = String(d.get("source_url") || "").trim();
    const source_url = rawUrl ? safeHttpUrl(rawUrl) : null;
    if (rawUrl && !source_url) { status.textContent = "O link deve começar com http:// ou https://."; return; }
    button.disabled = true; status.textContent = "Salvando contato institucional…";
    try {
      const { error } = await db.from("portal_conteudos").insert({
        section: "contatos_fafich", title: String(d.get("title") || "").trim(),
        summary: String(d.get("summary") || "").trim() || null,
        content: String(d.get("content") || "").trim() || null, source_url,
        extra_links: {
          contact_email: String(d.get("contact_email") || "").trim(),
          contact_phone: String(d.get("contact_phone") || "").trim(),
          contact_location: String(d.get("contact_location") || "").trim(),
          contact_hours: String(d.get("contact_hours") || "").trim(),
          display_order: Number(d.get("display_order") || 0)
        }, status: "publicado", published_at: new Date().toISOString()
      });
      if (error) throw error;
      form.reset(); form.elements.display_order.value = "0";
      status.textContent = "Contato adicionado.";
      await loadAdmin(); await loadPublic();
    } catch (error) { console.error(error); status.textContent = "Não foi possível salvar: " + error.message; }
    finally { button.disabled = false; }
  });

  $("#manageFafichContacts").addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b) return;
    const id = b.dataset.fafichDelete || b.dataset.fafichEdit || b.dataset.fafichSaveOrder;
    const row = fafichContacts.find(x => String(x.id) === id); if (!row) return;
    if (b.dataset.fafichDelete) {
      if (!confirm("Excluir este contato institucional?")) return;
      const { error } = await db.from("portal_conteudos").delete().eq("id", row.id).eq("section", "contatos_fafich");
      if (error) alert("Não foi possível excluir: " + error.message); else { await loadAdmin(); await loadPublic(); }
      return;
    }
    if (b.dataset.fafichSaveOrder) {
      const input = $("#manageFafichContacts").querySelector(`[data-fafich-order="${id}"]`);
      const extra_links = { ...(row.extra_links || {}), display_order: Number(input?.value || 0) };
      const { error } = await db.from("portal_conteudos").update({ extra_links }).eq("id", row.id);
      if (error) alert("Não foi possível salvar a ordem: " + error.message); else { await loadAdmin(); await loadPublic(); }
      return;
    }
    const title = prompt("Setor / serviço:", row.title || ""); if (title === null) return;
    const summary = prompt("Atendimento / finalidade:", row.summary || ""); if (summary === null) return;
    const content = prompt("Informações adicionais:", row.content || ""); if (content === null) return;
    const email = prompt("E-mail institucional:", row.extra_links?.contact_email || ""); if (email === null) return;
    const phone = prompt("Telefone:", row.extra_links?.contact_phone || ""); if (phone === null) return;
    const location = prompt("Localização / sala:", row.extra_links?.contact_location || ""); if (location === null) return;
    const hours = prompt("Horário de atendimento:", row.extra_links?.contact_hours || ""); if (hours === null) return;
    const rawUrl = prompt("Página oficial (vazio para remover):", row.source_url || ""); if (rawUrl === null) return;
    const source_url = rawUrl.trim() ? safeHttpUrl(rawUrl.trim()) : null;
    if (rawUrl.trim() && !source_url) { alert("O link deve começar com http:// ou https://."); return; }
    const { error } = await db.from("portal_conteudos").update({
      title: title.trim(), summary: summary.trim() || null, content: content.trim() || null, source_url,
      extra_links: { ...(row.extra_links || {}), contact_email: email.trim(), contact_phone: phone.trim(), contact_location: location.trim(), contact_hours: hours.trim() }
    }).eq("id", row.id);
    if (error) alert("Não foi possível atualizar: " + error.message); else { await loadAdmin(); await loadPublic(); }
  });

  $("#freshersForm").addEventListener("submit", async e => {
    e.preventDefault();
    const form = e.currentTarget;
    const button = form.querySelector('button[type="submit"]');
    const status = $("#freshersStatus");
    const d = new FormData(form);
    const rawLink = String(d.get("source_url") || "").trim();
    const source_url = rawLink ? safeHttpUrl(rawLink) : null;
    if (rawLink && !source_url) {
      status.textContent = "O link deve começar com http:// ou https://.";
      return;
    }
    button.disabled = true;
    status.textContent = "Publicando informações para os calouros...";
    try {
      const { error } = await db.from("portal_conteudos").insert({
        section: "calouros",
        title: String(d.get("title") || "").trim(),
        summary: String(d.get("summary") || "").trim() || null,
        content: String(d.get("content") || "").trim() || null,
        source_url,
        extra_links: { display_order: Number(d.get("display_order") || 0) },
        status: "publicado",
        published_at: new Date().toISOString()
      });
      if (error) throw error;
      form.reset();
      form.elements.title.value = "Boas-vindas à Filosofia";
      form.elements.display_order.value = "0";
      await loadAdmin();
      await loadPublic();
      alert("Espaço dos calouros atualizado e publicado!");
    } catch (error) {
      console.error("Erro ao publicar informações dos calouros:", error);
      status.textContent = "Não foi possível publicar: " + (error.message || "verifique as permissões.");
    } finally {
      button.disabled = false;
    }
  });

  $("#portalAdminForm").addEventListener("submit", async e => {
    e.preventDefault();
    const form = e.currentTarget, button = form.querySelector('button[type="submit"]');
    const status = $("#portalAdminStatus"), d = new FormData(form), image = d.get("image");
    const payload = {
      section: String(d.get("section") || ""),
      title: String(d.get("title") || "").trim(),
      summary: String(d.get("summary") || "").trim(),
      content: String(d.get("content") || "").trim(),
      author_name: String(d.get("author_name") || "").trim() || null,
      semester: String(d.get("semester") || "").trim() || null,
      management: String(d.get("management") || "").trim() || null,
      source_url: String(d.get("source_url") || "").trim() ? safeHttpUrl(d.get("source_url")) : null,
      extra_links: String(d.get("section") || "") === "oportunidades" ? {organization:String(d.get("opportunity_org")||"").trim(),opportunity_type:String(d.get("opportunity_type")||"").trim(),deadline:String(d.get("opportunity_deadline")||"").trim(),mode:String(d.get("opportunity_mode")||"").trim(),pay:String(d.get("opportunity_pay")||"").trim(),hours:String(d.get("opportunity_hours")||"").trim(),location:String(d.get("opportunity_location")||"").trim()} : {},
      status: "publicado", published_at: new Date().toISOString()
    };
    if (!payload.title) { status.textContent = "Informe um título."; return; }
    if (String(d.get("source_url") || "").trim() && !payload.source_url) {
      status.textContent = "O link deve começar com http:// ou https://."; return;
    }
    button.disabled = true; status.textContent = "Salvando publicação...";
    try {
      if (image?.size) payload.image_url = await uploadContentImage(image);
      const { error } = await db.from("portal_conteudos").insert(payload);
      if (error) throw error;
      form.reset(); await loadAdmin(); await loadPublic();
      alert("Conteúdo publicado com sucesso!");
    } catch (error) {
      console.error("Erro ao publicar conteúdo:", error);
      status.textContent = "Não foi possível publicar: " + (error.message || "verifique as permissões.");
    } finally { button.disabled = false; }
  });

  const lists = [$("#portalAdminList"), $("#manageStudentWorks")].filter(Boolean);
  lists.forEach(list => list.addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b) return;
    const id = b.dataset.portalPublish || b.dataset.portalUnpublish ||
      b.dataset.portalReject || b.dataset.portalDelete || b.dataset.portalEdit;
    const row = ordered.find(x => String(x.id) === id); if (!row) return;
    let changes;
    if (b.dataset.portalEdit) {
      const title = prompt("Título:", row.title || ""); if (title === null) return;
      const summary = prompt("Apresentação breve:", row.summary || ""); if (summary === null) return;
      const content = prompt("Texto / conteúdo:", row.content || ""); if (content === null) return;
      const rawLink = prompt("Link externo (vazio para remover):", row.source_url || ""); if (rawLink === null) return;
      const source_url = rawLink.trim() ? safeHttpUrl(rawLink.trim()) : null;
      if (rawLink.trim() && !source_url) { alert("O link deve começar com http:// ou https://."); return; }
      changes = { title:title.trim(), summary:summary.trim(), content:content.trim(), source_url };
    } else if (b.dataset.portalPublish) {
      if (!confirm("Publicar este conteúdo no site?")) return;
      changes = { status:"publicado", published_at:new Date().toISOString() };
    } else if (b.dataset.portalUnpublish) {
      if (!confirm("Retirar este conteúdo do ar?")) return;
      changes = { status:"aprovado", published_at:null };
    } else if (b.dataset.portalReject) {
      if (!confirm("Marcar este envio como recusado?")) return;
      changes = { status:"recusado", published_at:null };
    } else if (b.dataset.portalDelete) {
      if (!confirm("Excluir definitivamente este conteúdo?")) return;
      const { error } = await db.from("portal_conteudos").delete().eq("id", row.id);
      if (error) alert("Não foi possível excluir: " + error.message);
      else { await loadAdmin(); await loadPublic(); }
      return;
    }
    const { error } = await db.from("portal_conteudos").update(changes).eq("id", row.id);
    if (error) alert("Não foi possível atualizar: " + error.message);
    else { await loadAdmin(); await loadPublic(); }
  }));
  lists.forEach(list => list.querySelectorAll("[data-portal-image]").forEach(input => {
    input.addEventListener("change", async () => {
      const file = input.files?.[0]; if (!file) return;
      input.disabled = true;
      try {
        const image_url = await uploadContentImage(file);
        const { error } = await db.from("portal_conteudos").update({ image_url }).eq("id", input.dataset.portalImage);
        if (error) throw error;
        await loadAdmin(); await loadPublic(); alert("Imagem adicionada à publicação.");
      } catch (error) {
        console.error("Erro ao enviar imagem:", error);
        alert("Não foi possível adicionar a imagem: " + error.message);
        input.disabled = false;
      }
    });
  }));
}


function renderPublicManagements(rows) {
  const target = $("#publicManagements");
  if (!target) return;
  const term = normalizeLibrarySearch($("#managementSearch")?.value);
  const filtered = (rows || []).filter(row => !term || [
    row.name, row.term_label, row.start_year, row.end_year, row.members,
    row.political_presentation
  ].some(value => normalizeLibrarySearch(value).includes(term)));
  const status = $("#managementSearchStatus");
  if (status) status.textContent = term
    ? filtered.length + (filtered.length === 1 ? " gestão encontrada." : " gestões encontradas.")
    : (rows || []).length + ((rows || []).length === 1 ? " gestão registrada no histórico." : " gestões registradas no histórico.");
  target.innerHTML = filtered.length
    ? renderWithShowMore(filtered, row => {
        const docs = Array.isArray(row.documents) ? row.documents : [];
        const photo = safeHttpUrl(row.photo_url);
        return `<article class="content-card management-history-card">
          <div class="management-history-years">${esc(row.start_year)}–${esc(row.end_year)}</div>
          ${photo ? `<button type="button" class="news-image-open memory-image-open" data-image-src="${esc(photo)}" data-image-alt="${esc(row.name)}"><img src="${esc(photo)}" alt="${esc(row.name)}" loading="lazy"></button>` : ""}
          <h3>${esc(row.name)}</h3>
          ${row.term_label ? `<p class="fineprint">${esc(row.term_label)}</p>` : ""}
          <details class="card-details"><summary>Conhecer esta gestão</summary><div class="card-details-content">
            ${row.members ? `<h4>Composição</h4><p class="management-preline">${esc(row.members)}</p>` : ""}
            ${row.political_presentation ? `<h4>Informações adicionais do registro histórico</h4><p class="management-preline">${esc(row.political_presentation)}</p>` : ""}
            ${docs.length ? `<h4>Documentos e materiais históricos</h4><ul>${docs.map(doc => `<li><a href="${esc(safeHttpUrl(doc.url))}" target="_blank" rel="noopener noreferrer">${esc(doc.title || "Abrir documento")} ↗</a></li>`).join("")}</ul>` : ""}
          </div></details>
        </article>`;
      }, "gestões")
    : '<p class="muted">Nenhuma gestão encontrada. O acervo será ampliado à medida que os registros históricos forem reunidos.</p>';
}
let publicManagementsRequest = null;
async function loadPublicManagements() {
  const target = $("#publicManagements");
  if (!target) return;
  if (publicManagementsRequest) return publicManagementsRequest;

  publicManagementsRequest = (async () => {
    target.innerHTML = '<p class="muted">Carregando histórico das gestões…</p>';
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);
    try {
      const {data, error} = await db.from("cafca_gestoes").select("*").eq("published", true)
        .order("display_order", {ascending:true}).order("start_year", {ascending:false})
        .abortSignal(controller.signal);
      if (error) throw error;
      window.cafcaManagementRows = data || [];
      renderPublicManagements(window.cafcaManagementRows);
    } catch (error) {
      console.error("Erro ao carregar gestões do CAFCA:", error);
      const timedOut = error?.name === "AbortError" || controller.signal.aborted;
      target.innerHTML = timedOut
        ? '<p class="muted">O histórico está demorando para responder. Verifique sua conexão e tente novamente.</p>'
        : '<p class="muted">Não foi possível carregar o histórico das gestões neste momento. Tente novamente mais tarde.</p>';
    } finally {
      clearTimeout(timeoutId);
      publicManagementsRequest = null;
    }
  })();
  return publicManagementsRequest;
}
$("#managementSearch")?.addEventListener("input", () => renderPublicManagements(window.cafcaManagementRows || []));

// ============================================
// CARREGAMENTO DO SITE
// ============================================

async function withPublicLoadTimeout(promise, label, milliseconds = 12000) {
  let timer;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("Tempo limite ao carregar " + label + ".")), milliseconds);
      })
    ]);
  } finally {
    clearTimeout(timer);
  }
}

async function loadPublic() {
  const specs = [
    ["events", "#events", "event", "display_order"],
    ["news", "#news", "news", "created_at"],
    ["books", "#books", "book", "title"],
    ["documents", "#documents", "doc", "created_at"]
  ];
  const settingsTask = loadSiteSettings().catch(error =>
    console.warn("Personalização não carregada; mantendo textos padrão:", error)
  );
  const dataTasks = specs.map(async ([table, target, kind, order]) => {
    try {
      let query = db.from(table).select("*");
      if (table !== "books") query = query.eq("published", true);
      if (table === "events") query = query.order("display_order", { ascending: true }).order("event_date", { ascending: true, nullsFirst: false });
      else query = query.order(order, { ascending: table === "books" });
      const { data, error } = await query;
      if (error) throw error;
      if (kind === "event" || kind === "news") {
        const label = kind === "event" ? "atividades" : "publicações";
        if (kind === "event") window.eventRows = data || [];
        if (kind === "news") window.newsRows = data || [];
        $(target).innerHTML = renderWithShowMore(data || [], item => cards([item], kind), label);
      } else if (kind === "book") {
        window.bookRows = data || [];
        renderPhysicalBookSearch();
      } else {
        window.documentRows = data || [];
        renderPublicDocuments();
      }
    } catch (error) {
      console.error("Erro ao carregar " + table + ":", error);
      const element = $(target);
      if (element) element.innerHTML = '<p class="muted" role="alert">Não foi possível carregar esta seção. Tente novamente em instantes.</p>';
    }
  });
  const portalTask = loadPortalPublic().catch(error => {
    console.error("Falha ao carregar conteúdos do portal:", error);
    Object.values(portalSections).forEach(selector => {
      const element = $(selector);
      if (element) element.innerHTML = '<p class="muted" role="alert">Não foi possível carregar esta seção. Tente novamente em instantes.</p>';
    });
  });
  await Promise.all([settingsTask, ...dataTasks, portalTask]);
  try { await loadPublicNotifications(); }
  catch (error) { console.warn("Avisos não carregados:", error); }
  runGlobalSearch();
}


function getDocumentType(document) {
  const text = ((document.title || "") + " " + (document.description || "")).toLocaleLowerCase("pt-BR");
  if (/\bata(s)?\b|assembleia|reunião|deliberaç/.test(text)) return "ata";
  if (/comunicado|comunicação|informe|nota pública|nota oficial/.test(text)) return "comunicado";
  if (/prestação de contas|financeir|balanço|receita|despesa|orçamento|comprovante|extrato/.test(text)) return "financeiro";
  if (/edital|chamada pública|seleção/.test(text)) return "edital";
  return "outro";
}

function renderPublicDocuments() {
  const term = ($("#documentSearch")?.value || "").trim().toLocaleLowerCase("pt-BR");
  const type = $("#documentTypeFilter")?.value || "";
  const rows = (window.documentRows || []).filter(document => {
    const text = ((document.title || "") + " " + (document.description || "")).toLocaleLowerCase("pt-BR");
    return (!term || text.includes(term)) && (!type || getDocumentType(document) === type);
  });
  const target = $("#documents");
  if (!target) return;
  const labels = { ata: "Ata", comunicado: "Comunicado", edital: "Edital", financeiro: "Prestação de contas", outro: "Documento" };
  target.innerHTML = rows.length ? renderWithShowMore(rows, x => {
    const title = esc(x.title || "Documento do CAFCA");
    const url = safeHttpUrl(x.file_url);
    const drive = safeHttpUrl(x.drive_url);
    return `<article class="document-row">
      <div class="document-main">
        <span class="document-type">${labels[getDocumentType(x)]}</span>
        <b>${title}</b>
        <p>${esc(x.description || "Documento público do CAFCA.")}</p>
      </div>
      <div class="document-actions">
        ${url ? `<details class="document-preview">
          <summary>Visualizar no portal</summary>
          <div class="document-viewer">
            <iframe src="${esc(url)}#view=FitH" title="Visualização: ${title}" loading="lazy"></iframe>
            <p>Se a pré-visualização não funcionar no seu aparelho, <a href="${esc(url)}" target="_blank" rel="noopener noreferrer">abra o PDF em outra guia</a>.</p>
          </div>
        </details>
        <a href="${esc(url)}" target="_blank" rel="noopener noreferrer" aria-label="Abrir PDF: ${title}">Abrir PDF ↗</a>` : ""}
        ${drive ? `<a href="${esc(drive)}" target="_blank" rel="noopener noreferrer">Abrir pasta no Google Drive ↗</a>` : ""}
      </div>
    </article>`;
  }, "documentos", 4, "document-list") : '<p class="muted">Nenhum documento corresponde à sua busca.</p>';
  const count = $("#documentCount");
  if (count) count.textContent = rows.length + (rows.length === 1 ? " documento encontrado" : " documentos encontrados");
}

$("#documentSearch")?.addEventListener("input", renderPublicDocuments);
$("#documentTypeFilter")?.addEventListener("change", renderPublicDocuments);

function normalizeSearchText(value) {
  return String(value || "").toLocaleLowerCase("pt-BR")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function runGlobalSearch() {
  const input = $("#globalSearch");
  const target = $("#globalSearchResults");
  if (!input || !target) return;

  const term = normalizeSearchText(input.value.trim());
  const status = $("#globalSearchStatus");
  if (!term) {
    target.innerHTML = "";
    if (status) status.textContent = "Digite um termo para pesquisar no portal.";
    return;
  }

  const results = [];
  const addRows = (rows, name, anchor, fields) => {
    (rows || []).forEach(row => {
      const searchable = fields.map(field => row[field] || "").join(" ");
      if (!normalizeSearchText(searchable).includes(term)) return;
      const title = String(row.title || row.name || name).trim();
      const snippet = String(row.summary || row.description || row.content || searchable)
        .replace(/\s+/g, " ").trim().slice(0, 180);
      results.push({ name, anchor, title, snippet });
    });
  };

  addRows(window.eventRows, "Agenda", "#agenda", ["title", "description", "location", "event_date"]);
  addRows(window.newsRows, "Notícias e comunicados", "#noticias", ["title", "content", "category"]);
  addRows(window.bookRows, "Biblioteca", "#biblioteca", ["title", "author", "publisher", "category", "status"]);
  addRows(window.documentRows, "Documentos", "#documentos", ["title", "description", "content", "category", "document_type"]);
  addRows(window.blogPostRows, "Blog do CAFCA", "#blog", ["title", "summary", "content", "author_name", "management"]);
  const sectionInfo = {
    producao: ["Produção estudantil", "#producao"],
    biblioteca_digital: ["Biblioteca Digital", "#biblioteca"],
    ufmg: ["Informações UFMG", "#ufmg"],
    memoria: ["Memória do CAFCA", "#memoria"],
    calouros: ["Espaço dos calouros", "#calouros"],
    oportunidades: ["Oportunidades", "#oportunidades"],
    contatos_fafich: ["Contatos institucionais", "#contatos-fafich"],
    atas_assembleias: ["Atas e assembleias", "#atas-assembleias"],
    comunicacao_gestao: ["Comunicação da gestão", "#comunicacao-gestao"]
  };
  (window.portalContentRows || []).forEach(row => {
    const info = sectionInfo[row.section];
    if (!info) return;
    addRows([row], info[0], info[1], [
      "title", "summary", "content", "source_url", "author_name", "semester", "management"
    ]);
    if (row.section === "oportunidades") {
      const meta = row.extra_links && typeof row.extra_links === "object" ? row.extra_links : {};
      addRows([{...row, ...meta}], info[0], info[1], [
        "title", "summary", "content", "source_url", "author_name", "semester", "management",
        "opportunity_type", "organization", "deadline", "mode", "pay", "hours", "location"
      ]);
    }
  });

  if (status) status.textContent = results.length
    ? results.length + (results.length === 1 ? " resultado encontrado." : " resultados encontrados.") + (results.length > 30 ? " Exibindo os 30 primeiros." : "") + " Os resultados aparecem logo abaixo da busca."
    : "Nenhum resultado encontrado. Experimente outros termos.";
  target.innerHTML = results.length
    ? results.slice(0, 30).map(item => `<article class="content-card">
        <span class="tag">${esc(item.name)}</span>
        <h3>${esc(item.title)}</h3>
        <p>${esc(item.snippet)}</p>
        <a href="${esc(item.anchor)}">Ver seção ↗</a>
      </article>`).join("")
    : '<p class="muted">Nenhum resultado encontrado. Experimente outros termos.</p>';
}
$("#globalSearch")?.addEventListener("input",runGlobalSearch);

// ============================================
// PESQUISA DA BIBLIOTECA
// ============================================

$("#bookSearch")?.addEventListener("input", renderPhysicalBookSearch);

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

  openAccessibleDialog(loanDialog, button);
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
    const { data: result, error } = await db.functions.invoke("submit-cafca-public-form", {
      body: { type: "book_loan", data: payload }
    });
    if (error) throw error;
    if (!result?.success) throw new Error(result?.error || "Não foi possível registrar a solicitação.");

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
      category: String(formData.get("category") || "").trim(),
      website: String(formData.get("website") || "").trim()
    };

    const isOccurrence = table === "occurrences";

    if (isOccurrence) {
      payload.location = String(formData.get("location") || "").trim();
      payload.description = String(formData.get("description") || "").trim();
      payload.consent = formData.get("consent") === "true";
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

    if (button) button.disabled = true;
    status.textContent = "Enviando sua mensagem...";

    try {
      const notificationType = isOccurrence
        ? "new_occurrence"
        : "new_request";
      const { data: result, error: submitError } = await db.functions.invoke("submit-cafca-public-form", {
        body: { type: notificationType, data: payload }
      });
      if (submitError) throw submitError;
      if (!result?.success) throw new Error(result?.error || "Não foi possível registrar a mensagem.");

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
  const remember = $("#rememberAdmin")?.checked !== false;
  localStorage.setItem(ADMIN_REMEMBER_KEY, remember ? "true" : "false");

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

async function restoreAdminSession() {
  const { data: { session }, error } = await db.auth.getSession();
  if (error || !session?.user) return;

  const { data: profile, error: profileError } = await db
    .from("profiles")
    .select("role,full_name")
    .eq("id", session.user.id)
    .single();

  if (profileError || profile?.role !== "admin") {
    await db.auth.signOut();
    return;
  }

  currentUser = session.user;
  $("#admin").classList.remove("hidden");
  $("#adminEmail").textContent = session.user.email || "";
  await loadAdmin();
  await fillSettingsForm();
}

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
        <div class="manage-actions">${actions}${loan.status !== "Emprestado" ? `<button type="button" class="danger" data-loan-action="excluir" data-loan-id="${esc(loan.id)}">Excluir reserva / registro</button>` : `<small class="muted">Empréstimo em andamento: registre a devolução antes de excluir o histórico.</small>`}</div>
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

  if (action === "excluir") {
    if (!confirm("Deseja excluir permanentemente esta reserva ou registro? Esta ação não poderá ser desfeita.")) return;
    button.disabled = true;
    try {
      const { data: currentLoan, error: fetchError } = await db.from("book_loans").select("status").eq("id", id).single();
      if (fetchError) throw fetchError;
      if (currentLoan.status === "Emprestado") throw new Error("Este livro ainda está emprestado. Registre a devolução antes de excluir o registro.");
      const { error } = await db.from("book_loans").delete().eq("id", id);
      if (error) throw error;
      await renderLoans();
      alert("Reserva / registro excluído com sucesso.");
    } catch (error) {
      console.error("Erro ao excluir reserva:", error);
      alert("Não foi possível excluir: " + (error.message || "erro desconhecido."));
      button.disabled = false;
    }
    return;
  }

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

// Filtros e exportação confidencial de ocorrências
let occurrenceRows = []; let filteredOccurrenceRows = [];
const OCCURRENCE_STATUSES = [
  ["received", "Recebido"],
  ["in_analysis", "Em análise"],
  ["referred", "Encaminhado"],
  ["resolved", "Resolvido"],
  ["archived", "Arquivado"]
];

function occurrenceStatusLabel(value) {
  return OCCURRENCE_STATUSES.find(([key]) => key === value)?.[1] || value || "Recebido";
}

function renderOccurrenceRecords(rows) {
  filteredOccurrenceRows = rows || [];
  const target = $("#manageOccurrences");
  $("#occurrenceCount").textContent = filteredOccurrenceRows.length + " ocorrência(s) encontrada(s).";
  target.innerHTML = filteredOccurrenceRows.length ? filteredOccurrenceRows.map(x => {
    const statusValue = x.status || "received";
    const statusOptions = OCCURRENCE_STATUSES.map(([value, label]) =>
      '<option value="' + value + '"' + (statusValue === value ? " selected" : "") + '>' + label + '</option>'
    ).join("");
    return `
      <article class="manage-item occurrence-record">
        <strong>${esc(x.category || "Ocorrência")}</strong>
        <p><b>Recebido em:</b> ${esc(date(x.created_at))}</p>
        <p><b>Situação:</b> ${esc(occurrenceStatusLabel(statusValue))}</p>
        ${x.name ? '<p><b>Nome:</b> ' + esc(x.name) + '</p>' : ""}
        ${x.email ? '<p><b>E-mail:</b> ' + esc(x.email) + '</p>' : ""}
        ${x.phone ? '<p><b>Telefone:</b> ' + esc(x.phone) + '</p>' : ""}
        ${x.location ? '<p><b>Local:</b> ' + esc(x.location) + '</p>' : ""}
        <p class="occurrence-description" style="white-space:pre-wrap">${esc(x.description || "")}</p>
        ${x.attachment_url ? '<p><a href="' + esc(safeHttpUrl(x.attachment_url)) + '" target="_blank" rel="noopener noreferrer">Abrir anexo ↗</a></p>' : ""}
        <details class="occurrence-followup">
          <summary>Registrar acompanhamento interno</summary>
          <label>Situação
            <select data-occurrence-status="${esc(x.id)}">${statusOptions}</select>
          </label>
          <label>Encaminhamento / providências
            <textarea rows="3" maxlength="5000" data-occurrence-admin-notes="${esc(x.id)}" placeholder="Registre apenas as providências necessárias.">${esc(x.admin_notes || "")}</textarea>
          </label>
          <label>Notas internas restritas
            <textarea rows="3" maxlength="5000" data-occurrence-private-notes="${esc(x.id)}" placeholder="Anotações de acesso estritamente administrativo.">${esc(x.private_notes || "")}</textarea>
          </label>
          <button type="button" data-occurrence-save="${esc(x.id)}">Salvar acompanhamento</button>
        </details>
        <div class="manage-actions">
          <button type="button" class="danger" data-delete="${esc(x.id)}" data-table="occurrences">Excluir ocorrência</button>
        </div>
      </article>
    `;
  }).join("") : '<p class="muted">Nenhuma ocorrência corresponde aos filtros.</p>';

  target.querySelectorAll("[data-occurrence-save]").forEach(button => {
    button.addEventListener("click", async () => {
      const id = button.dataset.occurrenceSave;
      const status = target.querySelector('[data-occurrence-status="' + id + '"]').value;
      const adminNotes = target.querySelector('[data-occurrence-admin-notes="' + id + '"]').value.trim();
      const privateNotes = target.querySelector('[data-occurrence-private-notes="' + id + '"]').value.trim();
      button.disabled = true;
      button.textContent = "Salvando...";
      const { error } = await db.from("occurrences").update({
        status,
        admin_notes: adminNotes || null,
        private_notes: privateNotes || null
      }).eq("id", id);
      if (error) {
        console.error("Erro ao salvar acompanhamento da ocorrência:", error);
        alert("Não foi possível salvar o acompanhamento. Verifique sua sessão administrativa e tente novamente.");
        button.disabled = false;
        button.textContent = "Salvar acompanhamento";
        return;
      }
      occurrenceRows = occurrenceRows.map(row => row.id === id
        ? { ...row, status, admin_notes: adminNotes || null, private_notes: privateNotes || null }
        : row
      );
      applyOccurrenceFilters();
    });
  });
  target.querySelectorAll("[data-delete]").forEach(button => {
    button.onclick = () => removeRow("occurrences", button.dataset.delete);
  });
}
function applyOccurrenceFilters() {
  const cat=$("#occurrenceFilterCategory").value, st=$("#occurrenceFilterStatus").value, from=$("#occurrenceFilterFrom").value, to=$("#occurrenceFilterTo").value;
  renderOccurrenceRecords(occurrenceRows.filter(x => { const d=x.created_at ? new Date(x.created_at).toISOString().slice(0,10) : ""; return (!cat || x.category===cat) && (!st || (x.status || "Sem situação")===st) && (!from || (d && d>=from)) && (!to || (d && d<=to)); }));
}
function csvField(v) { let s=String(v ?? "").replace(/\r?\n/g," "); if (/^[=+@-]/.test(s)) s="'"+s; return '"' + s.replace(/"/g, '""') + '"'; }
function exportOccurrencesCsv() {
  const keys=["created_at","category","status","name","email","phone","location","description","admin_notes","private_notes","attachment_url"];
  const heads=["Data","Categoria","Situação","Nome","E-mail","Telefone","Local","Descrição","Notas administrativas","Notas privadas","Anexo"];
  const csv="\uFEFF"+[heads,...filteredOccurrenceRows.map(x=>keys.map(k=>x[k] ?? ""))].map(r=>r.map(csvField).join(";")).join("\r\n");
  const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"})); const link=document.createElement("a"); link.href=url; link.download="ocorrencias-cafca-"+new Date().toISOString().slice(0,10)+".csv"; link.click(); URL.revokeObjectURL(url);
}
function exportOccurrencesPdf() {
  const w=window.open("","_blank"); if(!w){alert("Permita a abertura de janelas para gerar o PDF.");return;}
  const rows=filteredOccurrenceRows.map(x=>'<article><h3>'+esc(x.category||"Ocorrência")+'</h3><p><b>Data:</b> '+esc(date(x.created_at))+' | <b>Situação:</b> '+esc(x.status||"Não informada")+'</p>'+(x.name?'<p><b>Nome:</b> '+esc(x.name)+'</p>':"")+(x.email?'<p><b>E-mail:</b> '+esc(x.email)+'</p>':"")+(x.phone?'<p><b>Telefone:</b> '+esc(x.phone)+'</p>':"")+(x.location?'<p><b>Local:</b> '+esc(x.location)+'</p>':"")+'<p style="white-space:pre-wrap">'+esc(x.description||"")+'</p>'+(x.admin_notes?'<p><b>Notas administrativas:</b> '+esc(x.admin_notes)+'</p>':"")+(x.private_notes?'<p><b>Notas privadas:</b> '+esc(x.private_notes)+'</p>':"")+'</article>').join("");
  w.document.write('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Relatório confidencial de ocorrências</title><style>body{font:12px Arial;padding:24px}article{border-bottom:1px solid #aaa;padding:12px 0;break-inside:avoid}p{line-height:1.5}</style><h1>Relatório confidencial de ocorrências — CAFCA</h1><p>Gerado em '+new Date().toLocaleString("pt-BR")+' · '+filteredOccurrenceRows.length+' registro(s)</p>'+(rows||"<p>Nenhuma ocorrência.</p>")+'<script>window.onload=function(){window.print()}<\/script></html>'); w.document.close();
}
["occurrenceFilterCategory","occurrenceFilterStatus","occurrenceFilterFrom","occurrenceFilterTo"].forEach(id => $("#"+id).addEventListener("change",applyOccurrenceFilters));
$("#occurrenceFilterClear").addEventListener("click",()=>{["occurrenceFilterCategory","occurrenceFilterStatus","occurrenceFilterFrom","occurrenceFilterTo"].forEach(id=>$("#"+id).value="");applyOccurrenceFilters();});
$("#occurrenceExportCsv").addEventListener("click",exportOccurrencesCsv); $("#occurrenceExportPdf").addEventListener("click",exportOccurrencesPdf);


 // ============================================
 // CENTRAL DE NOTIFICAÇÕES DO CAFCA
 // ============================================

function renderPublicNotifications(rows) {
  const target = $("#publicNotifications");
  if (!target) return;
  const active = (rows || []).filter(row => !row.expires_at || new Date(row.expires_at) > new Date());
  target.innerHTML = active.length ? active.map(row => {
    const link = safeHttpUrl(row.target_url);
    const categoryClass = row.category === "Urgente" ? "notification-urgent" : "";
    return `<article class="notification-card ${categoryClass}">
      <div class="notification-meta"><span class="tag">${esc(row.category)}</span><time>${esc(date(row.published_at || row.created_at))}</time></div>
      <h3>${esc(row.title)}</h3>
      <p>${esc(row.message).replace(/\n/g, "<br>")}</p>
      ${link ? `<a href="${esc(link)}" target="_blank" rel="noopener noreferrer">Acessar informações ↗</a>` : ""}
    </article>`;
  }).join("") : '<p class="muted">Nenhum aviso publicado no momento.</p>';
}

async function loadPublicNotifications() {
  const { data, error } = await db.from("cafca_notifications").select("*")
    .eq("published", true)
    .order("published_at", { ascending: false })
    .limit(30);
  if (error) {
    console.error("Erro ao carregar avisos:", error);
    $("#publicNotifications").innerHTML = '<p class="muted">Não foi possível carregar os avisos neste momento.</p>';
    return;
  }
  renderPublicNotifications(data || []);
}

async function loadAdminNotifications() {
  const target = $("#manageNotifications");
  if (!target) return;
  const { data, error } = await db.from("cafca_notifications").select("*")
    .order("created_at", { ascending: false });
  if (error) {
    target.innerHTML = '<p class="muted">Não foi possível carregar os avisos.</p>';
    console.error("Erro ao carregar avisos administrativos:", error);
    return;
  }
  target.innerHTML = data?.length ? data.map(row => {
    const link = safeHttpUrl(row.target_url);
    return `<article class="manage-item notification-admin-item">
      <div class="notification-meta"><span class="tag">${esc(row.category)}</span><span class="notification-state ${row.published ? "is-published" : "is-draft"}">${row.published ? "Publicado" : "Rascunho"}</span></div>
      <strong>${esc(row.title)}</strong>
      <p style="white-space:pre-wrap">${esc(row.message)}</p>
      ${link ? `<p><a href="${esc(link)}" target="_blank" rel="noopener noreferrer">Abrir link ↗</a></p>` : ""}
      <small>Criado em ${esc(date(row.created_at))}${row.expires_at ? " · Validade: " + esc(date(row.expires_at)) : ""}</small>
      ${row.push_last_attempt_at ? `<p class="fineprint">Último envio push: ${esc(date(row.push_last_attempt_at))} · ${Number(row.push_sent_count || 0)} enviados · ${Number(row.push_failed_count || 0)} falhas · ${Number(row.push_total_count || 0)} dispositivos considerados.</p>` : ""}
      <div class="manage-actions">
        <button type="button" data-notification-toggle="${esc(row.id)}" data-published="${row.published ? "true" : "false"}">${row.published ? "Retirar do portal" : "Publicar"}</button>${row.published ? `<button type="button" data-notification-send="${esc(row.id)}">Enviar notificação push</button>` : ""}
        <button type="button" class="danger" data-notification-delete="${esc(row.id)}">Excluir</button>
      </div>
    </article>`;
  }).join("") : '<p class="muted">Nenhum aviso cadastrado.</p>';

  target.querySelectorAll("[data-notification-toggle]").forEach(button => {
    button.addEventListener("click", async () => {
      const publish = button.dataset.published !== "true";
      button.disabled = true;
      const { error } = await db.from("cafca_notifications").update({
        published: publish,
        published_at: publish ? new Date().toISOString() : null
      }).eq("id", button.dataset.notificationToggle);
      if (error) {
        alert("Não foi possível atualizar o aviso: " + error.message);
        button.disabled = false;
        return;
      }
      await loadAdminNotifications();
  await loadShirtCampaignAdmin();
      await loadPublicNotifications();
    });
  });
  target.querySelectorAll("[data-notification-send]").forEach(button => {
    button.addEventListener("click", async () => {
      if (!confirm("Enviar este aviso aos dispositivos que autorizaram notificações?")) return;
      button.disabled = true;
      button.textContent = "Enviando…";
      const { data, error } = await db.functions.invoke("send-cafca-push", {
        body: { notification_id: button.dataset.notificationSend }
      });
      if (error || data?.error) {
        alert("Não foi possível enviar: " + (data?.error || error.message));
        button.disabled = false;
        button.textContent = "Enviar notificação push";
        return;
      }
      alert(`Envio concluído. Enviadas: ${data.sent}. Falhas: ${data.failed}. Dispositivos considerados: ${data.total}.${data.tracking_saved === false ? " O envio ocorreu, mas não foi possível salvar o histórico." : ""}`);
      await loadAdminNotifications();
    });
  });

  target.querySelectorAll("[data-notification-delete]").forEach(button => {
    button.addEventListener("click", async () => {
      if (!confirm("Deseja excluir definitivamente este aviso?")) return;
      button.disabled = true;
      const { error } = await db.from("cafca_notifications").delete().eq("id", button.dataset.notificationDelete);
      if (error) {
        alert("Não foi possível excluir o aviso: " + error.message);
        button.disabled = false;
        return;
      }
      await loadAdminNotifications();
      await loadPublicNotifications();
    });
  });
}

$("#notificationForm")?.addEventListener("submit", async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector('button[type="submit"]');
  const status = $("#notificationStatus");
  const data = new FormData(form);
  const title = String(data.get("title") || "").trim();
  const message = String(data.get("message") || "").trim();
  const rawLink = String(data.get("target_url") || "").trim();
  const target_url = rawLink ? safeHttpUrl(rawLink) : null;
  if (rawLink && !target_url) {
    status.textContent = "O link precisa começar com http:// ou https://.";
    return;
  }
  const rawExpiry = String(data.get("expires_at") || "").trim();
  const parsedExpiry = rawExpiry ? new Date(rawExpiry) : null;
  if (parsedExpiry && Number.isNaN(parsedExpiry.getTime())) {
    status.textContent = "Informe uma data de validade válida.";
    return;
  }
  const expires_at = parsedExpiry ? parsedExpiry.toISOString() : null;
  const published = data.get("published") === "true";
  if (title.length < 3 || message.length < 3) {
    status.textContent = "Informe um título e uma mensagem com pelo menos 3 caracteres.";
    return;
  }
  button.disabled = true;
  status.textContent = "Salvando aviso…";
  const { error } = await db.from("cafca_notifications").insert({
    title, message, category: data.get("category") || "Comunicado",
    target_url, expires_at, published,
    published_at: published ? new Date().toISOString() : null,
    created_by: currentUser?.id || null
  });
  if (error) {
    console.error("Erro ao salvar aviso:", error);
    status.textContent = "Não foi possível salvar o aviso: " + error.message;
    button.disabled = false;
    return;
  }
  form.reset();
  status.textContent = published ? "Aviso publicado no portal." : "Aviso salvo como rascunho.";
  await loadAdminNotifications();
  await loadPublicNotifications();
  button.disabled = false;
});


 // ============================================
 // INSCRIÇÃO DE NOTIFICAÇÕES PUSH
 // ============================================

function base64UrlToUint8Array(value) {
  const padding = "=".repeat((4 - value.length % 4) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  return Uint8Array.from([...raw].map(char => char.charCodeAt(0)));
}

function setPushStatus(message, isError = false) {
  const status = $("#pushOptInStatus");
  if (!status) return;
  status.textContent = message;
  status.classList.toggle("error", isError);
}

async function savePushSubscription(subscription, action) {
  const response = await fetch(`${SUPABASE_URL}/functions/v1/register-cafca-push`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: SUPABASE_ANON_KEY
    },
    body: JSON.stringify(action === "subscribe"
      ? { action, subscription: subscription.toJSON() }
      : { action, endpoint: subscription.endpoint })
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "Não foi possível atualizar sua inscrição.");
  return result;
}

function pushSubscriptionUsesCurrentKey(subscription) {
  const actual = subscription?.options?.applicationServerKey;
  if (!actual || !VAPID_PUBLIC_KEY) return true;
  const expected = base64UrlToUint8Array(VAPID_PUBLIC_KEY);
  const received = new Uint8Array(actual);
  return expected.length === received.length && expected.every((byte, index) => byte === received[index]);
}

async function updatePushButton() {
  const button = $("#enablePushButton");
  if (!button) return;
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
    button.disabled = true;
    button.textContent = "Não disponível neste navegador";
    setPushStatus("Este navegador não oferece suporte a notificações push. Experimente instalar o portal no Android ou usar um navegador compatível.", true);
    return;
  }
  const registration = await navigator.serviceWorker.ready;
  let subscription = await registration.pushManager.getSubscription();
  if (subscription && !pushSubscriptionUsesCurrentKey(subscription)) {
    button.disabled = true;
    setPushStatus("Atualizando a inscrição de notificações deste dispositivo…");
    await savePushSubscription(subscription, "unsubscribe");
    await subscription.unsubscribe();
    subscription = null;
    try {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: base64UrlToUint8Array(VAPID_PUBLIC_KEY)
      });
      await savePushSubscription(subscription, "subscribe");
      setPushStatus("Inscrição atualizada. Este dispositivo já pode receber os avisos do CAFCA.");
    } catch (error) {
      setPushStatus("A inscrição antiga foi removida, mas não foi possível criar a nova: " + (error.message || "erro desconhecido"), true);
      throw error;
    } finally {
      button.disabled = false;
    }
  }
  if (subscription) {
    button.textContent = "Desativar notificações";
    if (!$("#pushOptInStatus")?.classList.contains("error")) {
      setPushStatus("Este dispositivo está inscrito para receber avisos.");
    }
  } else {
    button.textContent = "Ativar notificações";
  }
}

$("#enablePushButton")?.addEventListener("click", async () => {
  const button = $("#enablePushButton");
  button.disabled = true;
  try {
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
      throw new Error("Seu navegador não oferece suporte a notificações push.");
    }
    if (!VAPID_PUBLIC_KEY) {
      throw new Error("A configuração das notificações ainda está sendo concluída. Tente novamente mais tarde.");
    }
    const registration = await navigator.serviceWorker.ready;
    let subscription = await registration.pushManager.getSubscription();

    if (subscription) {
      await savePushSubscription(subscription, "unsubscribe");
      await subscription.unsubscribe();
      $("#enablePushButton").textContent = "Ativar notificações";
      setPushStatus("Notificações desativadas neste dispositivo.");
      return;
    }

    const permission = await Notification.requestPermission();
    if (permission !== "granted") throw new Error("A permissão não foi concedida. Você pode autorizá-la nas configurações do navegador.");
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: base64UrlToUint8Array(VAPID_PUBLIC_KEY)
    });
    await savePushSubscription(subscription, "subscribe");
    $("#enablePushButton").textContent = "Desativar notificações";
    setPushStatus("Pronto! Este dispositivo está inscrito para receber avisos do CAFCA.");
  } catch (error) {
    console.error("Erro ao configurar notificações:", error);
    setPushStatus(error.message || "Não foi possível configurar as notificações.", true);
  } finally {
    button.disabled = false;
  }
});

updatePushButton().catch(error => console.warn("Não foi possível verificar a inscrição push:", error));

// ============================================
// CARREGAR PAINEL ADMINISTRATIVO
// ============================================


async function loadManagementHistoryAdmin() {
  const target = $("#manageHistoricalManagements");
  if (!target) return;
  const { data, error } = await db.from("cafca_gestoes").select("*")
    .order("display_order", {ascending:true}).order("start_year", {ascending:false});
  if (error) {
    target.innerHTML = '<p class="muted">Não foi possível carregar as gestões cadastradas.</p>';
    console.error("Erro ao carregar gestões na administração:", error);
    return;
  }
  window.cafcaManagementAdminRows = data || [];
  target.innerHTML = data?.length ? data.map(row => `
    <article class="manage-item">
      <strong>${esc(row.name)} · ${esc(row.start_year)}–${esc(row.end_year)}</strong>
      <p>${row.published ? "Publicado no portal" : "Rascunho"}</p>
      <label>Ordem de exibição<input type="number" step="1" value="${Number(row.display_order || 0)}" data-management-order="${esc(row.id)}"></label>
      <div class="manage-actions">
        <button type="button" data-management-order-save="${esc(row.id)}">Salvar ordem</button>
        <button type="button" data-management-edit="${esc(row.id)}">Editar</button>
        <button type="button" data-management-toggle="${esc(row.id)}" data-published="${row.published ? "true" : "false"}">${row.published ? "Retirar do portal" : "Publicar"}</button>
        <button type="button" class="danger" data-management-delete="${esc(row.id)}">Excluir</button>
      </div>
    </article>`).join("") : '<p class="muted">Nenhuma gestão cadastrada. Comece adicionando os registros históricos.</p>';
}
function resetManagementHistoryForm() {
  const form = $("#managementHistoryForm");
  if (!form) return;
  form.reset();
  form.elements.id.value = "";
  form.elements.display_order.value = "0";
  $("#managementFormHeading").textContent = "Cadastrar gestão";
  $("#managementHistoryStatus").textContent = "";
}
$("#managementFormCancel")?.addEventListener("click", resetManagementHistoryForm);
$("#managementHistoryForm")?.addEventListener("submit", async event => {
  event.preventDefault();
  const form = event.currentTarget, button = form.querySelector('button[type="submit"]');
  const status = $("#managementHistoryStatus"), data = new FormData(form);
  const start = Number(data.get("start_year")), end = Number(data.get("end_year"));
  const order = Number(data.get("display_order") || 0);
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 1900 || end < start || end > 2200) {
    status.textContent = "Confira os anos: o encerramento deve ser igual ou posterior ao início.";
    return;
  }
  if (!Number.isInteger(order)) { status.textContent = "A ordem deve ser um número inteiro."; return; }
  const rawDocs = String(data.get("documents") || "").split("\n").map(line => {
    const [title, url] = line.split("|").map(part => part.trim());
    return title && safeHttpUrl(url) ? {title, url:safeHttpUrl(url)} : null;
  }).filter(Boolean);
  const invalidDoc = String(data.get("documents") || "").split("\n").map(line => line.trim()).filter(Boolean).some(line => {
    const parts = line.split("|"); return parts.length < 2 || !parts[0].trim() || !safeHttpUrl(parts.slice(1).join("|").trim());
  });
  if (invalidDoc) { status.textContent = "Confira os documentos: use uma linha por link no formato Nome | https://..."; return; }
  const payload = {
    name:String(data.get("name") || "").trim(), start_year:start, end_year:end,
    term_label:String(data.get("term_label") || "").trim() || null,
    members:String(data.get("members") || "").trim() || null,
    political_presentation:String(data.get("political_presentation") || "").trim() || null,
    documents:rawDocs, display_order:order, published:data.get("published") === "on"
  };
  const photo = data.get("photo");
  button.disabled = true; status.textContent = "Salvando gestão…";
  try {
    if (photo?.size) payload.photo_url = await uploadContentImage(photo);
    const id = String(data.get("id") || "").trim();
    const result = id
      ? await db.from("cafca_gestoes").update({...payload, updated_at:new Date().toISOString()}).eq("id", id)
      : await db.from("cafca_gestoes").insert(payload);
    if (result.error) throw result.error;
    resetManagementHistoryForm();
    await loadManagementHistoryAdmin();
    await loadPublicManagements();
    status.textContent = "Gestão salva com sucesso.";
  } catch (error) {
    console.error("Erro ao salvar gestão:", error);
    status.textContent = "Não foi possível salvar: " + (error.message || "verifique as permissões.");
  } finally { button.disabled = false; }
});
$("#manageHistoricalManagements")?.addEventListener("click", async event => {
  const button = event.target.closest("button"); if (!button) return;
  const row = (window.cafcaManagementAdminRows || []).find(item => item.id === (button.dataset.managementEdit || button.dataset.managementDelete || button.dataset.managementToggle || button.dataset.managementOrderSave));
  if (!row) return;
  if (button.dataset.managementEdit) {
    const form = $("#managementHistoryForm");
    for (const key of ["id","name","start_year","end_year","term_label","members","political_presentation","display_order"]) {
      form.elements[key].value = row[key] ?? "";
    }
    form.elements.documents.value = (Array.isArray(row.documents) ? row.documents : []).map(doc => `${doc.title} | ${doc.url}`).join("\n");
    form.elements.published.checked = Boolean(row.published);
    $("#managementFormHeading").textContent = "Editar gestão";
    $("#managementHistoryStatus").textContent = "Editando: " + row.name + ". A fotografia existente será mantida se nenhuma nova for enviada.";
    form.scrollIntoView({behavior:"smooth",block:"start"});
    return;
  }
  if (button.dataset.managementOrderSave) {
    const input = document.querySelector(`[data-management-order="${row.id}"]`);
    const value = Number(input?.value);
    if (!Number.isInteger(value)) { alert("Informe uma ordem inteira."); return; }
    const {error} = await db.from("cafca_gestoes").update({display_order:value,updated_at:new Date().toISOString()}).eq("id",row.id);
    if (error) alert("Não foi possível salvar a ordem: " + error.message);
  } else if (button.dataset.managementToggle) {
    const publish = button.dataset.published !== "true";
    const {error} = await db.from("cafca_gestoes").update({published:publish,updated_at:new Date().toISOString()}).eq("id",row.id);
    if (error) alert("Não foi possível alterar a publicação: " + error.message);
  } else if (button.dataset.managementDelete) {
    if (!confirm("Excluir definitivamente o registro desta gestão?")) return;
    const {error} = await db.from("cafca_gestoes").delete().eq("id",row.id);
    if (error) alert("Não foi possível excluir: " + error.message);
  }
  await loadManagementHistoryAdmin();
  await loadPublicManagements();
});

function renderPortalAdminLoadError(error) {
  console.error("Erro ao carregar conteúdos administrativos do portal:", error);
  const message = '<p class="muted" role="alert">Não foi possível carregar os conteúdos administrativos. Verifique sua conexão e atualize o painel. Nenhum registro foi alterado.</p>';
  ["#manageStudentWorks", "#managePortalContents", "#manageDigitalLibrary"].forEach(selector => {
    const el = $(selector);
    if (el) el.innerHTML = message;
  });
}

async function fetchPortalAdminContents() {
  const { data, error } = await db.from("portal_conteudos")
    .select("*")
    .order("created_at", { ascending: false });
  return { data: data || [], error };
}

async function loadAdmin() {
  const [ev, bo, nw, dc, req, occ, portalResult] = await Promise.all([
    fetchTable("events", "display_order", true),
    fetchTable("news"),
    fetchTable("books", "title"),
    fetchTable("documents"),
    fetchTable("student_requests"),
    fetchTable("occurrences"),
    fetchPortalAdminContents()
  ]);
  const portal = portalResult.data;

  manage("#manageEvents", ev, "events", "title", "description");
  manage("#manageNews", nw, "news", "title", "content");
  manage("#manageBooks", bo, "books", "title", "author");
  manage("#manageDocs", dc, "documents", "title", "description");
  manage("#manageRequests", req, "student_requests", "category", "message");
  occurrenceRows = occ || [];
  const catSel=$("#occurrenceFilterCategory"), stSel=$("#occurrenceFilterStatus");
  const oldCat=catSel.value, oldSt=stSel.value;
  catSel.innerHTML='<option value="">Todas as categorias</option>'+[...new Set(occurrenceRows.map(x=>x.category).filter(Boolean))].sort().map(v=>'<option value="'+esc(v)+'">'+esc(v)+'</option>').join(""); catSel.value=oldCat;
  stSel.innerHTML='<option value="">Todas as situações</option>'+[...new Set(occurrenceRows.map(x=>x.status||"Sem situação"))].sort().map(v=>'<option value="'+esc(v)+'">'+esc(v)+'</option>').join(""); stSel.value=oldSt;
  applyOccurrenceFilters();
  const stats=$("#adminDashboardStats"); if(stats) stats.innerHTML=[["Agenda",ev?.length||0],["Notícias",nw?.length||0],["Livros",bo?.length||0],["Documentos",dc?.length||0],["Mensagens",req?.length||0],["Ocorrências",occ?.length||0],["Conteúdos do portal",portalResult.error ? "—" : portal.length]].map(([label,value])=>`<article class="admin-stat"><span>${label}</span><strong>${value}</strong></article>`).join("");
  if (portalResult.error) renderPortalAdminLoadError(portalResult.error);
  else renderPortalAdmin(portal);
  await loadManagementHistoryAdmin();
  await renderLoans();
  await loadAdminNotifications();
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

    if (table === "news") {
      const publicationType = String(f.publication_type || "").trim();
      const publicationTopic = String(f.publication_topic || "").trim();
      delete f.publication_type;
      delete f.publication_topic;
      if (!publicationType || !publicationTopic) {
        alert("Selecione o tipo e o tópico da publicação.");
        return;
      }
      f.category = publicationType + "::" + publicationTopic;
    }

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
insertForm("#newsForm", "news");


function setupBlogSubmissionForm() {
  const form = $("#blogSubmissionForm");
  if (!form || form.dataset.ready) return;
  form.dataset.ready = "true";
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const data = new FormData(form);
    const status = $("#blogSubmissionStatus");
    const button = form.querySelector('button[type="submit"]');
    const imageRaw = ""; // Submissões de texto não exigem imagem.
    const sourceRaw = String(data.get("source_url") || "").trim();
    const payload = {
      website: String(data.get("website") || "").trim(),
      title: String(data.get("title") || "").trim(),
      summary: String(data.get("summary") || "").trim(),
      content: String(data.get("content") || "").trim(),
      author_name: String(data.get("author_name") || "").trim(),
      author_email: String(data.get("author_email") || "").trim(),
      category: String(data.get("category") || "").trim(),
      source_url: sourceRaw ? safeHttpUrl(sourceRaw) : "",
      consent: data.get("consent") === "on"
    };
    if (!payload.title || !payload.summary || payload.content.length < 10 ||
        !payload.author_name || !payload.author_email || !payload.category || !payload.consent) {
      status.textContent = "Confira os campos obrigatórios e confirme a autorização de envio.";
      return;
    }
    if (sourceRaw && !payload.source_url) {
      status.textContent = "Confira o link complementar. Use um endereço iniciado em http:// ou https://.";
      return;
    }
    button.disabled = true;
    status.textContent = "Enviando seu texto para avaliação editorial...";
    try {
      const {data:result,error} = await db.functions.invoke("submit-cafca-public-form", {
        body:{type:"blog_submission",data:payload}
      });
      if (error) throw error;
      if (!result?.success) throw new Error(result?.error || "Não foi possível registrar a submissão.");
      form.reset();
      status.textContent = "Texto recebido! A equipe do CAFCA fará a avaliação editorial. Seu texto não será publicado sem aprovação.";
    } catch(error) {
      console.error("Erro ao enviar texto ao Blog:",error);
      status.textContent = error?.context?.json?.error || "Não foi possível enviar o texto. Tente novamente mais tarde.";
    } finally { button.disabled = false; }
  });
}
setupBlogSubmissionForm();

function setupBlogAdminForm() {
  const form = $("#blogPostForm");
  if (!form || form.dataset.ready) return;
  form.dataset.ready = "true";
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const data = new FormData(form);
    const title = String(data.get("title") || "").trim();
    const summary = String(data.get("summary") || "").trim();
    const content = String(data.get("content") || "").trim();
    const author_name = String(data.get("author_name") || "").trim();
    const management = String(data.get("management") || "").trim();
    const imageRaw = String(data.get("image_url") || "").trim();
    const sourceRaw = String(data.get("source_url") || "").trim();
    const image_url = imageRaw ? safeHttpUrl(imageRaw) : null;
    const source_url = sourceRaw ? safeHttpUrl(sourceRaw) : null;
    const status = $("#blogPostStatus");
    if (!title || !summary || !content || !author_name || !management) {
      status.textContent = "Preencha título, resumo, autoria, categoria e texto completo."; return;
    }
    if ((imageRaw && !image_url) || (sourceRaw && !source_url)) {
      status.textContent = "Confira os links: use endereços iniciados em http:// ou https://."; return;
    }
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true; status.textContent = "Salvando publicação...";
    try {
      const publish = data.get("publish_now") === "on";
      const { error } = await db.from("portal_conteudos").insert({
        section:"noticias", title, summary, content, author_name, management, image_url, source_url,
        status: publish ? "publicado" : "pendente", published_at: publish ? new Date().toISOString() : null
      });
      if (error) throw error;
      form.reset();
      status.textContent = publish ? "Artigo publicado no Blog do CAFCA." : "Rascunho salvo no painel administrativo.";
      await loadPublic(); await loadAdmin();
    } catch (error) {
      console.error("Erro ao salvar artigo do Blog:", error);
      status.textContent = "Não foi possível salvar: " + (error.message || "tente novamente.");
    } finally { button.disabled = false; }
  });
  $("#manageBlogSubmissions")?.addEventListener("submit", async event => {
    const form = event.target.closest("[data-blog-review]");
    if (!form) return;
    event.preventDefault();
    const data = new FormData(form);
    const title = String(data.get("title") || "").trim();
    const summary = String(data.get("summary") || "").trim();
    const content = String(data.get("content") || "").trim();
    const author_name = String(data.get("author_name") || "").trim();
    const management = String(data.get("management") || "").trim();
    const sourceRaw = String(data.get("source_url") || "").trim();
    const source_url = sourceRaw ? safeHttpUrl(sourceRaw) : null;
    if (!title || !summary || content.length < 10 || !author_name || !management || (sourceRaw && !source_url)) {
      alert("Confira os campos do texto antes de publicar.");
      return;
    }
    if (!confirm("Publicar este texto no Blog do CAFCA? O e-mail do autor será removido dos dados públicos.")) return;
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      const {error} = await db.from("portal_conteudos").update({
        section:"noticias", title, summary, content, author_name, management, source_url,
        extra_links:{}, status:"publicado", published_at:new Date().toISOString()
      }).eq("id",form.dataset.blogReview).eq("section","blog_submissions").eq("status","pendente");
      if (error) throw error;
      await loadPublic(); await loadAdmin();
    } catch(error) {
      alert("Não foi possível publicar o texto: " + (error.message || "tente novamente."));
      button.disabled = false;
    }
  });
  $("#manageBlogSubmissions")?.addEventListener("click", async event => {
    const reject = event.target.closest("[data-blog-submission-reject]");
    const remove = event.target.closest("[data-blog-submission-delete]");
    const id = reject?.dataset.blogSubmissionReject || remove?.dataset.blogSubmissionDelete;
    if (!id) return;
    if (remove && !confirm("Excluir definitivamente esta submissão?")) return;
    if (reject && !confirm("Marcar este texto como recusado?")) return;
    try {
      const query = remove
        ? db.from("portal_conteudos").delete().eq("id",id).eq("section","blog_submissions")
        : db.from("portal_conteudos").update({status:"recusado"}).eq("id",id).eq("section","blog_submissions").eq("status","pendente");
      const {error}=await query;
      if (error) throw error;
      await loadAdmin();
    } catch(error) { alert("Não foi possível atualizar a submissão: " + (error.message || "tente novamente.")); }
  });
  $("#manageBlogPosts")?.addEventListener("click", async event => {
    const toggle = event.target.closest("[data-blog-toggle]");
    const remove = event.target.closest("[data-blog-delete]");
    const id = toggle?.dataset.blogToggle || remove?.dataset.blogDelete;
    if (!id) return;
    if (remove && !confirm("Excluir definitivamente esta publicação do Blog?")) return;
    try {
      const query = remove
        ? db.from("portal_conteudos").delete().eq("id", id).eq("section", "noticias")
        : db.from("portal_conteudos").update({
            status: toggle.dataset.status === "publicado" ? "pendente" : "publicado",
            published_at: toggle.dataset.status === "publicado" ? null : new Date().toISOString()
          }).eq("id", id).eq("section", "noticias");
      const { error } = await query;
      if (error) throw error;
      await loadPublic(); await loadAdmin();
    } catch (error) {
      alert("Não foi possível atualizar a publicação: " + (error.message || "tente novamente."));
    }
  });
}

setupBlogAdminForm();
insertForm("#bookForm", "books");

// ============================================
// PUBLICAR DOCUMENTOS
// ============================================

$("#documentForm").onsubmit = async e => {
  e.preventDefault();

  const form = e.currentTarget;
  const button = form.querySelector('button[type="submit"]');
  const f = new FormData(form);
  const file = f.get("file");
  const allowedDocumentTypes = new Set(["application/pdf","application/msword","application/vnd.openxmlformats-officedocument.wordprocessingml.document","application/vnd.ms-excel","application/vnd.openxmlformats-officedocument.spreadsheetml.sheet","application/vnd.ms-powerpoint","application/vnd.openxmlformats-officedocument.presentationml.presentation","text/plain","text/csv"]);
  const rawDriveUrl = String(f.get("drive_url") || "").trim();
  const drive_url = rawDriveUrl ? safeHttpUrl(rawDriveUrl) : null;

  if (rawDriveUrl && !drive_url) {
    alert("O link do Google Drive deve começar com http:// ou https://.");
    return;
  }

  if (file?.size) {
    if (!allowedDocumentTypes.has(file.type)) {
      alert("Formato não permitido. Envie PDF, Word, Excel, PowerPoint, TXT ou CSV.");
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      alert("O arquivo deve ter no máximo 25 MB.");
      return;
    }
  }

  button.disabled = true;
  let file_url = null;

  try {
    if (file?.size) {
      const path = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "-")}`;
      const up = await db.storage.from("cafca-documents").upload(path, file, { upsert: false });
      if (up.error) throw new Error("Falha ao enviar arquivo: " + up.error.message);
      const { data } = db.storage.from("cafca-documents").getPublicUrl(path);
      file_url = data.publicUrl;
    }

    const { error } = await db.from("documents").insert({
      title: String(f.get("title") || "").trim(),
      description: String(f.get("description") || "").trim() || null,
      file_url,
      drive_url,
      published: true
    });

    if (error) throw error;

    form.reset();
    await loadPublic();
    await loadAdmin();
    alert("Documento publicado.");
  } catch (error) {
    console.error("Erro ao publicar documento:", error);
    alert("Não foi possível publicar o documento: " + (error.message || "tente novamente."));
  } finally {
    button.disabled = false;
  }
};

// ============================================
// INICIALIZAÇÃO
// ============================================

setupStudentWorkForm();
// Carrega o acervo de gestões independentemente das demais configurações do portal.
loadPublicManagements();
loadPublic();
restoreAdminSession().catch(error => {
  console.error("Não foi possível restaurar a sessão administrativa:", error);
});



/* ============================================
   PEDIDOS DE BLUSAS DO CURSO
============================================ */
let shirtCampaignCache = null;
let shirtOrdersCache = [];
let shirtCampaignImagesCache = [];

function shirtDateInput(value) {
  if (!value) return "";
  const d = new Date(value);
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0,16);
}
function shirtDateLabel(value) {
  return value ? new Date(value).toLocaleString("pt-BR", {dateStyle:"short",timeStyle:"short"}) : "A definir";
}
function parseShirtQuestions(raw) {
  return String(raw || "").split("\n").map(line => line.trim()).filter(Boolean).map(line => {
    const [label, typeRaw="text", optionsRaw=""] = line.split("|");
    const type = ["text","select","checkbox"].includes(typeRaw.trim().toLowerCase()) ? typeRaw.trim().toLowerCase() : "text";
    return {label:label.trim(), type, options:optionsRaw.split(",").map(x=>x.trim()).filter(Boolean)};
  }).filter(q=>q.label);
}
function shirtQuestionText(questions) {
  return (questions || []).map(q => [q.label, q.type || "text", (q.options || []).join(", ")].join(" | ")).join("\n");
}
async function uploadShirtImage(file) {
  if (!file || !["image/jpeg","image/png","image/webp"].includes(file.type)) throw new Error("Use imagens JPG, PNG ou WEBP.");
  if (file.size > 5*1024*1024) throw new Error("Cada imagem deve ter no máximo 5 MB.");
  const ext = file.type === "image/jpeg" ? "jpg" : file.type.split("/")[1];
  const path = "pedidos-blusas/" + crypto.randomUUID() + "." + ext;
  const {error} = await db.storage.from("imagens-cafca").upload(path,file,{upsert:false,cacheControl:"3600"});
  if(error) throw error;
  return db.storage.from("imagens-cafca").getPublicUrl(path).data.publicUrl;
}
function renderShirtCampaignPublic(campaign) {
  const target=$("#shirtCampaignPublic"); if(!target)return;
  if(!campaign || !campaign.published) {
    $("#shirtCampaignTitle").textContent="Pedidos de blusas do curso";
    $("#shirtCampaignPeriod").textContent="Acompanhe os próximos pedidos.";
    target.innerHTML='<div class="shirt-closed-card"><h3>Não há pedidos abertos neste momento.</h3><p>Quando uma nova campanha for publicada, as informações aparecerão aqui.</p></div>';return;
  }
  const now=Date.now(), opens=new Date(campaign.opens_at).getTime(), closes=new Date(campaign.closes_at).getTime();
  const state=now<opens?"upcoming":now>=closes?"closed":"open";
  $("#shirtCampaignTitle").textContent=campaign.title;
  $("#shirtCampaignPeriod").textContent=state==="open"?"Pedidos abertos até "+shirtDateLabel(campaign.closes_at):state==="upcoming"?"Abertura em "+shirtDateLabel(campaign.opens_at):"Pedidos encerrados em "+shirtDateLabel(campaign.closes_at);
  const blocks=Array.isArray(campaign.questions)?campaign.questions:[];
  const legacyImages=(campaign.images||[]).map(url=>({type:"image",url}));
  const hasBlocks=blocks.some(b=>b.type==="image"||b.type==="question"||b.label);
  const ordered=hasBlocks?blocks:legacyImages.concat(blocks.map(b=>({...b,type:"question"})));
  const blockHtml=ordered.map((b,i)=>{
    if(b.type==="image"&&b.url) return '<figure class="shirt-form-image"><img src="'+esc(b.url)+'" alt="'+esc(b.alt||"Imagem informativa da campanha de blusas")+'">'+(b.caption?'<figcaption>'+esc(b.caption)+'</figcaption>':"")+'</figure>';
    if(b.type!=="question"&&!b.label)return "";
    const name="custom_"+i,label=esc(b.label||"Pergunta");
    if(b.type==="select")return '<label class="shirt-question">'+label+'<select name="'+name+'" '+(b.required===false?"":"required")+'><option value="">Selecione</option>'+(b.options||[]).map(o=>'<option value="'+esc(o)+'">'+esc(o)+'</option>').join("")+'</select></label>';
    if(b.type==="checkbox")return '<fieldset class="shirt-question"><legend>'+label+'</legend>'+(b.options||[]).map(o=>'<label class="shirt-check"><input type="checkbox" name="'+name+'" value="'+esc(o)+'"> '+esc(o)+'</label>').join("")+'</fieldset>';
    return '<label class="shirt-question">'+label+'<input name="'+name+'" maxlength="500" '+(b.required===false?"":"required")+'></label>';
  }).join("");
  const info=campaign.price_info?'<div class="shirt-price-info">'+esc(campaign.price_info).replace(/\n/g,"<br>")+'</div>':"";
  const description=campaign.description?'<p class="shirt-description">'+esc(campaign.description).replace(/\n/g,"<br>")+'</p>':"";
  if(state!=="open"){target.innerHTML=description+info+blockHtml+'<div class="shirt-closed-card"><h3>'+(state==="upcoming"?"Os pedidos ainda não foram abertos.":"O período de pedidos foi encerrado.")+'</h3><p>'+(state==="upcoming"?"A abertura está prevista para "+esc(shirtDateLabel(campaign.opens_at))+".":"Agradecemos o interesse! Acompanhe os canais do CAFCA para novas informações.")+'</p></div>';return;}
  target.innerHTML=description+info+'<form id="shirtPublicOrderForm" class="form-card shirt-order-form"><h3>Faça seu pedido</h3><div class="form-grid"><label>Nome completo<input name="respondent_name" maxlength="150" autocomplete="name" required></label><label>Telefone / WhatsApp<input name="respondent_phone" maxlength="40" autocomplete="tel" required></label></div><label>E-mail (opcional)<input name="respondent_email" type="email" maxlength="254" autocomplete="email"></label>'+blockHtml+'<label class="shirt-consent"><input type="checkbox" name="consent" required> Confirmo que as informações do pedido estão corretas e autorizo o uso dos dados para organizar esta compra coletiva.</label><button class="btn btn-primary" type="submit">Enviar pedido</button><p id="shirtPublicOrderStatus" class="status" role="status" aria-live="polite"></p></form>';
  $("#shirtPublicOrderForm")?.addEventListener("submit",submitShirtOrder);
}
async function loadShirtCampaignPublic() {
  const {data,error}=await db.from("shirt_order_campaigns").select("*").eq("id",true).maybeSingle();
  if(error){console.error("Falha ao carregar campanha de blusas:",error);return;}
  shirtCampaignCache=data||null; renderShirtCampaignPublic(shirtCampaignCache);
}
async function submitShirtOrder(event) {
  event.preventDefault();
  const form=event.currentTarget,button=form.querySelector('button[type="submit"]'),status=$("#shirtPublicOrderStatus"),campaign=shirtCampaignCache,now=Date.now();
  if(!campaign||!campaign.published||now<new Date(campaign.opens_at).getTime()||now>=new Date(campaign.closes_at).getTime()){status.textContent="O período de pedidos não está aberto. Atualize a página para conferir.";return;}
  const data=new FormData(form),answers={};
  (campaign.questions||[]).forEach((b,i)=>{if(b.type!=="question"&&!b.label)return;const key="custom_"+i;answers[b.label]=b.type==="checkbox"?data.getAll(key):String(data.get(key)||"").trim();});
  button.disabled=true;status.textContent="Registrando seu pedido…";
  try{
    const {error}=await db.from("shirt_orders").insert({campaign_id:true,respondent_name:String(data.get("respondent_name")||"").trim(),respondent_email:String(data.get("respondent_email")||"").trim()||null,respondent_phone:String(data.get("respondent_phone")||"").trim(),answers});
    if(error)throw error;form.reset();status.textContent="Pedido registrado! Obrigado por participar.";
  }catch(error){console.error(error);status.textContent="Não foi possível registrar o pedido. Confira os campos e tente novamente.";}
  finally{button.disabled=false;}
}
function renderShirtOrders() {
  const target=$("#manageShirtOrders"); if(!target)return;
  const term=($("#shirtOrderSearch")?.value||"").toLocaleLowerCase("pt-BR");
  const rows=shirtOrdersCache.filter(row=>JSON.stringify(row).toLocaleLowerCase("pt-BR").includes(term));
  $("#shirtOrderCount").textContent=rows.length+" pedido(s) exibido(s) de "+shirtOrdersCache.length+" registrado(s).";
  target.innerHTML=rows.length?rows.map((row,i)=>'<article class="manage-item shirt-order-item"><strong>'+esc(row.respondent_name)+'</strong><p>'+esc(row.respondent_phone||"Sem telefone")+' · '+esc(row.respondent_email||"Sem e-mail")+'</p><p>Recebido em '+esc(shirtDateLabel(row.created_at))+'</p><dl>'+Object.entries(row.answers||{}).map(([k,v])=>'<dt>'+esc(k)+'</dt><dd>'+esc(Array.isArray(v)?v.join(", "):v)+'</dd>').join("")+'</dl></article>').join(""):'<p class="muted">Nenhum pedido encontrado.</p>';
}
async function loadShirtOrdersAdmin() {
  const target=$("#manageShirtOrders"); if(!target)return;
  const {data,error}=await db.from("shirt_orders").select("*").order("created_at",{ascending:false});
  if(error){target.innerHTML='<p class="muted">Não foi possível carregar os pedidos. Verifique as permissões da conta administrativa.</p>';console.error(error);return;}
  shirtOrdersCache=data||[];renderShirtOrders();
}
async function loadShirtCampaignAdmin() {
  const form=$("#shirtCampaignForm");if(!form)return;
  const {data,error}=await db.from("shirt_order_campaigns").select("*").eq("id",true).maybeSingle();
  if(error){$("#shirtCampaignAdminStatus").textContent="Não foi possível carregar a campanha.";return;}
  shirtCampaignCache=data||null;
  if(data){
    form.elements.title.value=data.title||"Pedidos de blusas do curso";form.elements.description.value=data.description||"";
    form.elements.opens_at.value=shirtDateInput(data.opens_at);form.elements.closes_at.value=shirtDateInput(data.closes_at);
    form.elements.price_info.value=data.price_info||"";form.elements.published.checked=!!data.published;
    shirtFormBlocks=Array.isArray(data.questions)?data.questions.map(b=>b.type?b:{...b,type:"question"}):[];
    if(!shirtFormBlocks.length)shirtFormBlocks=(data.images||[]).map(url=>({type:"image",url}));
  }else{form.elements.title.value="Pedidos de blusas do curso";shirtFormBlocks=[];}
  renderShirtFormBlocks();renderShirtCampaignPublic(data);await loadShirtOrdersAdmin();
}
let shirtFormBlocks=[];
function renderShirtFormBlocks(){
  const target=$("#shirtFormBlocks");if(!target)return;
  if(!shirtFormBlocks.length){target.innerHTML='<div class="shirt-builder-empty">Seu formulário ainda está vazio. Comece adicionando uma pergunta ou uma imagem.</div>';return;}
  target.innerHTML=shirtFormBlocks.map((b,i)=>{
    const controls='<div class="shirt-block-controls"><strong>'+(b.type==="image"?"Imagem":"Pergunta")+' '+(i+1)+'</strong><div><button type="button" data-block-up="'+i+'" '+(i===0?"disabled":"")+' aria-label="Mover para cima">↑</button><button type="button" data-block-down="'+i+'" '+(i===shirtFormBlocks.length-1?"disabled":"")+' aria-label="Mover para baixo">↓</button><button type="button" data-block-remove="'+i+'">Remover</button></div></div>';
    if(b.type==="image")return '<article class="shirt-builder-block">'+controls+(b.url?'<img class="shirt-block-preview" src="'+esc(b.url)+'" alt="Prévia da imagem">':'<div class="shirt-block-no-image">Nenhuma imagem selecionada</div>')+'<label>Selecionar imagem<input type="file" accept="image/jpeg,image/png,image/webp" data-block-image="'+i+'"></label><label>Legenda (opcional)<input type="text" data-block-caption="'+i+'" value="'+esc(b.caption||'')+'" placeholder="Ex.: Modelos disponíveis"></label></article>';
    return '<article class="shirt-builder-block">'+controls+'<label>Texto da pergunta<input type="text" data-block-label="'+i+'" value="'+esc(b.label||'')+'" placeholder="Ex.: Qual modelo você deseja?" required></label><label>Tipo de resposta<select data-block-type="'+i+'"><option value="text" '+(b.type==="text"?"selected":"")+'>Resposta curta</option><option value="select" '+(b.type==="select"?"selected":"")+'>Escolher uma opção</option><option value="checkbox" '+(b.type==="checkbox"?"selected":"")+'>Marcar opções</option></select></label>'+((b.type==="select"||b.type==="checkbox")?'<label>Opções (uma por linha)<textarea rows="4" data-block-options="'+i+'" placeholder="Filosofia&#10;φιλοσοφία">'+esc((b.options||[]).join("\n"))+'</textarea></label>':"")+'<label class="shirt-block-required"><input type="checkbox" data-block-required="'+i+'" '+(b.required===false?"":"checked")+'> Resposta obrigatória</label></article>';
  }).join("");
}
$("#shirtAddQuestion")?.addEventListener("click",()=>{shirtFormBlocks.push({type:"question",label:"",options:[],required:true});renderShirtFormBlocks();});
$("#shirtAddImage")?.addEventListener("click",()=>{shirtFormBlocks.push({type:"image",url:"",caption:""});renderShirtFormBlocks();});
$("#shirtFormBlocks")?.addEventListener("input",event=>{
  const el=event.target;
  for(const attr of ["block-label","block-options","block-caption"]){if(el.hasAttribute("data-"+attr)){const i=Number(el.getAttribute("data-"+attr));if(attr==="block-label")shirtFormBlocks[i].label=el.value;if(attr==="block-options")shirtFormBlocks[i].options=el.value.split("\n").map(x=>x.trim()).filter(Boolean);if(attr==="block-caption")shirtFormBlocks[i].caption=el.value;}}
  if(el.hasAttribute("data-block-required"))shirtFormBlocks[Number(el.dataset.blockRequired)].required=el.checked;
});
$("#shirtFormBlocks")?.addEventListener("change",async event=>{
  const el=event.target;
  if(el.hasAttribute("data-block-type")){const b=shirtFormBlocks[Number(el.dataset.blockType)];b.type=el.value;b.options=b.options||[];renderShirtFormBlocks();return;}
  if(el.hasAttribute("data-block-image")){
    const i=Number(el.dataset.blockImage),file=el.files?.[0];if(!file)return;
    try{el.disabled=true;$("#shirtCampaignAdminStatus").textContent="Enviando imagem…";shirtFormBlocks[i].url=await uploadShirtImage(file);renderShirtFormBlocks();$("#shirtCampaignAdminStatus").textContent="Imagem adicionada ao formulário.";}
    catch(error){$("#shirtCampaignAdminStatus").textContent=error.message||"Não foi possível enviar a imagem.";}
  }
});
$("#shirtFormBlocks")?.addEventListener("click",event=>{
  const el=event.target.closest("button");if(!el)return;
  for(const [key,delta] of [["blockUp",-1],["blockDown",1]])if(el.hasAttribute("data-"+key.replace(/[A-Z]/g,m=>"-"+m.toLowerCase()))){
    const i=Number(el.getAttribute("data-"+key.replace(/[A-Z]/g,m=>"-"+m.toLowerCase()))),j=i+delta;
    if(j>=0&&j<shirtFormBlocks.length){[shirtFormBlocks[i],shirtFormBlocks[j]]=[shirtFormBlocks[j],shirtFormBlocks[i]];renderShirtFormBlocks();}return;
  }
  if(el.hasAttribute("data-block-remove")){shirtFormBlocks.splice(Number(el.dataset.blockRemove),1);renderShirtFormBlocks();}
});
$("#shirtCampaignForm")?.addEventListener("submit",async event=>{
  event.preventDefault();
  const form=event.currentTarget,data=new FormData(form),button=form.querySelector('button[type="submit"]'),status=$("#shirtCampaignAdminStatus");
  const opens=new Date(data.get("opens_at")),closes=new Date(data.get("closes_at"));
  if(!Number.isFinite(opens.getTime())||!Number.isFinite(closes.getTime())||closes<=opens){status.textContent="A data de fechamento deve ser posterior à abertura.";return;}
  if(shirtFormBlocks.some(b=>b.type==="question"&&!String(b.label||"").trim())){status.textContent="Preencha o texto de todas as perguntas antes de salvar.";return;}
  if(shirtFormBlocks.some(b=>b.type==="image"&&!b.url)){status.textContent="Selecione uma imagem em cada bloco de imagem ou remova o bloco vazio.";return;}
  button.disabled=true;status.textContent="Salvando campanha…";
  try{
    const payload={id:true,title:String(data.get("title")||"").trim(),description:String(data.get("description")||"").trim(),opens_at:opens.toISOString(),closes_at:closes.toISOString(),price_info:String(data.get("price_info")||"").trim(),questions:shirtFormBlocks,published:data.get("published")==="on",updated_at:new Date().toISOString()};
    const {error}=await db.from("shirt_order_campaigns").upsert(payload,{onConflict:"id"});if(error)throw error;
    shirtCampaignCache=payload;renderShirtCampaignPublic(payload);status.textContent="Formulário salvo. "+(payload.published?"A campanha está publicada.":"A campanha está salva como rascunho.");
  }catch(error){console.error(error);status.textContent="Não foi possível salvar: "+(error.message||"verifique as permissões.");}
  finally{button.disabled=false;}
});
function renderShirtAdminImages() {
  const target=$("#shirtCampaignImages"); if(!target)return;
  target.innerHTML=shirtCampaignImagesCache.map((url,i)=>'<div class="shirt-admin-image"><img src="'+esc(url)+'" alt="Imagem da campanha"><button type="button" data-shirt-image-remove="'+i+'">Remover</button></div>').join("");
}
$("#shirtCampaignImages")?.addEventListener("click",event=>{
  const button=event.target.closest("[data-shirt-image-remove]");if(!button)return;
  shirtCampaignImagesCache.splice(Number(button.dataset.shirtImageRemove),1);renderShirtAdminImages();
});
$("#shirtCampaignForm")?.addEventListener("submit",async event=>{
  event.preventDefault();
  const form=event.currentTarget, data=new FormData(form), button=form.querySelector('button[type="submit"]'), status=$("#shirtCampaignAdminStatus");
  const opens=new Date(data.get("opens_at")), closes=new Date(data.get("closes_at"));
  if(!Number.isFinite(opens.getTime())||!Number.isFinite(closes.getTime())||closes<=opens){status.textContent="A data de fechamento deve ser posterior à abertura.";return;}
  button.disabled=true;status.textContent="Salvando campanha…";
  try {
    for(const file of data.getAll("images")) if(file?.size) shirtCampaignImagesCache.push(await uploadShirtImage(file));
    const payload={
      id:true,title:String(data.get("title")||"").trim(),
      description:String(data.get("description")||"").trim(),
      opens_at:opens.toISOString(),closes_at:closes.toISOString(),
      price_info:String(data.get("price_info")||"").trim(),
      questions:parseShirtQuestions(data.get("questions")),
      images:shirtCampaignImagesCache,published:data.get("published")==="on",updated_at:new Date().toISOString()
    };
    const {error}=await db.from("shirt_order_campaigns").upsert(payload,{onConflict:"id"});
    if(error)throw error;
    shirtCampaignCache=payload;renderShirtCampaignPublic(payload);
    status.textContent="Campanha salva. "+(payload.published?"Está publicada no portal.":"Está salva como rascunho.");
    form.elements.images.value="";
  } catch(error){console.error(error);status.textContent="Não foi possível salvar a campanha: "+(error.message||"verifique as permissões.");}
  finally{button.disabled=false;}
});
$("#shirtOrderSearch")?.addEventListener("input",renderShirtOrders);
function downloadShirtOrdersCsv() {
  const rows=shirtOrdersCache, keys=[...new Set(rows.flatMap(r=>Object.keys(r.answers||{})))];
  const header=["Data do pedido","Nome","Telefone","E-mail",...keys];
  const csv=[header,...rows.map(r=>[shirtDateLabel(r.created_at),r.respondent_name,r.respondent_phone,r.respondent_email,...keys.map(k=>Array.isArray(r.answers?.[k])?r.answers[k].join("; "):r.answers?.[k]||"")])].map(row=>row.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(";")).join("\r\n");
  const blob=new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8"});
  const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="relatorio-pedidos-blusas-cafca.csv";a.click();URL.revokeObjectURL(url);
}
$("#shirtOrdersExportCsv")?.addEventListener("click",downloadShirtOrdersCsv);
$("#shirtOrdersPrint")?.addEventListener("click",()=>{
  const rows=shirtOrdersCache;
  const win=window.open("","_blank");
  if(!win){alert("Permita a abertura de janelas para imprimir o relatório.");return;}
  const body=rows.map(r=>'<tr><td>'+esc(shirtDateLabel(r.created_at))+'</td><td>'+esc(r.respondent_name)+'</td><td>'+esc(r.respondent_phone)+'</td><td>'+esc(r.respondent_email)+'</td><td>'+esc(Object.entries(r.answers||{}).map(([k,v])=>k+": "+(Array.isArray(v)?v.join(", "):v)).join(" · "))+'</td></tr>').join("");
  win.document.write('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Relatório de pedidos de blusas — CAFCA</title><style>body{font:12px Arial;padding:24px;color:#222}h1{font-size:20px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #ccc;padding:7px;text-align:left;vertical-align:top}th{background:#eee}@media print{body{padding:0}}</style><h1>Relatório de pedidos de blusas — CAFCA</h1><p>Total de pedidos: '+rows.length+'</p><table><thead><tr><th>Data</th><th>Nome</th><th>Telefone</th><th>E-mail</th><th>Respostas</th></tr></thead><tbody>'+body+'</tbody></table><script>window.onload=()=>window.print()<\/script></html>');
  win.document.close();
});

loadShirtCampaignPublic();
