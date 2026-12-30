/* Controle de Cintos IRATA */

const STORAGE_KEY = "cintos_irata_data";
const USERS_KEY = "cintos_irata_users";
const SESSION_KEY = "cintos_irata_session";
const DIAS_ESCALA = 14;

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function hoje() {
  return new Date().toISOString().slice(0, 10);
}

function addDays(dateStr, days) {
  const d = new Date(dateStr + "T12:00:00");
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function diasEntre(a, b) {
  const da = new Date(a + "T12:00:00");
  const db = new Date(b + "T12:00:00");
  return Math.round((db - da) / 86400000);
}

function formatDate(str) {
  if (!str) return "—";
  const [y, m, d] = str.split("-");
  return d + "/" + m + "/" + y;
}

function safeGet(key) {
  try { return localStorage.getItem(key); } catch (e) { return null; }
}
function safeSet(key, val) {
  try { localStorage.setItem(key, val); return true; } catch (e) { return false; }
}
function safeSessionGet(key) {
  try { return sessionStorage.getItem(key); } catch (e) { return null; }
}
function safeSessionSet(key, val) {
  try { sessionStorage.setItem(key, val); return true; } catch (e) { return false; }
}
function safeSessionRemove(key) {
  try { sessionStorage.removeItem(key); } catch (e) {}
}

function getUsers() {
  const defaults = [
    { id: "u1", login: "admin", nome: "Administrador", senha: "admin123", role: "admin" },
    { id: "u2", login: "operador", nome: "Operador", senha: "operador123", role: "operador" }
  ];
  const raw = safeGet(USERS_KEY);
  if (!raw) {
    safeSet(USERS_KEY, JSON.stringify(defaults));
    return defaults;
  }
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      safeSet(USERS_KEY, JSON.stringify(defaults));
      return defaults;
    }
    if (!parsed.some(u => u.login === "admin")) {
      parsed.unshift(defaults[0]);
      safeSet(USERS_KEY, JSON.stringify(parsed));
    }
    return parsed;
  } catch (e) {
    safeSet(USERS_KEY, JSON.stringify(defaults));
    return defaults;
  }
}

function saveUsers(users) {
  safeSet(USERS_KEY, JSON.stringify(users));
}

function getSession() {
  const raw = safeSessionGet(SESSION_KEY);
  if (!raw) return null;
  try { return JSON.parse(raw); } catch (e) { return null; }
}

function setSession(user) {
  safeSessionSet(SESSION_KEY, JSON.stringify({
    id: user.id, login: user.login, nome: user.nome, role: user.role
  }));
}

function clearSession() {
  safeSessionRemove(SESSION_KEY);
}

function requireAuth() {
  const session = getSession();
  const loginScreen = document.getElementById("login-screen");
  const app = document.getElementById("app");
  if (!session) {
    loginScreen.hidden = false;
    loginScreen.style.display = "";
    app.hidden = true;
    app.style.display = "none";
    return null;
  }
  loginScreen.hidden = true;
  loginScreen.style.display = "none";
  app.hidden = false;
  app.style.display = "";
  document.getElementById("user-badge").textContent = session.nome + " (" + session.role + ")";
  const btnUsers = document.getElementById("btn-usuarios");
  if (btnUsers) btnUsers.hidden = session.role !== "admin";
  return session;
}

function tentarLogin() {
  const loginEl = document.getElementById("login-user");
  const senhaEl = document.getElementById("login-pass");
  const err = document.getElementById("login-error");
  const login = (loginEl.value || "").trim().toLowerCase();
  const senha = (senhaEl.value || "");

  const users = getUsers();
  const user = users.find(u => u.login === login && u.senha === senha);

  if (!user) {
    err.hidden = false;
    err.style.display = "block";
    err.textContent = "Usuário ou senha incorretos. Use admin / admin123";
    return false;
  }

  err.hidden = true;
  err.style.display = "none";
  setSession(user);
  requireAuth();
  renderPainel();
  const r = document.getElementById("cautela-retirada");
  const e = document.getElementById("cautela-embarque");
  if (r) r.value = hoje();
  if (e) e.value = hoje();
  return true;
}

