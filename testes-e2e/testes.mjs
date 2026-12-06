// Lista de testes. Pra criar um novo: copie um bloco e mude nome + passos.
// `pagina` é uma página do Playwright (mesma ideia do driver do Selenium).

function confere(condicao, mensagem) {
  if (!condicao) throw new Error(mensagem);
}

async function entrar({ pagina, EMAIL, SENHA }, senha = SENHA) {
  await pagina.goto("/login");
  await pagina.fill('input[name="email"]', EMAIL);
  await pagina.fill('input[name="password"]', senha);
  await pagina.click('button[type="submit"]');
}

// Telas principais: cada uma tem que abrir sem cair na tela de erro.
const MODULOS = [
  "/agenda",
  "/checklist",
  "/metas",
  "/treinos",
  "/dieta",
  "/estudos",
  "/financas",
  "/investimentos",
  "/desafios",
  "/configuracoes",
];

export const testes = [
  {
    nome: "Sem login, a Home manda pra /login",
    async rodar({ pagina }) {
      await pagina.goto("/");
      await pagina.waitForURL(/\/login/);
    },
  },
  {
    nome: "Tela de login mostra email, senha e botão Entrar",
    async rodar({ pagina }) {
      await pagina.goto("/login");
      await pagina.locator('input[name="email"]').waitFor();
      await pagina.locator('input[name="password"]').waitFor();
      await pagina.getByRole("button", { name: "Entrar" }).waitFor();
    },
  },
  {
    nome: "Senha errada não entra",
    precisaLogin: true,
    async rodar(ctx) {
      await entrar(ctx, "senha-errada-123");
      await ctx.pagina.waitForURL(/\/login.*erro=/);
    },
  },
  {
    nome: "Login certo abre a Home",
    precisaLogin: true,
    async rodar(ctx) {
      await entrar(ctx);
      await ctx.pagina.waitForURL((u) => !u.pathname.startsWith("/login"));
      await ctx.pagina.locator("h1").first().waitFor();
    },
  },
  // Daqui pra baixo a sessão do login acima continua valendo.
  ...MODULOS.map((rota) => ({
    nome: `Abre ${rota} sem erro`,
    precisaLogin: true,
    async rodar({ pagina }) {
      const resp = await pagina.goto(rota);
      confere(resp && resp.status() < 400, `HTTP ${resp?.status()} em ${rota}`);
      confere(!pagina.url().includes("/login"), `caiu no login ao abrir ${rota}`);
      await pagina.waitForLoadState("networkidle");
      const quebrou = await pagina.getByText("Alguma coisa quebrou aqui").count();
      confere(quebrou === 0, `tela de erro apareceu em ${rota}`);
    },
  })),
];
