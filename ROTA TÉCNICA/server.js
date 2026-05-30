const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "0.0.0.0";
const PUBLIC_DIR = path.join(__dirname, "public");
const FALLBACK_FILE = path.join(__dirname, "data", "technicians.json");
const SPREADSHEET_ID = process.env.SHEET_ID || "1YGiWk-_N_Ue1AYlLy_kGv4J3GaGuOc7anrEup5gVyY8";
const REFRESH_MS = Number(process.env.SHEET_REFRESH_MS || 60000);
const GOIANIA = { latitude: -16.6869, longitude: -49.2648 };

let cache = {
  loadedAt: 0,
  sheetName: "",
  sheets: [],
  routes: [],
  technicians: [],
  source: "inicializando"
};

const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml; charset=utf-8"
};

const areaCoordinates = [
  {
    name: "Alto da Gloria",
    aliases: ["ALTO DA GLORIA", "ALTOGLORIA"],
    latitude: -16.7097,
    longitude: -49.2396
  },
  {
    name: "Aparecida de Goiania",
    aliases: ["APARECIDA", "APARECIDADEGOIANIA"],
    latitude: -16.8227,
    longitude: -49.2437
  },
  { name: "Setor Bueno", aliases: ["BUENO", "SETORBUENO"], latitude: -16.6992, longitude: -49.2762 },
  {
    name: "Senador Canedo",
    aliases: ["CANEDO", "JDCANEDO", "JARDIMCANEDO", "SENADORCANEDO"],
    latitude: -16.745,
    longitude: -49.0963
  },
  {
    name: "Setor Central",
    aliases: ["CENTRAL", "SETORCENTRAL"],
    latitude: -16.6733,
    longitude: -49.2558
  },
  {
    name: "Jardim America",
    aliases: ["JARDIM AMERICA", "JARDIMAMERICA", "JDAMERICA"],
    latitude: -16.7142,
    longitude: -49.2938
  },
  {
    name: "Jardim Goias",
    aliases: ["JARDIM GOIAS", "JARDIMGOIAS", "JDGOIAS"],
    latitude: -16.7018,
    longitude: -49.2368
  },
  {
    name: "Jardim Guanabara",
    aliases: ["JARDIM GUANABARA", "JARDIMGUANABARA", "JDGUANABARA"],
    latitude: -16.6232,
    longitude: -49.2324
  },
  {
    name: "Jardim do Lago",
    aliases: ["JARDIM DO LAGO", "JARDIMDOLAGO", "JDDOLAGO"],
    latitude: -16.7799,
    longitude: -49.3062
  },
  {
    name: "Jardim Bonanca",
    aliases: ["JARDIM BONANCA", "JARDIMBONANCA"],
    latitude: -16.7968,
    longitude: -49.247
  },
  {
    name: "Jardim Cristalino",
    aliases: ["JARDIM CRISTALINO", "JARDIMCRISTALINO"],
    latitude: -16.823,
    longitude: -49.2075
  },
  {
    name: "Jardim Olimpico",
    aliases: ["JARDIM OLIMPICO", "JARDIMOLIMPICO"],
    latitude: -16.8078,
    longitude: -49.2332
  },
  {
    name: "Jardim Presidente",
    aliases: ["JARDIM PRESIDENTE", "JARDIMPRESIDENTE"],
    latitude: -16.7358,
    longitude: -49.3378
  },
  {
    name: "Jardim Riviera",
    aliases: ["JARDIM RIVIERA", "JARDIMRIVIERA"],
    latitude: -16.8211,
    longitude: -49.2172
  },
  {
    name: "Jardins Sevilha",
    aliases: ["JARDINS SEVILHA", "JARDINSSEVILHA"],
    latitude: -16.811,
    longitude: -49.2421
  },
  {
    name: "Jardins Versalhes",
    aliases: ["JARDINS VERSALHES", "JARDINSVERSALHES"],
    latitude: -16.8203,
    longitude: -49.2744
  },
  {
    name: "Monte Claro",
    aliases: ["MONTE CLARO", "MONTECLARO", "MONTECLAROS"],
    latitude: -16.7392,
    longitude: -49.3228
  },
  {
    name: "Moinho dos Ventos",
    aliases: ["MOINHO DOS VENTOS", "MOINHODOSVENTOS"],
    latitude: -16.712,
    longitude: -49.3375
  },
  {
    name: "Negrao de Lima",
    aliases: ["NEGRAO DE LIMA", "NEGRAODELIMA"],
    latitude: -16.646,
    longitude: -49.2358
  },
  {
    name: "Nova Olinda",
    aliases: ["NOVA OLINDA", "NOVAOLINDA"],
    latitude: -16.8044,
    longitude: -49.2108
  },
  {
    name: "Novo Mundo",
    aliases: ["NOVO MUNDO", "NOVOMUNDO"],
    latitude: -16.6735,
    longitude: -49.213
  },
  {
    name: "Parque das Nacoes",
    aliases: ["PARQUE DAS NACOES", "PARQUEDASNACOES", "PQDASNACOES"],
    latitude: -16.7442,
    longitude: -49.3225
  },
  {
    name: "Parque Industrial de Goiania",
    aliases: ["PARQUE INDUSTRIAL DE GOIANIA", "PARQUEINDUSTRIALDEGOIANIA"],
    latitude: -16.7915,
    longitude: -49.2427
  },
  {
    name: "Parque Amazonia",
    aliases: ["PARQUE AMAZONIA", "PARQUEAMAZONIA"],
    latitude: -16.7323,
    longitude: -49.2929
  },
  {
    name: "Pedro Ludovico",
    aliases: ["PEDRO LUDOVICO", "PEDROLUDOVICO", "SETPEDROLUDOVICO"],
    latitude: -16.7157,
    longitude: -49.2528
  },
  { name: "Prado", aliases: ["PRADO", "SETPRADO"], latitude: -16.7295, longitude: -49.2915 },
  {
    name: "Recanto dos Passaros",
    aliases: ["RECANTO DOS PASSAROS", "RECANTODOSPASSAROS"],
    latitude: -16.8234,
    longitude: -49.2895
  },
  {
    name: "Rosa dos Ventos",
    aliases: ["ROSA DOS VENTOS", "ROSADOSVENTOS"],
    latitude: -16.8139,
    longitude: -49.2179
  },
  {
    name: "Santa Luzia",
    aliases: ["SANTA LUZIA", "SANTALUZIA"],
    latitude: -16.8238,
    longitude: -49.2501
  },
  {
    name: "Sao Sebastiao",
    aliases: ["SAO SEBASTIAO", "SAOSEBASTIAO"],
    latitude: -16.835,
    longitude: -49.2517
  },
  {
    name: "Santa Genoveva",
    aliases: ["SANTA GENOVEVA", "SANTAGENOVEVA"],
    latitude: -16.6295,
    longitude: -49.2255
  },
  {
    name: "Serra das Brisas",
    aliases: ["SERRA DAS BRISAS", "SERRADASBRISAS"],
    latitude: -16.8265,
    longitude: -49.2844
  },
  {
    name: "Serra Dourada",
    aliases: ["SERRA DOURADA", "SERRADOURADA"],
    latitude: -16.806,
    longitude: -49.2479
  },
  {
    name: "Vila Oswaldo Rosa",
    aliases: ["VILA OSWALDO ROSA", "VILAOSWALDOROSA"],
    latitude: -16.7522,
    longitude: -49.0952
  },
  {
    name: "Vila Militar",
    aliases: ["VILA MILITAR", "VILAMILITAR"],
    latitude: -16.632,
    longitude: -49.2372
  },
  {
    name: "Vila Nossa Senhora de Lourdes",
    aliases: ["VILA NOSSA SENHORA DE LOURDES", "VILANOSSASENHORADELOURDES", "VILANOSSASENHORADELOURDE"],
    latitude: -16.8227,
    longitude: -49.266
  },
  {
    name: "Vila Pedroso",
    aliases: ["VILA PEDROSO", "VILAPEDROSO"],
    latitude: -16.6468,
    longitude: -49.1872
  },
  {
    name: "Vila Santo Antonio",
    aliases: ["VILA SANTO ANTONIO", "VILASANTOANTONIO"],
    latitude: -16.728,
    longitude: -49.2842
  },
  {
    name: "Aroeira",
    aliases: ["AROEIRA"],
    latitude: -16.608,
    longitude: -49.211
  },
  {
    name: "Belo Horizonte",
    aliases: ["BELO HORIZONTE", "BHORIZONTE"],
    latitude: -16.681,
    longitude: -49.198
  },
  {
    name: "Boa Vista",
    aliases: ["BOA VISTA", "BOAVISTA"],
    latitude: -16.7465,
    longitude: -49.1095
  },
  {
    name: "Buriti",
    aliases: ["BURITI"],
    latitude: -16.752,
    longitude: -49.111
  },
  {
    name: "Flores do Campo",
    aliases: ["FLORES DO CAMPO", "FLORESDOCAMPO"],
    latitude: -16.8335,
    longitude: -49.275
  },
  {
    name: "Garavelo",
    aliases: ["GARAVELO", "GARAVELOPARK"],
    latitude: -16.8195,
    longitude: -49.316
  },
  {
    name: "Gran Castell",
    aliases: ["GRAN CASTELL", "GRANCASTELL"],
    latitude: -16.739,
    longitude: -49.228
  },
  {
    name: "Gran Paris",
    aliases: ["GRAN PARIS", "GRANPARIS"],
    latitude: -16.717,
    longitude: -49.33
  },
  {
    name: "Gran Royalle",
    aliases: ["GRAN ROYALLE", "GRANROYALLE"],
    latitude: -16.612,
    longitude: -49.337
  },
  {
    name: "Gran Viena",
    aliases: ["GRAN VIENA", "GRANVIENA"],
    latitude: -16.6115,
    longitude: -49.3265
  },
  {
    name: "Gran Vitta",
    aliases: ["GRAN VITTA", "GRANVITTA"],
    latitude: -16.6088,
    longitude: -49.331
  },
  {
    name: "Guaruja",
    aliases: ["GUARUJA"],
    latitude: -16.6015,
    longitude: -49.3222
  },
  {
    name: "Helvecia",
    aliases: ["HELVECIA"],
    latitude: -16.7088,
    longitude: -49.3215
  },
  {
    name: "Independencia",
    aliases: ["INDEPENDENCIA", "INDEPENDENCIAK", "INDEPENDENCIAEXK"],
    latitude: -16.8155,
    longitude: -49.2703
  },
  {
    name: "Minas Gerais",
    aliases: ["MINAS GERAIS", "MINASGERAIS"],
    latitude: -16.674,
    longitude: -49.1965
  },
  {
    name: "Porto Bali",
    aliases: ["PORTO BALI", "PORTOBALI"],
    latitude: -16.8115,
    longitude: -49.247
  },
  {
    name: "Ravena",
    aliases: ["RAVENA"],
    latitude: -16.748,
    longitude: -49.104
  },
  {
    name: "Sonho Dourado",
    aliases: ["SONHO DOURADO", "SONHODOURADO"],
    latitude: -16.6765,
    longitude: -49.1895
  },
  {
    name: "Tocantins",
    aliases: ["TOCANTINS", "TOCATINS"],
    latitude: -16.821,
    longitude: -49.278
  },
  {
    name: "Vale do Araguaia",
    aliases: ["VALE DO ARAGUAIA", "VALEDOARAGUAIA"],
    latitude: -16.676,
    longitude: -49.205
  },
  {
    name: "Virginia Parque",
    aliases: ["VIRGINIA PARQUE", "VIRGINIAPARQUE"],
    latitude: -16.647,
    longitude: -49.249
  },
  {
    name: "Setor Marista",
    aliases: ["MARISTA", "SETORMARISTA"],
    latitude: -16.701,
    longitude: -49.2607
  },
  { name: "Regiao Nordeste", aliases: ["NORDESTE"], latitude: -16.622, longitude: -49.207 },
  { name: "Regiao Noroeste", aliases: ["NOROESTE"], latitude: -16.607, longitude: -49.332 },
  { name: "Regiao Sudeste", aliases: ["SUDESTE"], latitude: -16.735, longitude: -49.224 },
  { name: "Regiao Sudoeste", aliases: ["SUDOESTE"], latitude: -16.715, longitude: -49.329 },
  { name: "Regiao Norte", aliases: ["NORTE"], latitude: -16.6184, longitude: -49.2581 },
  { name: "Regiao Oeste", aliases: ["OESTE"], latitude: -16.6852, longitude: -49.3089 },
  { name: "Regiao Leste", aliases: ["LESTE"], latitude: -16.6714, longitude: -49.2055 }
];

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store"
  });
  res.end(JSON.stringify(payload));
}

