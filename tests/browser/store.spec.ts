import { test, expect } from "@playwright/test";

test("busca, tamanho, sacola, login, pagamento automático e acompanhamento", async ({
  page,
  request,
}, testInfo) => {
  const email = `browser-${testInfo.project.name}@example.invalid`;
  const password = "Somente-para-teste-2026!";
  const cpf =
    testInfo.project.name === "mobile" ? "111.444.777-35" : "529.982.247-25";
  const registered = await request.post("/api/auth/register", {
    headers: { origin: "http://127.0.0.1:3048" },
    data: {
      name: "Cliente de Teste",
      email,
      password,
      cpf,
      whatsapp: "11999999999",
      address: {
        cep: "01001-000",
        street: "Praça da Sé",
        number: "1",
        neighborhood: "Sé",
        city: "São Paulo",
        state: "SP",
        complement: "",
      },
    },
  });
  expect([201, 409]).toContain(registered.status());
  // The API fixture creates an isolated customer. Authentication below uses the actual UI.
  let catalogRequests = 0;
  page.on("request", (req) => {
    if (new URL(req.url()).pathname === "/api/catalog") catalogRequests++;
  });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Buscar peças", exact: true }).click();
  await page.getByPlaceholder("Camiseta, bordado, copo...").fill("Heavy");
  await page.locator(".search-results a").first().click();
  await expect(page.locator(".product-page")).toBeVisible();
  await expect(page.locator("body")).not.toContainText("08150-000");
  await expect(page.locator("body")).not.toContainText("Sem taxa extra de embalagem");
  expect(
    catalogRequests,
    "SSR não deve provocar uma segunda consulta imediata",
  ).toBe(0);
  await expect(
    page.getByRole("button", { name: /Adicionar à sacola/ }),
  ).toBeDisabled();
  await page
    .locator(".visible-size-grid")
    .getByRole("button", { name: "M", exact: true })
    .click();
  await page.getByRole("button", { name: /Adicionar à sacola/ }).click();
  await page.getByRole("link", { name: /Finalizar compra/ }).click();
  await expect(page).toHaveURL(/\/checkout$/);
  await page.getByLabel("E-mail", { exact: true }).fill(email);
  await page.getByLabel("Senha", { exact: true }).fill("incorreta");
  await page.getByRole("button", { name: "Entrar e continuar" }).click();
  await expect(page.getByRole("alert")).toBeVisible();
  await page.getByLabel("Senha", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Entrar e continuar" }).click();
  await expect(
    page.getByRole("heading", { name: "Onde seu universo chega?" }),
  ).toBeVisible();
  await expect(
    page.getByRole("complementary", { name: "Resumo do pedido" }),
  ).toContainText("Heavy");
  let paymentRequests = 0;
  await page.route("**/api/payments/stripe", async (route) => {
    paymentRequests++;
    await route.fulfill({
      json: { url: "https://checkout.stripe.com/c/pay/browser-fixture" },
    });
  });
  await page.route("https://checkout.stripe.com/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<h1>Pagamento de teste</h1>",
    }),
  );
  await page
    .getByRole("button", { name: /Finalizar e pagar com cartão/ })
    .click();
  await expect(page).toHaveURL(
    "https://checkout.stripe.com/c/pay/browser-fixture",
  );
  expect(paymentRequests).toBe(1);
  const history = await page.request.get(
    "http://127.0.0.1:3048/api/reservations",
  );
  const { reservations } = await history.json();
  expect(reservations).toHaveLength(1);
  const status = await page.request.get(
    "http://127.0.0.1:3048/api/payments/status?reservationId=" +
      reservations[0].id,
  );
  expect((await status.json()).totalCents).toBe(12990);
  await page.goto("http://127.0.0.1:3048/conta?aba=orders", {
    waitUntil: "domcontentloaded",
  });
  await expect(page.locator(".reservation-history")).toContainText(
    reservations[0].id,
  );
  await expect(
    page.getByRole("link", { name: /Continuar pagamento/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Abrir sacola, 1 itens", exact: true }),
  ).toBeVisible();
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.locator(".reservation-history")).toContainText(
    reservations[0].id,
  );
  await expect(
    page.getByRole("button", { name: "Abrir sacola, 1 itens", exact: true }),
  ).toBeVisible();
  // Only the browser's provider response is simulated here; server confirmation is tested separately.
  const paidSession = await (
    await page.request.get("http://127.0.0.1:3048/api/auth/session")
  ).json();
  paidSession.reservations = paidSession.reservations.map(
    (order: { id: string }) =>
      order.id === reservations[0].id
        ? { ...order, status: "paid", paidAt: new Date().toISOString() }
        : order,
  );
  await page.route("**/api/auth/session", (route) =>
    route.fulfill({ json: paidSession }),
  );
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(
    page.getByRole("button", { name: "Abrir sacola, 0 itens", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".reservation-history")).toContainText(
    "Pagamento confirmado",
  );
  await page.goto("/produto/camiseta-heavy-oversized-boxy", {
    waitUntil: "domcontentloaded",
  });
  await page
    .locator(".visible-size-grid")
    .getByRole("button", { name: "M", exact: true })
    .click();
  await page.getByRole("button", { name: /Adicionar à sacola/ }).click();
  await page.getByRole("button", { name: "Fechar", exact: true }).click();
  await page.goto("/conta?aba=orders", { waitUntil: "domcontentloaded" });
  await expect(
    page.getByRole("button", { name: "Abrir sacola, 1 itens", exact: true }),
  ).toBeVisible();
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(
    page.getByRole("button", { name: "Abrir sacola, 1 itens", exact: true }),
  ).toBeVisible();
  paidSession.reservations = paidSession.reservations.map((order: {id: string}) => ({...order,status:"shipped",tracking:{carrier:"Correios",code:"AA123456789BR",shippedAt:new Date().toISOString()}}));
  await page.reload({waitUntil:"domcontentloaded"});
  await expect(page.getByLabel("Rastreamento da entrega")).toContainText("AA123456789BR");
  await expect(page.getByRole("link",{name:"Acompanhar nos Correios ↗"})).toHaveAttribute("href","https://rastreamento.correios.com.br/app/index.php");
});

test("SEO público e isolamento das áreas privadas", async ({
  page,
  request,
}) => {
  const response = await request.get("/robots.txt");
  expect(await response.text()).toContain("Disallow: /admin");
  const sitemap = await request.get("/sitemap.xml");
  expect(await sitemap.text()).toContain("/produto/");
  await page.goto("/produto/camiseta-heavy-oversized-boxy", {
    waitUntil: "domcontentloaded",
  });
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    /\/produto\/camiseta-heavy-oversized-boxy$/,
  );
  const data = await page
    .locator('script[type="application/ld+json"]')
    .textContent();
  expect(JSON.parse(data || "{}")["@type"]).toBe("Product");
});

