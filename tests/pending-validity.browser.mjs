import assert from "node:assert/strict";
import { readFile, mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { randomUUID } from "node:crypto";
import { preview } from "vite";
import { chromium } from "playwright";
const base = "http://localhost:4314",
  api = "http://localhost:3099";
const fixture = JSON.parse(
  await readFile(
    new URL(
      "../docs/contracts/fixtures/employees.fixture.json",
      import.meta.url,
    ),
    "utf8",
  ),
);
const profile = structuredClone(fixture.withoutRegistration);
Object.assign(profile, {
  name: "Pessoa Fictícia Validade Pendente",
  displayName: "Pessoa Fictícia Validade Pendente",
  registrationNumber: "00123",
});
Object.assign(profile.assignments[0], {
  contractType: "DETERMINADO",
  validityPending: true,
  effectiveStatus: "PENDING_EXTENSION",
  startsOn: "2024-02-01",
});
Object.assign(profile.credential, {
  valid: false,
  validityKind: "PENDING_EXTENSION",
  validUntil: null,
  reasonCode: "NO_ACTIVE_ASSIGNMENT",
});
const token = "synthetic-pending-" + randomUUID();
const output = resolve(
  process.env.PENDING_EVIDENCE_DIR || "docs/evidencias/validade-pendente",
);
await mkdir(output, { recursive: true });
const server = await preview({ preview: { port: 4314, strictPort: true } });
let browser;
try {
  browser = await chromium.launch();
  for (const width of [320, 390, 768, 1440]) {
    const context = await browser.newContext({
      viewport: { width, height: 940 },
      serviceWorkers: "block",
    });
    await context.addInitScript(
      (value) =>
        sessionStorage.setItem("carteirinha-funcionarios.session", value),
      token,
    );
    await context.route("**/*", (route) =>
      new URL(route.request().url()).origin === base
        ? route.continue()
        : route.abort(),
    );
    await context.route(api + "/**", (route) => {
      const p = new URL(route.request().url()).pathname;
      const reply = (json) =>
        route.fulfill({
          json,
          headers: { "access-control-allow-origin": base },
        });
      if (route.request().method() === "OPTIONS")
        return route.fulfill({
          status: 204,
          headers: {
            "access-control-allow-origin": base,
            "access-control-allow-headers": "authorization,content-type",
          },
        });
      assert.equal(route.request().method(), "GET");
      if (p === "/funcionarios/me") return reply(profile);
      if (p === "/funcionarios/me/carteirinha")
        return reply({
          ...profile,
          institutionName: "Fatec Itaquera — Professor Miguel Reale",
          activeAssignments: [],
          approvedPhotoUrl: null,
          verificationUrl: base + "/funcionarios/verificar/ficticio",
        });
      if (p === "/funcionarios/me/foto")
        return reply({
          approved: null,
          pending: null,
          latestAttempt: null,
          version: 1,
        });
      if (p === "/support/tickets/me")
        return reply({ items: [], nextCursor: null });
      throw new Error("Endpoint inesperado " + p);
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(base + "/carteirinha");
    await page
      .getByRole("article", { name: "Frente da carteirinha", exact: true })
      .waitFor();
    await page.getByRole("button", { name: /Mostrar.*carteirinha/ }).click();
    const back = page.getByRole("article", {
      name: "Verso da carteirinha",
      exact: true,
    });
    await back.waitFor();
    await back.getByText("Pendente prorrogação", { exact: true }).waitFor();
    await back.getByText("QR indisponível", { exact: true }).waitFor();
    assert.equal(
      await page
        .locator("svg title")
        .filter({ hasText: "QR Code da carteirinha" })
        .count(),
      0,
    );
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    await page.screenshot({
      path: join(output, "carteirinha-pendente-" + width + ".png"),
      fullPage: true,
      animations: "disabled",
    });
    await page.goto(base + "/meus-dados");
    await page
      .getByRole("heading", { name: "Meu Perfil", exact: true })
      .waitFor();
    await page
      .getByText("Pendente prorrogação", { exact: true })
      .first()
      .waitFor();
    await page.screenshot({
      path: join(output, "perfil-pendente-" + width + ".png"),
      fullPage: true,
    });
    assert.deepEqual(errors, []);
    await context.close();
    console.log(
      "Validade pendente/QR bloqueado e perfil " +
        width +
        ": PASS (API simulada)",
    );
  }
} finally {
  await browser?.close();
  await new Promise((resolve) => server.httpServer.close(resolve));
}