function getData() {
  const raw = safeGet(STORAGE_KEY);
  return raw ? JSON.parse(raw) : [];
}

function saveData(data) {
  safeSet(STORAGE_KEY, JSON.stringify(data));
}

function calcStatus(item) {
  if (item.desembarqueReal) return "DISPONÍVEL";
  const hojeStr = hoje();
  const diasRest = diasEntre(hojeStr, item.desembarquePrevisto);
  if (diasRest < 0) return "ATRASADO";
  if (diasRest < 3) return "ATENÇÃO";
  return "EM USO";
}

function enrich(item) {
  const status = calcStatus(item);
  let diasRest = null;
  if (!item.desembarqueReal) {
    diasRest = diasEntre(hoje(), item.desembarquePrevisto);
  }
  return Object.assign({}, item, { status: status, diasRestantes: diasRest });
}

function statusClass(s) {
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(" ", "");
}

function esc(str) {
  if (!str) return "";
  return String(str).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}

function renderPainel() {
  const data = getData().map(enrich);
  const abertos = data.filter(d => !d.desembarqueReal);

  const disponivel = data.filter(d => d.status === "DISPONÍVEL").length;
  const emUso = abertos.filter(d => d.status === "EM USO").length;
  const atencao = abertos.filter(d => d.status === "ATENÇÃO").length;
  const atrasado = abertos.filter(d => d.status === "ATRASADO").length;
  const total = data.length;
  const retorno = abertos.filter(d => {
    const dias = diasEntre(hoje(), d.desembarquePrevisto);
    return dias >= 0 && dias <= 2;
  }).length;

  document.getElementById("count-disponivel").textContent = disponivel;
  document.getElementById("count-emuso").textContent = emUso;
  document.getElementById("count-atencao").textContent = atencao;
  document.getElementById("count-atrasado").textContent = atrasado;
  document.getElementById("count-total").textContent = total;
  document.getElementById("count-retorno").textContent = retorno;

  const recent = data.slice().sort(function(a, b) {
    return (b.dataRetirada || "").localeCompare(a.dataRetirada || "");
  }).slice(0, 8);
  const tbody = document.querySelector("#table-recent tbody");
  tbody.innerHTML = recent.map(function(r) {
    return "<tr>" +
      "<td><strong>" + esc(r.kit) + "</strong></td>" +
      "<td>" + esc(r.nome) + "</td>" +
      "<td>" + esc(r.matricula) + "</td>" +
      "<td>" + formatDate(r.dataRetirada) + "</td>" +
      "<td>" + formatDate(r.desembarquePrevisto) + "</td>" +
      '<td><span class="status status-' + statusClass(r.status) + '">' + r.status + "</span></td>" +
      "</tr>";
  }).join("") || '<tr><td colspan="6" style="text-align:center;color:var(--text-muted)">Nenhuma cautela registrada</td></tr>';
}