function normalize(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .trim();
}

function compact(value) {
  return normalize(value).replace(/[^A-Z0-9]/g, "");
}

function hashNumber(value) {
  let hash = 0;
  for (const char of String(value)) {
    hash = (hash << 5) - hash + char.charCodeAt(0);
    hash |= 0;
  }
  return Math.abs(hash);
}

function matchArea(value) {
  const compactValue = compact(value);
  const candidates = areaCoordinates
    .flatMap((area) =>
      area.aliases.map((alias) => ({
        ...area,
        alias: compact(alias)
      }))
    )
    .sort((a, b) => b.alias.length - a.alias.length);

  return candidates.find((area) => compactValue.includes(area.alias));
}

function placeFor(login, region, key) {
  const loginArea = matchArea(login);
  const regionArea = matchArea(region);
  const found = loginArea || regionArea;
  const base = found || GOIANIA;
  const hash = hashNumber(`${login}-${region}-${key}`);
  const angle = (hash % 360) * (Math.PI / 180);
  const distance = 0.004 + (hash % 8) * 0.0018;

  return {
    mappedBy: loginArea ? "login" : regionArea ? "regiao" : "goiania",
    mappedArea: found ? found.name : "Goiania",
    latitude: Number((base.latitude + Math.sin(angle) * distance).toFixed(6)),
    longitude: Number((base.longitude + Math.cos(angle) * distance).toFixed(6))
  };
}

