import puppeteer from "puppeteer-core";

const CHROME = process.env.CHROME_PATH ?? "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE = process.env.BASE_URL ?? "http://localhost:3100";

const routes = [
  ["/app", "Panel empresarial"],
  ["/app/mapa", "Mapa satelital y monitoreo climático"],
  ["/app/incidencias", "Resiliencia climática"],
  ["/app/transporte", "Transporte y logística"],
  ["/app/comunicacion", "Comunicación inteligente"],
  ["/app/proveedores", "Directorio de proveedores"],
  ["/app/mercado", "Mercado empresarial"],
  ["/app/nodos", "Mapa de nodos de productos"],
  ["/app/marketing", "Marketing y crecimiento"],
  ["/app/licitaciones", "Licitaciones y RNP"],
  ["/app/estadisticas", "Estadísticas empresariales"],
  ["/app/suscripciones", "Suscripciones"],
  ["/app/configuracion", "Configuración"],
  ["/app/ayuda", "Ayuda"],
  ["/app/admin", "Administración general"]
];

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: "new",
  args: ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"]
});

const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 960 });
const errors = [];
page.on("console", (message) => {
  if (message.type() === "error") errors.push(`console: ${message.text()}`);
});
page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));

let failures = 0;

try {
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle0", timeout: 30000 });
  await page.waitForSelector("h1", { timeout: 15000 });
  const loginTitle = await page.$eval("h1", (element) => element.textContent);
  console.log(`login: ${loginTitle}`);

  const clicked = await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll("button"));
    const target = buttons.find((button) => button.textContent?.includes("Administrador general"));
    if (!target) return false;
    target.click();
    return true;
  });
  if (!clicked) throw new Error("Demo role button not found");

  const submitted = await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll("button"));
    const target = buttons.find((button) => button.getAttribute("type") === "submit");
    if (!target) return false;
    target.click();
    return true;
  });
  if (!submitted) throw new Error("Login submit button not found");

  await page.waitForFunction(() => window.location.pathname === "/app", { timeout: 25000 });
  await page.waitForSelector("h1", { timeout: 15000 });
  console.log("credential login: ok");

  for (const [route, expected] of routes) {
    await page.goto(`${BASE}${route}`, { waitUntil: "networkidle0", timeout: 30000 });
    await page.waitForSelector("h1", { timeout: 15000 });
    const title = await page.$eval("h1", (element) => element.textContent?.trim() ?? "");
    if (!title.includes(expected)) {
      failures += 1;
      console.log(`FAIL ${route}: h1="${title}" expected to include "${expected}"`);
    } else {
      console.log(`ok ${route}`);
    }
  }

  await page.setViewport({ width: 390, height: 844 });
  await page.goto(`${BASE}/app`, { waitUntil: "networkidle0", timeout: 30000 });
  await page.waitForSelector("h1", { timeout: 15000 });
  const mobileTabbar = await page.$('nav[aria-label="Navegación móvil"]');
  console.log(mobileTabbar ? "mobile tabbar: ok" : "FAIL mobile tabbar missing");
  if (!mobileTabbar) failures += 1;
} catch (error) {
  failures += 1;
  console.log(`ERROR: ${error instanceof Error ? error.message : String(error)}`);
} finally {
  await browser.close();
}

if (errors.length) {
  console.log("\nConsole/page errors:");
  for (const error of errors) console.log(`- ${error}`);
}

console.log(`\n${failures === 0 && errors.length === 0 ? "SMOKE OK" : "SMOKE WITH ISSUES"}`);
process.exit(failures === 0 ? 0 : 1);
