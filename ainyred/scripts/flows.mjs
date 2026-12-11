import puppeteer from "puppeteer-core";

const CHROME = process.env.CHROME_PATH ?? "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE = process.env.BASE_URL ?? "http://localhost:3100";

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: "new",
  args: ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"]
});

const page = await browser.newPage();
await page.setViewport({ width: 1366, height: 900 });
const errors = [];
page.on("console", (message) => {
  if (message.type() === "error") errors.push(`console: ${message.text()}`);
});
page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));

async function clickText(text) {
  const clicked = await page.evaluate((needle) => {
    const buttons = Array.from(document.querySelectorAll("button"));
    const target = buttons.find((element) => element.textContent?.trim().includes(needle));
    if (!target) return false;
    target.click();
    return true;
  }, text);
  if (!clicked) throw new Error(`No se encontró el control "${text}"`);
}

async function setValue(selector, value) {
  await page.waitForSelector(selector, { timeout: 10000 });
  await page.click(selector, { clickCount: 3 });
  await page.type(selector, value);
}

let failures = 0;

try {
  await page.goto(`${BASE}/registro`, { waitUntil: "networkidle0", timeout: 30000 });
  await setValue("#name", "Prueba Funcional");
  await setValue("#reg-email", "prueba.flujo@demo.pe");
  await setValue("#reg-password", "demo123456");
  await clickText("Continuar");

  await setValue("#company", "MYPE Prueba Automatizada");
  await clickText("Continuar");

  await page.waitForSelector('input[type="checkbox"]', { timeout: 10000 });
  await page.evaluate(() => {
    const boxes = Array.from(document.querySelectorAll('input[type="checkbox"]'));
    const terms = boxes[boxes.length - 1];
    if (terms && !terms.checked) terms.click();
  });
  await clickText("Crear cuenta");

  await page.waitForFunction(() => window.location.pathname === "/app", { timeout: 20000 });
  await page.waitForSelector("h1", { timeout: 15000 });
  console.log("registro + login: ok");

  await page.goto(`${BASE}/app/incidencias`, { waitUntil: "networkidle0", timeout: 30000 });
  await clickText("Reportar incidencia");
  await page.waitForSelector("#incident-description", { timeout: 10000 });
  const description = "Prueba automatizada: piedras sobre la berma sin bloquear la vía.";
  await setValue("#incident-description", description);
  const photoInput = await page.$("#incident-photo");
  if (!photoInput) throw new Error("Photo input not found");
  await photoInput.uploadFile("C:/Users/user/AppData/Local/Temp/opencode/demo.png");
  await page.waitForFunction(
    () => Boolean(document.querySelector('#incident-form img[alt="Fotografía"]')),
    { timeout: 10000 }
  );
  await page.evaluate(() => {
    const boxes = Array.from(document.querySelectorAll('[role="dialog"] input[type="checkbox"]'));
    const confirmBox = boxes[boxes.length - 1];
    if (confirmBox && !confirmBox.checked) confirmBox.click();
  });
  await clickText("Enviar reporte");
  await page.waitForFunction(
    () => !document.querySelector("#incident-form"),
    { timeout: 15000 }
  );
  await page.waitForFunction(
    (text) => document.body.innerText.includes(text),
    { timeout: 15000 },
    description
  );
  console.log("reporte de incidencia: ok");

  await page.goto(`${BASE}/app/transporte`, { waitUntil: "networkidle0", timeout: 30000 });
  await clickText("Nueva solicitud");
  await page.waitForSelector("#transport-price", { timeout: 10000 });
  await setValue("#transport-price", "420");
  await clickText("Publicar");
  await page.waitForSelector('[role="dialog"]', { timeout: 15000 });
  const dialogTitle = await page.$eval('[role="dialog"] h2', (element) => element.textContent ?? "");
  if (!dialogTitle.includes("RM-27")) throw new Error(`Solicitud no creada: ${dialogTitle}`);
  await page.click('[role="dialog"] button[aria-label="Cerrar"]');
  await page.waitForFunction(() => !document.querySelector('[role="dialog"]'), { timeout: 10000 });
  console.log("solicitud de transporte: ok");

  await page.goto(`${BASE}/app/comunicacion`, { waitUntil: "networkidle0", timeout: 30000 });
  const composer = 'input[placeholder="Escribe un mensaje…"]';
  await page.waitForSelector(composer, { timeout: 15000 });
  await setValue(composer, "Mensaje automatizado de prueba");
  await page.click('button[aria-label="Enviar"]');
  await page.waitForFunction(
    () => document.body.innerText.includes("Mensaje automatizado de prueba"),
    { timeout: 10000 }
  );
  console.log("comunicación: ok");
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

console.log(`\n${failures === 0 && errors.length === 0 ? "FLOWS OK" : "FLOWS WITH ISSUES"}`);
process.exit(failures === 0 ? 0 : 1);