function parseGviz(text) {
  const jsonText = text
    .replace(/^\/\*O_o\*\/\s*google\.visualization\.Query\.setResponse\(/, "")
    .replace(/\);\s*$/, "");
  return JSON.parse(jsonText);
}

function cellValue(cell) {
  if (!cell) return "";
  if (typeof cell.v === "boolean") return cell.v;
  return cell.f ?? cell.v ?? "";
}

function parseBool(value) {
  if (typeof value === "boolean") return value;
  return ["TRUE", "SIM", "X", "OK", "FEITO"].includes(normalize(value));
}

function extractRoutes(table, sheetName) {
  return table.rows
    .map((row, index) => {
      const cells = row.c || [];
      const route = {
        id: `${sheetName}-${index + 2}`,
        rowNumber: index + 2,
        customer: String(cellValue(cells[0])).trim(),
        login: String(cellValue(cells[1])).trim(),
        openedAt: String(cellValue(cells[2])).trim(),
        period: String(cellValue(cells[3])).trim(),
        cause: String(cellValue(cells[4])).trim(),
        technician: String(cellValue(cells[5])).trim(),
        repassed: parseBool(cellValue(cells[6])),
        done: parseBool(cellValue(cells[7])),
        region: String(cellValue(cells[8])).trim(),
        notes: String(cellValue(cells[9])).trim(),
        rescheduleReason: String(cellValue(cells[10])).trim()
      };
      route.location = route.login;
      const place = placeFor(route.login, route.region, route.id);
      return { ...route, ...place };
    })
    .filter((route) => route.customer && route.technician);
}

