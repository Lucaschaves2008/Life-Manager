// Ambiente de teste E2E (estilo Selenium): abre um navegador de verdade,
// clica e digita como uma pessoa, e imprime uma linha por teste.
//
// Uso:  npm run e2e            (liga o app sozinho se não estiver rodando)
//       E2E_VER=1 npm run e2e  (mostra o navegador na tela)
//       E2E_URL=https://... npm run e2e   (roda contra outro endereço)
//  npm run e2e
// Login vem de E2E_EMAIL / E2E_SENHA (no .env.local, que não vai pro git —
// o repo é público, nunca escrever senha aqui).
import { spawn } from "node:child_process";
import { chromium } from "playwright";
import { testes } from "./testes.mjs";

const URL = process.env.E2E_URL ?? "http://localhost:3000";
const EMAIL = process.env.E2E_EMAIL;
const SENHA = process.env.E2E_SENHA;

async function abrirNavegador() {
  const opcoes = { headless: !process.env.E2E_VER };
  // Usa o Chrome instalado no Mac; cai pro Chromium do Playwright se não tiver.
  try {
    return await chromium.launch({ ...opcoes, channel: "chrome" });
  } catch {
    return await chromium.launch(opcoes);
  }
}

// Se o app não estiver no ar, liga o "npm run dev" sozinho e desliga no fim.
let servidor = null;
const noAr = () => fetch(URL).then(() => true, () => false);
if (!(await noAr())) {
  if (process.env.E2E_URL) {
    console.error(`✖ App não respondeu em ${URL}.`);
    process.exit(1);
  }
  console.log("Ligando o app (npm run dev)…");
  // O `next dev` fora de um terminal às vezes mostra um aviso e fecha; religa até 3x.
  let tentativas = 0;
  const ligar = () => {
    servidor = spawn("npm", ["run", "dev"], { stdio: "ignore", detached: true });
    servidor.on("exit", () => { if (servidor && ++tentativas < 3) ligar(); });
  };
  ligar();
  for (let i = 0; i < 90 && !(await noAr()); i++) await new Promise((r) => setTimeout(r, 1000));
  if (!(await noAr())) {
    console.error("✖ O app não ligou em 90s. Rode \"npm run dev\" e veja o erro.");
    desligar();
    process.exit(1);
  }
}
function desligar() {
  if (!servidor) return;
  const pid = servidor.pid;
  servidor = null; // impede o religamento automático
  try { process.kill(-pid); } catch {}
};

const navegador = await abrirNavegador();
const contexto = await navegador.newContext({ baseURL: URL });
const pagina = await contexto.newPage();
pagina.setDefaultTimeout(15_000);

// Erros de JS no navegador viram falha do teste em que aconteceram.
let errosJs = [];
pagina.on("pageerror", (e) => errosJs.push(e.message));

const ctx = { pagina, URL, EMAIL, SENHA };
let ok = 0;
let falhou = 0;
let pulou = 0;
const inicio = Date.now();

console.log(`\nTestes E2E em ${URL}\n`);

for (const [i, t] of testes.entries()) {
  const n = String(i + 1).padStart(2, "0");
  if (t.precisaLogin && (!EMAIL || !SENHA)) {
    pulou++;
    console.log(`${n}  –  ${t.nome}  (pulado: falta E2E_EMAIL/E2E_SENHA)`);
    continue;
  }
  errosJs = [];
  const t0 = Date.now();
  try {
    await t.rodar(ctx);
    if (errosJs.length) throw new Error(`erro de JS na página: ${errosJs[0]}`);
    ok++;
    console.log(`${n}  ✔  ${t.nome}  (${Date.now() - t0}ms)`);
  } catch (e) {
    falhou++;
    console.log(`${n}  ✖  ${t.nome}\n      → ${e.message.split("\n")[0]}`);
    const print = `testes-e2e/falhas/${n}.png`;
    await pagina.screenshot({ path: print, fullPage: true }).catch(() => {});
    console.log(`      → print: ${print}`);
  }
}

await navegador.close();
desligar();
const seg = ((Date.now() - inicio) / 1000).toFixed(1);
console.log(`\n${ok} passou · ${falhou} falhou · ${pulou} pulado · ${seg}s\n`);
process.exit(falhou ? 1 : 0);