function renderControle() {
  const filterStatus = document.getElementById("filter-status").value;
  const filterSearch = document.getElementById("filter-search").value.trim().toLowerCase();

  let data = getData().map(enrich);

  if (filterStatus) {
    data = data.filter(function(d) { return d.status === filterStatus; });
  }
  if (filterSearch) {
    data = data.filter(function(d) {
      return (d.kit || "").toLowerCase().indexOf(filterSearch) >= 0 ||
        (d.nome || "").toLowerCase().indexOf(filterSearch) >= 0 ||
        (d.matricula || "").toLowerCase().indexOf(filterSearch) >= 0;
    });
  }

  data.sort(function(a, b) {
    return (b.dataRetirada || "").localeCompare(a.dataRetirada || "");
  });

  const tbody = document.querySelector("#table-controle tbody");
  tbody.innerHTML = data.map(function(r) {
    const acao = !r.desembarqueReal
      ? '<button class="btn btn-success" onclick="abrirDesembarque(\'' + r.id + '\')">Retornar</button>'
      : '<button class="btn btn-danger" onclick="excluirCautela(\'' + r.id + '\')">Excluir</button>';
    return "<tr>" +
      "<td><strong>" + esc(r.kit) + "</strong></td>" +
      "<td>" + esc(r.nome) + "</td>" +
      "<td>" + esc(r.matricula) + "</td>" +
      "<td>" + formatDate(r.dataEmbarque) + "</td>" +
      "<td>" + formatDate(r.dataRetirada) + "</td>" +
      "<td>" + formatDate(r.desembarquePrevisto) + "</td>" +
      "<td>" + formatDate(r.desembarqueReal) + "</td>" +
      "<td>" + (r.diasRestantes !== null ? r.diasRestantes : "—") + "</td>" +
      '<td><span class="status status-' + statusClass(r.status) + '">' + r.status + "</span></td>" +
      "<td>" + esc(r.frente || "—") + "</td>" +
      "<td>" + esc(r.observacoes || "—") + "</td>" +
      "<td>" + acao + "</td>" +
      "</tr>";
  }).join("") || '<tr><td colspan="12" style="text-align:center;color:var(--text-muted)">Nenhum registro encontrado</td></tr>';
}

function renderUsuarios() {
  const users = getUsers();
  const tbody = document.querySelector("#table-usuarios tbody");
  tbody.innerHTML = users.map(function(u) {
    const acao = u.login !== "admin"
      ? '<button class="btn btn-danger" onclick="excluirUsuario(\'' + u.id + '\')">Excluir</button>'
      : "—";
    return "<tr>" +
      "<td><strong>" + esc(u.login) + "</strong></td>" +
      "<td>" + esc(u.nome) + "</td>" +
      "<td>" + (u.role === "admin" ? "Administrador" : "Operador") + "</td>" +
      "<td>" + acao + "</td>" +
      "</tr>";
  }).join("");
}

function registrarCautela(e) {
  e.preventDefault();
  const kit = document.getElementById("cautela-kit").value.trim();
  const nome = document.getElementById("cautela-nome").value.trim();
  const matricula = document.getElementById("cautela-matricula").value.trim();
  const dataEmbarque = document.getElementById("cautela-embarque").value;
  const dataRetirada = document.getElementById("cautela-retirada").value;
  const frente = document.getElementById("cautela-frente").value.trim();
  const observacoes = document.getElementById("cautela-obs").value.trim();

  const msg = document.getElementById("cautela-msg");

  if (!kit || !nome || !matricula || !dataEmbarque || !dataRetirada) {
    msg.hidden = false;
    msg.className = "msg msg-error";
    msg.textContent = "Preencha todos os campos obrigatórios.";
    return;
  }

  const data = getData();
  const emUso = data.find(function(d) {
    return d.kit.toUpperCase() === kit.toUpperCase() && !d.desembarqueReal;
  });
  if (emUso) {
    msg.hidden = false;
    msg.className = "msg msg-error";
    msg.textContent = 'O kit "' + kit + '" já está em uso por ' + emUso.nome + " (retirada em " + formatDate(emUso.dataRetirada) + ").";
    return;
  }

  const session = getSession();
  const novo = {
    id: uid(),
    kit: kit,
    nome: nome,
    matricula: matricula,
    dataEmbarque: dataEmbarque,
    dataRetirada: dataRetirada,
    desembarquePrevisto: addDays(dataRetirada, DIAS_ESCALA),
    desembarqueReal: null,
    frente: frente,
    observacoes: observacoes,
    criadoEm: new Date().toISOString(),
    criadoPor: session ? session.login : "sistema"
  };

  data.push(novo);
  saveData(data);

  msg.hidden = false;
  msg.className = "msg msg-success";
  msg.textContent = "Cautela registrada! Desembarque previsto: " + formatDate(novo.desembarquePrevisto) + ".";

  document.getElementById("form-cautela").reset();
  document.getElementById("cautela-retirada").value = hoje();
  document.getElementById("cautela-embarque").value = hoje();

  renderPainel();
  renderControle();
}