test("cadastro pela interface retorna ao checkout e troca de senha permite novo acesso", async ({ page }, testInfo) => {
  page.setDefaultTimeout(15_000);
  const email = `signup-${testInfo.project.name}@example.invalid`;
  const password = "Cadastro-browser-2026!";
  const nextPassword = "Senha-nova-browser-2026!";
  const cpfDigits = (testInfo.project.name === "mobile" ? "263000002" : "263000001").split("").map(Number);
  for (let length = 9; length < 11; length++) {
    const remainder = cpfDigits.reduce((sum, digit, index) => sum + digit * (length + 1 - index), 0) % 11;
    cpfDigits.push(remainder < 2 ? 0 : 11 - remainder);
  }
  await page.route("https://viacep.com.br/ws/**", route => route.fulfill({ json: {
    cep: "01001-000", logradouro: "Praça da Sé", bairro: "Sé", localidade: "São Paulo", uf: "SP",
  } }));
  await page.goto("/produto/camiseta-heavy-oversized-boxy", { waitUntil: "domcontentloaded" });
  await page.locator(".visible-size-grid").getByRole("button", { name: "M", exact: true }).click();
  await page.getByRole("button", { name: /Adicionar à sacola/ }).click();
  await page.getByRole("link", { name: /Finalizar compra/ }).click();
  await page.getByRole("link", { name: "Criar minha conta ↗" }).click();
  await expect(page).toHaveURL(/\/conta\?continuar=checkout$/);
  const registration = page.locator(".registration-form");
  await registration.getByLabel("Nome completo", { exact: true }).fill("Cliente Cadastro Teste");
  await registration.getByLabel("E-mail", { exact: true }).fill(email);
  await registration.getByLabel("WhatsApp com DDD", { exact: true }).fill("11999999999");
  await registration.locator('input[name="cpf"]').fill(cpfDigits.join(""));
  await registration.getByRole("button", { name: "Continuar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Onde seu próximo capítulo chega?" })).toBeVisible();
  const postal = registration.locator('input[name="cep"]');
  await postal.fill("01001-000");
  await postal.press("Tab");
  await expect(page.getByLabel("Rua / Avenida", { exact: true })).toHaveValue("Praça da Sé");
  await page.getByLabel("Número (ou s/n)", { exact: true }).fill("1");
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page.getByLabel("Crie sua senha", { exact: true }).fill(password);
  await page.getByLabel("Confirme sua senha", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Criar minha conta", exact: true }).click();
  await expect(page).toHaveURL(/\/checkout$/);
  await expect(page.getByRole("complementary", { name: "Resumo do pedido" })).toContainText("Heavy");
  await expect(page.getByRole("heading", { name: "Onde seu universo chega?" })).toBeVisible();

  await page.goto("/conta?aba=security", { waitUntil: "domcontentloaded" });
  await page.getByText("Trocar minha senha", { exact: true }).click();
  await page.getByLabel("Senha atual", { exact: true }).fill("incorreta");
  await page.getByLabel("Nova senha", { exact: true }).fill(nextPassword);
  await page.getByLabel("Confirmar nova senha", { exact: true }).fill(nextPassword);
  await page.getByRole("button", { name: "Trocar senha e entrar novamente" }).click();
  await expect(page.locator(".customer-password").getByRole("alert")).toContainText("A senha atual não confere.");
  await page.getByLabel("Senha atual", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Trocar senha e entrar novamente" }).click();
  await expect(page).toHaveURL(/\/conta\?senha=alterada$/);
  await expect(page.getByText("Senha alterada. Entre novamente com a nova senha.", { exact: true })).toBeVisible();
  await page.getByLabel("Seu e-mail", { exact: true }).fill(email);
  await page.getByLabel("Sua senha", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Entrar na minha conta", exact: true }).click();
  await expect(page.locator(".login-form").getByRole("alert")).toContainText("E-mail ou senha incorretos.");
  await page.getByLabel("Sua senha", { exact: true }).fill(nextPassword);
  await page.getByRole("button", { name: "Entrar na minha conta", exact: true }).click();
  await expect(page.getByRole("tab", { name: "Segurança", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Abrir sacola, 1 itens", exact: true })).toBeVisible();
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.getByRole("tab", { name: "Segurança", exact: true })).toBeVisible();
});