function minutesFromTime(value) {
  const match = String(value || "").match(/(\d{1,2}):(\d{2})/);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

function periodWindow(period) {
  const text = normalize(period);
  const matches = [...String(period || "").matchAll(/(\d{1,2}):(\d{2})/g)];
  if (matches.length >= 2) {
    return {
      start: Number(matches[0][1]) * 60 + Number(matches[0][2]),
      end: Number(matches[1][1]) * 60 + Number(matches[1][2])
    };
  }
  if (text.includes("MANHA")) return { start: 8 * 60, end: 12 * 60 };
  if (text.includes("TARDE")) return { start: 13 * 60, end: 18 * 60 };
  if (text.includes("APOS 18")) return { start: 18 * 60, end: 22 * 60 };
  const single = minutesFromTime(period);
  return single ? { start: single, end: single + 120 } : { start: 8 * 60, end: 18 * 60 };
}

function currentMinutes() {
  const parts = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).formatToParts(new Date());
  const hour = Number(parts.find((part) => part.type === "hour").value);
  const minute = Number(parts.find((part) => part.type === "minute").value);
  return hour * 60 + minute;
}

function sheetNameForToday() {
  const date = new Date();
  const parts = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    weekday: "short"
  }).formatToParts(date);
  const day = parts.find((part) => part.type === "day").value;
  const month = parts.find((part) => part.type === "month").value;
  const weekday = normalize(parts.find((part) => part.type === "weekday").value).slice(0, 3);
  return `${day}/${month} ${weekday}`;
}

function buildTechnicians(routes) {
  const now = currentMinutes();
  const groups = new Map();

  for (const route of routes) {
    if (!groups.has(route.technician)) groups.set(route.technician, []);
    groups.get(route.technician).push(route);
  }

  return [...groups.entries()]
    .map(([name, technicianRoutes], index) => {
      const sorted = technicianRoutes
        .map((route) => ({ ...route, window: periodWindow(route.period) }))
        .sort((a, b) => a.window.start - b.window.start || a.rowNumber - b.rowNumber);
      const open = sorted.filter((route) => !route.done);
      const current =
        open.find((route) => now >= route.window.start && now <= route.window.end) ||
        open.find((route) => now < route.window.start) ||
        open[0] ||
        sorted[sorted.length - 1];
      const overdue = open.some((route) => now > route.window.end);
      const doneCount = sorted.filter((route) => route.done).length;
      const status = !open.length
        ? "finalizado"
        : overdue
          ? "atrasado"
          : now < current.window.start
            ? "aguardando"
            : "em_atendimento";

      return {
        id: String(index + 1),
        name,
        status,
        latitude: current.latitude,
        longitude: current.longitude,
        currentRegion: current.region,
        currentMappedArea: current.mappedArea,
        currentMappedBy: current.mappedBy,
        currentCustomer: current.customer,
        currentPeriod: current.period,
        currentCause: current.cause,
        currentLocation: current.location,
        notes: current.notes || current.rescheduleReason,
        totalRoutes: sorted.length,
        doneRoutes: doneCount,
        pendingRoutes: sorted.length - doneCount,
        routeIds: sorted.map((route) => route.id)
      };
    })
    .sort((a, b) => b.pendingRoutes - a.pendingRoutes || a.name.localeCompare(b.name));
}