var desembarqueId = null;

function abrirDesembarque(id) {
  desembarqueId = id;
  const item = getData().find(function(d) { return d.id === id; });
  if (!item) return;
  document.getElementById("modal-info").textContent = "Kit: " + item.kit + " | Colaborador: " + item.nome;
  document.getElementById("modal-data").value = hoje();
  document.getElementById("modal-desembarque").hidden = false;
}

function confirmarDesembarque() {
  const dataReal = document.getElementById("modal-data").value;
  if (!dataReal || !desembarqueId) return;

  const data = getData();
  const idx = data.findIndex(function(d) { return d.id === desembarqueId; });
  if (idx >= 0) {
    data[idx].desembarqueReal = dataReal;
    saveData(data);
  }
  document.getElementById("modal-desembarque").hidden = true;
  desembarqueId = null;
  renderPainel();
  renderControle();
}

function excluirCautela(id) {
  if (!confirm("Excluir este registro permanentemente?")) return;
  const data = getData().filter(function(d) { return d.id !== id; });
  saveData(data);
  renderPainel();
  renderControle();
}

function adicionarUsuario(e) {
  e.preventDefault();
  const login = document.getElementById("user-login").value.trim().toLowerCase();
  const nome = document.getElementById("user-nome").value.trim();
  const senha = document.getElementById("user-senha").value;
  const role = document.getElementById("user-role").value;

  if (!login || !nome || !senha) return;

  const users = getUsers();
  if (users.some(function(u) { return u.login === login; })) {
    alert("Já existe um usuário com este login.");
    return;
  }

  users.push({ id: uid(), login: login, nome: nome, senha: senha, role: role });
  saveUsers(users);
  document.getElementById("form-usuario").reset();
  renderUsuarios();
}

function excluirUsuario(id) {
  if (!confirm("Excluir este usuário?")) return;
  const users = getUsers().filter(function(u) { return u.id !== id; });
  saveUsers(users);
  renderUsuarios();
}

function switchTab(tabId) {
  document.querySelectorAll(".tab").forEach(function(t) { t.classList.remove("active"); });
  document.querySelectorAll(".nav-btn").forEach(function(b) { b.classList.remove("active"); });
  document.getElementById("tab-" + tabId).classList.add("active");
  document.querySelector('.nav-btn[data-tab="' + tabId + '"]').classList.add("active");

  if (tabId === "painel") renderPainel();
  if (tabId === "controle") renderControle();
  if (tabId === "usuarios") renderUsuarios();
}

document.addEventListener("DOMContentLoaded", function() {
  document.getElementById("login-form").addEventListener("submit", function(e) {
    e.preventDefault();
    tentarLogin();
  });
  var btnEntrar = document.querySelector("#login-form button[type=submit]");
  if (btnEntrar) {
    btnEntrar.addEventListener("click", function(e) {
      e.preventDefault();
      tentarLogin();
    });
  }

  document.getElementById("btn-logout").addEventListener("click", function() {
    clearSession();
    requireAuth();
  });

  document.querySelectorAll(".nav-btn").forEach(function(btn) {
    btn.addEventListener("click", function() { switchTab(btn.dataset.tab); });
  });

  document.getElementById("form-cautela").addEventListener("submit", registrarCautela);

  document.getElementById("filter-status").addEventListener("change", renderControle);
  document.getElementById("filter-search").addEventListener("input", renderControle);

  document.getElementById("modal-cancel").addEventListener("click", function() {
    document.getElementById("modal-desembarque").hidden = true;
  });
  document.getElementById("modal-confirm").addEventListener("click", confirmarDesembarque);

  document.getElementById("form-usuario").addEventListener("submit", adicionarUsuario);

  if (requireAuth()) {
    renderPainel();
    document.getElementById("cautela-retirada").value = hoje();
    document.getElementById("cautela-embarque").value = hoje();
  }
});

console.log("Controle de Cintos IRATA carregado com sucesso.");
