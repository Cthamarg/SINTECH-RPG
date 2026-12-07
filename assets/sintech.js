"use strict";

const root = document.body.dataset.root;
const catalog = window.SINTECH;
const memory = new Map();
const storagePrefix = "sintech.v1.";

function readSetting(name, fallback) {
  if (memory.has(name)) return memory.get(name);
  try {
    const value = localStorage.getItem(storagePrefix + name);
    return value === null ? fallback : JSON.parse(value);
  } catch {
    return fallback;
  }
}

function storeSetting(name, value) {
  memory.set(name, value);
  try {
    localStorage.setItem(storagePrefix + name, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function normalize(value) {
  return String(value).toLowerCase().normalize("NFD").replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, " ").trim().replace(/ +/g, " ");
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function link(href, text) {
  const anchor = element("a", text);
  anchor.href = root + href;
  return anchor;
}

function savedIds() {
  const value = readSetting("saved", []);
  return Array.isArray(value) ? value : [];
}

function refreshSaveButtons() {
  const saved = savedIds();
  for (const button of document.querySelectorAll("[data-save]")) {
    const isSaved = saved.includes(button.dataset.save);
    button.setAttribute("aria-pressed", String(isSaved));
    button.textContent = isSaved ? "Guardado ✓" : "Guardar";
  }
}

document.addEventListener("click", event => {
  const button = event.target.closest("button[data-save]");
  if (!button) return;
  const id = button.dataset.save;
  const saved = savedIds();
  const value = saved.includes(id) ? saved.filter(item => item !== id) : [...saved, id];
  const persisted = storeSetting("saved", value);
  if (document.querySelector("[data-notebook]")) {
    renderNotebook();
    const next = document.querySelector("[data-saved-list] button") || document.getElementById("notes");
    next.focus();
  }
  refreshSaveButtons();
  if (!persisted) button.title = "Guardado durante esta visita. O navegador bloqueou o armazenamento local.";
});

function renderRow(record) {
  const row = element("article", null, "record-row");
  const info = element("div");
  const title = element("h3");
  title.append(link(record.href, record.title));
  const save = element("button", "Guardar", "save");
  save.type = "button";
  save.dataset.save = record.id;
  info.append(element("span", record.code + " · " + record.category, "file-id"), title, element("p", record.desc));
  row.append(info, save);
  return row;
}

function matchScore(record, query, tokens) {
  const title = normalize(record.title);
  const names = [title, normalize(record.code), ...record.aliases.map(normalize)];
  if (names.includes(query)) return title === query ? 100 : 95;
  if (record.hidden) return 0;
  const description = normalize(record.desc + " " + record.category + " " + record.zone);
  if (names.some(name => name.startsWith(query))) return 85;
  if (names.some(name => name.includes(query))) return 74;
  if (tokens.every(token => names.some(name => name.includes(token)))) return 64;
  if (description.includes(query)) return 53;
  if (tokens.every(token => names.some(name => name.includes(token)) || description.includes(token))) return 45;
  if (record.search.includes(query)) return 30;
  if (tokens.length > 1 && tokens.every(token => record.search.includes(token))) return 18;
  return 0;
}

function findRecords(query, category = "", zone = "") {
  const tokens = query.split(" ");
  const alphabet = new Intl.Collator("pt-BR");
  return catalog.entries
    .filter(record => (!category || record.category === category) && (!zone || record.zone === zone))
    .map(record => ({record, score: query ? matchScore(record, query, tokens) : Number(!record.hidden)}))
    .filter(item => item.score > 0)
    .sort((a, b) => b.score - a.score || alphabet.compare(a.record.title, b.record.title));
}

function setupShell(shell) {
  const form = shell.querySelector("form");
  const input = form.querySelector("input");
  const log = shell.querySelector("[data-shell-log]");
  const commands = new Map([
    ["atlas", "atlas.html"], ["casos", "investigacoes.html"], ["log", "caderno.html"],
    ["cronologia", "cronologia.html"], ["arquivo", "arquivo.html"],
    ["cmd", "resultados/cmd.html"], ["admin", "resultados/admin.html"]
  ]);
  const history = [];
  let historyIndex = 0;
  let draft = "";
  let choices = [];

  function print(command, ...nodes) {
    const output = element("div", null, "shell-output");
    const echo = element("p", null, "command-line");
    echo.append(element("span", "C:\\SINTECH>", "prompt"), " " + command);
    output.append(echo, ...nodes);
    log.append(output);
    while (log.children.length > 12) log.firstElementChild.remove();
    log.scrollTop = log.scrollHeight;
    form.scrollIntoView({block:"nearest"});
  }

  function help(command) {
    const lines = [
      ["DIR [termo]", "listar arquivos"],
      ["FIND termo", "buscar por nome, apelido, código ou trecho"],
      ["TYPE código", "abrir um arquivo. Exemplo: TYPE EDE-001A"],
      ["TYPE número", "abrir um dos resultados da última busca"],
      ["ATLAS / CASOS", "abrir a cartografia ou as investigações"],
      ["LOG / CRONOLOGIA", "abrir o caderno ou a cronologia"],
      ["CLS / VER", "limpar a tela ou consultar a versão"]
    ];
    const list = element("ul", null, "shell-options");
    for (const [syntax, desc] of lines) {
      const row = element("li");
      row.append(element("code", syntax), " " + desc);
      list.append(row);
    }
    print(command,list);
  }

  function listFiles(command, target) {
    const query = normalize(target.replace(/\.html$/i, ""));
    const files = findRecords(query);
    choices = files.slice(0, 8).map(item => item.record);
    if (!choices.length) {
      print(command,element("p","Arquivo não encontrado. Confira o nome ou digite HELP."));
      return;
    }
    const heading = element("p", files.length === 1 ? "1 arquivo localizado." : files.length + " arquivos localizados.");
    const list = element("ol", null, "shell-results");
    for (const [i, record] of choices.entries()) {
      const line = element("li");
      line.append(element("span",String(i + 1).padStart(2,"0") + "  " + record.code),link(record.href,record.title));
      list.append(line);
    }
    const action = element("p");
    const path = target ? "arquivo.html?" + new URLSearchParams({q:target}) : "arquivo.html";
    action.append("Use TYPE e o código ou número. ",link(path,"[ABRIR CATÁLOGO]"));
    print(command,heading,list,action);
  }

  function run(value) {
    const command = value.trim();
    if (!command) return;
    if (history.at(-1) !== command) history.push(command);
    historyIndex = history.length;
    draft = "";
    input.value = "";
    const [verb, ...rest] = command.split(/\s+/);
    const arg = rest.join(" ").replace(/^"(.*)"$/, "$1");
    const keyword = normalize(verb);
    if (["help","ajuda"].includes(keyword) || verb === "?") return help(command);
    if (["dir","find","buscar"].includes(keyword)) return listFiles(command,arg);
    if (["type","open","abrir"].includes(keyword)) {
      const query = normalize(arg.replace(/\.html$/i, ""));
      if (!query) return print(command,element("p","Uso: TYPE nome, código ou número de um resultado."));
      const index = /^\d{1,2}$/.test(query) ? Number(query) - 1 : -1;
      const exact = findRecords(query).filter(item => item.score >= 95);
      const selected = choices[index] || (exact.length === 1 ? exact[0].record : null);
      if (selected) return location.assign(root + selected.href);
      return listFiles(command,arg);
    }
    if (["cls","clear","limpar"].includes(keyword)) {
      choices = [];
      log.replaceChildren();
      shell.classList.add("shell-cleared");
      return;
    }
    if (["ver","status"].includes(keyword)) {
      return print(command,element("p","SINTECH v1.0 / A.S.T.R.A. / ACESSO PARCIAL"));
    }
    const destination = commands.get(keyword === "cd" ? normalize(arg) : keyword);
    if (destination && (keyword === "cd" || !arg)) return location.assign(root + destination);
    listFiles(command,command);
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    run(input.value);
  });
  input.addEventListener("keydown", event => {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    if (!history.length) return;
    event.preventDefault();
    if (historyIndex === history.length) draft = input.value;
    const step = event.key === "ArrowUp" ? -1 : 1;
    historyIndex = Math.max(0,Math.min(history.length,historyIndex + step));
    input.value = history[historyIndex] ?? draft;
  });
  for (const shortcut of shell.querySelectorAll("[data-shell-command]")) {
    shortcut.addEventListener("click",() => {
      run(shortcut.dataset.shellCommand);
      if (matchMedia("(pointer:fine)").matches) input.focus({preventScroll:true});
    });
  }
  document.addEventListener("keydown",event => {
    if (event.key !== "F1") return;
    event.preventDefault();
    run("HELP");
    input.focus({preventScroll:true});
  });
  if (matchMedia("(pointer:fine)").matches) input.focus({preventScroll:true});
}

function setupArchive(archive) {
  const form = archive.querySelector("form");
  const input = form.querySelector("input");
  const zone = archive.querySelector("[data-zone]");
  const count = archive.querySelector("[data-count]");
  const results = archive.querySelector("[data-results]");
  const buttons = Array.from(archive.querySelectorAll("[data-category]"));
  let category = "";

  function apply(filters) {
    const query = normalize(input.value.replace(/\.html$/i, ""));
    const visible = findRecords(query,category,zone.value);
    count.textContent = visible.length === 1 ? "1 arquivo encontrado" : visible.length + " arquivos encontrados";
    results.replaceChildren(...visible.map(item => renderRow(item.record)));
    if (!visible.length) {
      results.append(element("p", "Nenhum arquivo encontrado. Tente outro termo ou reveja os filtros.", "empty"));
    }
    refreshSaveButtons();
    if (filters) {
      const url = new URL(location.href);
      for (const [key, value] of [["q",input.value.trim()], ["categoria",category], ["regiao",zone.value]]) {
        if (value) url.searchParams.set(key,value);
        else url.searchParams.delete(key);
      }
      try { history.replaceState(null, "", url); } catch { /* endereço indisponível em certos navegadores locais */ }
    }
  }

  const params = new URLSearchParams(location.search);
  input.value = params.get("q") || "";
  category = params.get("categoria") || "";
  if (!buttons.some(button => button.dataset.category === category)) category = "";
  zone.value = params.get("regiao") || "";
  if (zone.selectedIndex < 0) zone.value = "";
  for (const button of buttons) {
    button.setAttribute("aria-pressed", String(button.dataset.category === category));
    button.addEventListener("click", () => {
      category = button.dataset.category;
      for (const item of buttons) item.setAttribute("aria-pressed", String(item === button));
      apply(true);
    });
  }
  input.addEventListener("input", () => apply(true));
  zone.addEventListener("change", () => apply(true));
  form.addEventListener("submit", event => { event.preventDefault(); apply(true); });
  apply(false);
}

function caseState(id) {
  const saved = readSetting("case." + id, null);
  return {checks: Array.isArray(saved?.checks) ? saved.checks : [], solved: saved?.solved === true};
}

function renderNotebook() {
  const container = document.querySelector("[data-notebook]");
  const list = container.querySelector("[data-saved-list]");
  const progress = container.querySelector("[data-case-notes]");
  const byId = new Map(catalog.entries.map(record => [record.id, record]));
  const saved = savedIds().map(id => byId.get(id)).filter(Boolean);
  list.replaceChildren(...saved.map(renderRow));
  if (!saved.length) list.append(element("p","Use Guardar em qualquer ficha para trazê-la ao caderno.","empty"));
  progress.replaceChildren(...catalog.cases.map(current => {
    const item = element("p",null,"muted");
    const state = caseState(current.id);
    const total = current.steps.filter(id => state.checks.includes(id)).length;
    const status = state.solved ? "validado" : total + "/" + current.steps.length + " pistas";
    item.append(link(current.id + ".html",current.title), " · " + status);
    return item;
  }));
  refreshSaveButtons();
}

function setupNotebook(container) {
  const field = container.querySelector("#notes");
  const message = container.querySelector("[data-note-msg]");
  field.value = readSetting("notes", "");
  field.addEventListener("input", () => {
    const ok = storeSetting("notes", field.value);
    const response = ok ? "Anotações salvas neste navegador." : "O armazenamento está indisponível. O texto dura até fechar a página.";
    if (message.textContent !== response) message.textContent = response;
  });
  renderNotebook();
}

function setupCase(container) {
  const current = catalog.cases.find(item => item.id === container.dataset.case);
  const state = caseState(current.id);
  const checks = Array.from(container.querySelectorAll("[data-step]"));
  const message = container.querySelector("[data-answer]");
  const count = container.querySelector("[data-progress]");
  const progress = container.querySelector(".progress-wrap span");
  const form = container.querySelector("form");

  function updateProgress() {
    const checked = checks.filter(check => check.checked).length;
    count.textContent = checked + " de " + checks.length + " pistas verificadas";
    progress.style.width = (checked / checks.length * 100) + "%";
  }
  function reveal() {
    const reward = catalog.entries.find(item => item.id === current.reward);
    message.replaceChildren("Pista validada. ", link(reward.href, "Abrir " + reward.title));
  }
  for (const check of checks) {
    check.checked = state.checks.includes(check.dataset.step);
    check.addEventListener("change", () => {
      state.checks = checks.filter(item => item.checked).map(item => item.dataset.step);
      storeSetting("case." + current.id, state);
      updateProgress();
    });
  }
  form.addEventListener("submit", event => {
    event.preventDefault();
    const answer = normalize(form.querySelector("input").value);
    if (answer !== current.key) {
      message.textContent = "A palavra não confere. Consulte os documentos do caso.";
      if (state.solved) {
        const reward = catalog.entries.find(item => item.id === current.reward);
        message.append(" ", link(reward.href, "Abrir o registro já validado"));
      }
      return;
    }
    state.solved = true;
    storeSetting("case." + current.id, state);
    reveal();
  });
  updateProgress();
  if (state.solved) reveal();
}

function setupDecks(container) {
  const controls = Array.from(container.querySelectorAll("[data-deck]"));
  const panels = Array.from(container.querySelectorAll("[data-deck-detail]"));
  function open(selected) {
    for (const [i, control] of controls.entries()) {
      control.setAttribute("aria-expanded", String(i === selected));
      panels[i].hidden = i !== selected;
    }
  }
  controls.forEach((control, i) => control.addEventListener("click", () => open(i)));
  open(0);
}

function setupConsole(container) {
  const pane = container.querySelector(".pane");
  const form = container.querySelector("form");
  const input = form.querySelector("input");
  const run = form.querySelector("[type=submit]");
  const restart = form.querySelector("[data-restart]");
  function print(text) {
    if (!text) return;
    pane.append(element("p", text));
    while (pane.children.length > 100) pane.firstElementChild.remove();
    pane.scrollTop = pane.scrollHeight;
  }
  form.addEventListener("submit", event => {
    event.preventDefault();
    const command = input.value.trim();
    const [name, sub] = command.toLowerCase().split(/\s+/);
    if (!name) return;
    input.value = "";
    print("C:\\> " + command);
    switch (name) {
      case "help": print("help · status · system info · system reset · access · clear · shutdown"); break;
      case "status": print("A.S.T.R.A. | Rede estável · Monitoramento ativo · Acesso parcial."); break;
      case "system":
        if (sub === "info") print("Sistema A.S.T.R.A. — Versão 4.3.1.32. Espelho SINTECH 1.0.");
        else if (sub === "reset") print("Permissão negada para redefinir o núcleo.");
        else print("Use system info ou system reset.");
        break;
      case "access": print("Acesso negado. Valide uma credencial no portal de agentes."); break;
      case "clear": pane.replaceChildren(); break;
      case "shutdown":
        print("Sessão encerrada pela A.S.T.R.A.");
        input.disabled = run.disabled = true;
        restart.hidden = false;
        restart.focus();
        break;
      default: print("Comando não reconhecido. Digite help.");
    }
  });
  restart.addEventListener("click", () => {
    pane.replaceChildren();
    print("Sessão reaberta. Digite help.");
    input.disabled = run.disabled = false;
    restart.hidden = true;
    input.focus();
  });
}

function setupCredentials() {
  const admin = document.querySelector("[data-admin]");
  const alicia = document.querySelector("[data-alicia]");
  if (admin) {
    const agents = new Map([
      ["priestofbaal", ["TsOjbyBDb25maWF2w6ls", "resultados/Priest%20of%20Baal.html"]],
      ["astragaar", ["SG9tZW0gTW9ydG8=", "resultados/Astragaar.html"]],
      ["genesis068602", ["QWx4eQ==", "resultados/Genesis.html"]],
      ["priestofklinn", ["S2xpbm4=", "resultados/Priest%20of%20Klinn.html"]]
    ]);
    admin.addEventListener("submit", event => {
      event.preventDefault();
      const credentials = agents.get(admin.querySelector("#agent").value.trim().toLowerCase());
      const key = admin.querySelector("#agent-key").value.trim();
      const message = admin.nextElementSibling;
      if (credentials?.[0] === key) message.replaceChildren("Identidade confirmada. ", link(credentials[1],"Abrir ficha do agente"));
      else message.textContent = "Acesso negado. A identificação e a credencial precisam corresponder.";
    });
  }
  if (alicia) {
    alicia.addEventListener("submit", event => {
      event.preventDefault();
      const key = alicia.querySelector("input").value.trim().toLowerCase();
      const message = alicia.nextElementSibling;
      if (key === "astralinear") {
        const video = element("a","Abrir mensagem no YouTube");
        video.href = "https://www.youtube.com/watch?v=u1TVz4vQq-w";
        message.replaceChildren("Passagem reconhecida. ",video);
      } else message.textContent = "Senha incorreta.";
    });
  }
}

function setupCountdown(timer) {
  const years = 973;
  const min = 60;
  const hour = 60 * min;
  const year = 365 * 24 * hour;
  const total = years * year + 973 * hour + 973 * min + 973;
  const started = Date.now();
  function tick() {
    let remaining = Math.max(0, total - Math.floor((Date.now() - started) / 1000));
    const units = [[year,"anos"],[hour,"horas"],[min,"minutos"],[1,"segundos"]];
    const fields = [];
    for (const [size, label] of units) {
      const n = Math.floor(remaining / size);
      remaining -= n * size;
      fields.push(n + " " + label);
    }
    timer.textContent = fields.join(" · ");
  }
  tick();
  window.setInterval(tick,1000);
}

function setupRain(canvas) {
  const context = canvas.getContext("2d");
  if (!context) return;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const glyphs = "0123456789ABCDEF";
  const step = 22;
  let columns = [];

  function draw(move = false) {
    context.clearRect(0,0,canvas.width,canvas.height);
    context.font = '13px "Lucida Console", monospace';
    for (const [x, column] of columns.entries()) {
      for (let i = 0; i < column.length; i++) {
        const offset = (column.y - i * step + canvas.height) % canvas.height;
        const glyph = glyphs[(column.seed + i * 5 + x * 9) % glyphs.length];
        context.fillStyle = "rgba(200,54,43," + (.22 * (1 - i / column.length)) + ")";
        context.fillText(glyph,x * step + 5,offset);
      }
      if (move) {
        column.y = (column.y + step) % canvas.height;
        column.seed = (column.seed + 3) % glyphs.length;
      }
    }
  }

  function resize() {
    canvas.width = innerWidth;
    canvas.height = innerHeight;
    columns = Array.from({length:Math.ceil(canvas.width / step)},() => ({
      y:Math.floor(Math.random() * canvas.height),
      length:3 + Math.floor(Math.random() * 11),
      seed:Math.floor(Math.random() * glyphs.length)
    }));
    draw();
  }

  resize();
  window.addEventListener("resize",resize);
  window.setInterval(() => {
    if (!motion.matches && !document.hidden) draw(true);
  },270);
}

const archive = document.querySelector("[data-archive]");
const shell = document.querySelector("[data-shell]");
const notebook = document.querySelector("[data-notebook]");
const casePanel = document.querySelector("[data-case]");
const decks = document.querySelector("[data-decks]");
const consolePanel = document.querySelector("[data-console]");
const countdown = document.querySelector("[data-countdown]");
const rain = document.querySelector("[data-rain]");
if (shell && catalog) setupShell(shell);
if (archive && catalog) setupArchive(archive);
if (notebook && catalog) setupNotebook(notebook);
if (casePanel && catalog) setupCase(casePanel);
if (decks) setupDecks(decks);
if (consolePanel) setupConsole(consolePanel);
if (countdown) setupCountdown(countdown);
if (rain) setupRain(rain);
setupCredentials();
refreshSaveButtons();