function fallbackPayload(error) {
  const technicians = JSON.parse(fs.readFileSync(FALLBACK_FILE, "utf8"));
  return {
    loadedAt: Date.now(),
    sheetName: "dados locais",
    sheets: [],
    routes: [],
    technicians,
    source: "fallback",
    error: error.message
  };
}

async function fetchSheetNames() {
  const url = `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/edit?usp=sharing`;
  const response = await fetch(url);
  const html = await response.text();
  const names = [
    ...html.matchAll(/docs-sheet-tab-caption">([^<]+)</g)
  ].map((match) => match[1].replace(/&amp;/g, "&").trim());
  return [...new Set(names)];
}

async function fetchRoutes(sheetName) {
  const url = `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/gviz/tq?tqx=out:json&sheet=${encodeURIComponent(sheetName)}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Planilha respondeu ${response.status}`);
  const data = parseGviz(await response.text());
  if (data.status !== "ok") throw new Error("Nao foi possivel ler a aba da planilha");
  return extractRoutes(data.table, sheetName);
}

async function loadFromSheet(preferredSheet) {
  const sheets = await fetchSheetNames();
  const today = sheetNameForToday();
  const sheetName =
    preferredSheet ||
    sheets.find((sheet) => normalize(sheet) === normalize(today)) ||
    sheets[sheets.length - 1] ||
    today;
  const routes = await fetchRoutes(sheetName);

  return {
    loadedAt: Date.now(),
    sheetName,
    sheets,
    routes,
    technicians: buildTechnicians(routes),
    source: "google_sheets"
  };
}

async function getSheetData(sheetName, force = false) {
  const sameSheet = !sheetName || normalize(sheetName) === normalize(cache.sheetName);
  if (!force && sameSheet && Date.now() - cache.loadedAt < REFRESH_MS && cache.technicians.length) {
    return cache;
  }

  try {
    cache = await loadFromSheet(sheetName);
  } catch (error) {
    cache = cache.technicians.length ? { ...cache, error: error.message } : fallbackPayload(error);
  }

  return cache;
}

function serveStatic(req, res) {
  const requestedPath = req.url === "/" ? "/index.html" : decodeURIComponent(req.url);
  const safePath = path.normalize(requestedPath).replace(/^(\.\.[/\\])+/, "");
  const filePath = path.join(PUBLIC_DIR, safePath);

  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    res.end("Acesso negado");
    return;
  }

  fs.readFile(filePath, (error, data) => {
    if (error) {
      res.writeHead(404);
      res.end("Arquivo nao encontrado");
      return;
    }

    const ext = path.extname(filePath);
    res.writeHead(200, {
      "content-type": contentTypes[ext] || "application/octet-stream",
      "cache-control": "no-store"
    });
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);

    if (req.method === "GET" && url.pathname === "/api/routes") {
      const sheet = url.searchParams.get("sheet");
      const data = await getSheetData(sheet, url.searchParams.get("refresh") === "1");
      sendJson(res, 200, data);
      return;
    }

    if (req.method === "GET" && url.pathname === "/api/technicians") {
      const data = await getSheetData();
      sendJson(res, 200, data);
      return;
    }

    if (req.method === "GET" && url.pathname === "/health") {
      sendJson(res, 200, {
        ok: true,
        uptime: Math.round(process.uptime()),
        source: cache.source,
        sheetName: cache.sheetName || null
      });
      return;
    }

    if (req.method === "GET") {
      serveStatic(req, res);
      return;
    }

    sendJson(res, 405, { ok: false, error: "Metodo nao suportado" });
  } catch (error) {
    sendJson(res, 400, { ok: false, error: error.message });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Rota Tecnica rodando em http://${HOST}:${PORT}`);
});
