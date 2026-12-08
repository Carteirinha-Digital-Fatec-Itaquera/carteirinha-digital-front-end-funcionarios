import assert from "node:assert/strict";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { resolve, join } from "node:path";
import { randomBytes } from "node:crypto";
import { preview } from "vite";
import { chromium } from "playwright";
const reference = process.env.STUDENT_REFERENCE_DIR;
if (!reference)
  throw Error("STUDENT_REFERENCE_DIR required (read-only reference build)");
const output = resolve(
  process.env.PARITY_EVIDENCE_DIR || "test-results/card-profile-parity",
);
await mkdir(output, { recursive: true });
const employeeOrigin = "http://localhost:4307",
  studentOrigin = "http://localhost:4308",
  api = "http://localhost:3099";
const servers = [
  await preview({ preview: { port: 4307, strictPort: true } }),
  await preview({ root: reference, preview: { port: 4308, strictPort: true } }),
];
const fixture = JSON.parse(
  await readFile(
    new URL(
      "../docs/contracts/fixtures/employees.fixture.json",
      import.meta.url,
    ),
    "utf8",
  ),
).multipleAssignmentsWithExpiry;
const picture = await readFile(
  new URL("../public/perfil_default.png", import.meta.url),
);
const token = "fixture-" + randomBytes(24).toString("hex");
const fakeStudentToken = [
  "e30",
  Buffer.from(
    JSON.stringify({ sub: "FICTITIOUS", role: "student", exp: 4102444800 }),
  ).toString("base64url"),
  "fixture",
].join(".");
const profile = {
  ...fixture,
  name: "Marina de Souza",
  displayName: "Marina de Souza",
  socialName: null,
};
const photoId = profile.photo.approvedPhotoId;
const photoPath = "/funcionarios/me/fotos/" + photoId + "/conteudo";
const studentProfile = {
  name: profile.name,
  ra: "12345",
  course: "Docente",
  dueDate: "2027-12-31",
  birthDate: "1990-01-01",
  cpf: "Não informado",
  photo: studentOrigin + "/fixture-photo.png",
  photoStatus: "APPROVED",
  status: "Ativo",
  qrcode: "fixture",
  admission: "2020-1",
};
let browser;
const metrics = [];
const selector = (n) => '[class*="_' + n + '_"]';
const inspect = (page) =>
  page.evaluate(() => {
    const names = [
      "cardViewport",
      "cardFace",
      "frontBlock1",
      "frontBlock2",
      "photoFrame",
      "fatecLogoFront",
      "frontBlock3",
      "footerLogo",
      "backBlock1",
      "backHeader",
      "qrContainer",
      "backBlock2",
      "studentName",
    ];
    const out = {};
    for (const n of names) {
      const e = document.querySelector('[class*="_' + n + '_"]');
      if (!e) continue;
      const b = e.getBoundingClientRect(),
        s = getComputedStyle(e);
      out[n] = {
        x: b.x,
        y: b.y,
        width: b.width,
        height: b.height,
        color: s.color,
        background: s.backgroundColor,
        font: s.fontFamily,
        fontSize: s.fontSize,
        padding: s.padding,
        borderRadius: s.borderRadius,
        transform: s.transform,
      };
    }
    return out;
  });
async function contextFor(kind, width, state = {}) {
  const origin = kind === "student" ? studentOrigin : employeeOrigin;
  const c = await browser.newContext({
    viewport: { width, height: 900 },
    hasTouch: width < 640,
    isMobile: width < 640,
    serviceWorkers: "block",
  });
  await c.route("**/*", (r) =>
    new URL(r.request().url()).origin === origin ? r.continue() : r.abort(),
  );
  await c.route(origin + "/fixture-photo.png", (r) =>
    r.fulfill({ body: picture, contentType: "image/png" }),
  );
  await c.route(api + "/**", async (r) => {
    const p = new URL(r.request().url()).pathname;
    const headers = {
      "access-control-allow-origin": origin,
      "access-control-allow-headers": "authorization,content-type",
      "access-control-allow-methods": "GET,OPTIONS",
    };
    if (r.request().method() === "OPTIONS")
      return r.fulfill({ status: 204, headers });
    assert.equal(r.request().method(), "GET");
    if (state.revoked)
      return r.fulfill({
        status: 401,
        json: { code: "SESSION_REVOKED", message: "Sessão revogada" },
        headers,
      });
    const reply = (json) => r.fulfill({ json, headers });
    if (p.startsWith("/estudantes/encontrar-por-ra/"))
      return reply(studentProfile);
    const person = {
      ...profile,
      ...state.profile,
      photo: { ...profile.photo, ...state.photo },
    };
    if (p === "/funcionarios/me") return reply(person);
    if (p === photoPath) {
      state.photoCalls = (state.photoCalls || 0) + 1;
      assert.equal(r.request().headers().authorization, "Bearer " + token);
      if (state.photoError) return r.fulfill({ status: 503, headers });
      return r.fulfill({ body: picture, contentType: "image/png", headers });
    }
    if (p === "/funcionarios/me/carteirinha")
      return reply({
        ...person,
        institutionName: "Fatec Itaquera",
        activeAssignments: person.assignments,
        approvedPhotoId: state.photo?.approvedPhotoId === null ? null : photoId,
        approvedPhotoUrl:
          state.photo?.approvedPhotoId === null ? null : photoPath,
        verificationUrl: employeeOrigin + "/funcionarios/verificar/fixture",
        credential: { ...person.credential, ...state.credential },
      });
    if (p === "/support/tickets/me")
      return reply({ items: [], nextCursor: null });
    if (p === "/funcionarios/me/foto")
      return reply({
        approved:
          state.photo?.approvedPhotoId === null
            ? null
            : { id: photoId, contentUrl: photoPath, reviewStatus: "APPROVED" },
        pending: null,
        version: 1,
      });
    throw Error("Unexpected fixture endpoint " + p);
  });
  await c.addInitScript(
    ({ kind, token, fakeStudentToken }) => {
      if (kind === "student") {
        localStorage.setItem("token", fakeStudentToken);
        localStorage.setItem("mustChangePassword", "true");
      } else sessionStorage.setItem("carteirinha-funcionarios.session", token);
    },
    { kind, token, fakeStudentToken },
  );
  return c;
}
try {
  browser = await chromium.launch();
  for (const width of [320, 390, 768, 1440]) {
    const samples = {};
    for (const kind of ["student", "employee"]) {
      const c = await contextFor(kind, width);
      const page = await c.newPage();
      page.setDefaultTimeout(15000);
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(
        kind === "student"
          ? studentOrigin + "/DigitalStudentCard"
          : employeeOrigin + "/carteirinha",
      );
      await page.locator(selector("photoFrame") + " img").waitFor();
      await page.evaluate(() => document.fonts.ready);
      await page.waitForFunction(() =>
        Array.from(document.images)
          .filter((i) => i.closest('[class*="cardStage"]'))
          .every((i) => i.complete),
      );
      samples[kind] = await inspect(page);
      assert(
        await page.locator("body").evaluate((e) => e.scrollWidth <= innerWidth),
        "No page overflow",
      );
      await page.screenshot({
        path: join(output, kind + "-front-" + width + ".png"),
        fullPage: true,
        animations: "disabled",
      });
      const button = page.getByRole("button", {
        name: /Mostrar verso da carteirinha/,
      });
      if (width < 640) await button.tap();
      else {
        await button.focus();
        await page.keyboard.press("Enter");
      }
      await page.waitForTimeout(900);
      await page.screenshot({
        path: join(output, kind + "-back-" + width + ".png"),
        fullPage: true,
        animations: "disabled",
      });
      assert.equal(
        await page
          .locator(selector("qrContainer") + ' svg[width="70"]')
          .count(),
        1,
      );
      if (kind === "employee") {
        await page.getByRole("button", { name: /Mostrar frente/ }).focus();
        await page.keyboard.press("Space");
        await page.waitForTimeout(900);
        await page.getByRole("button", { name: /Mostrar verso/ }).waitFor();
      }
      assert.deepEqual(errors, []);
      if (kind === "employee") {
        await page.goto(employeeOrigin + "/meus-dados");
        await page.getByRole("heading", { name: "Dados pessoais" }).waitFor();
        await page
          .getByRole("button", { name: "Ampliar foto", exact: true })
          .locator('img[src^="blob:"]')
          .waitFor();
        const box = await page
          .getByRole("button", { name: "Ampliar foto", exact: true })
          .boundingBox();
        assert.equal(box.width, 112);
        assert.equal(box.height, 112);
        assert(
          await page
            .locator("body")
            .evaluate((e) => e.scrollWidth <= innerWidth),
        );
        await page.screenshot({
          path: join(output, "profile-" + width + ".png"),
          fullPage: true,
        });
      }
      await c.close();
    }
    metrics.push({ width, ...samples });
    await writeFile(
      join(output, "metrics.json"),
      JSON.stringify(metrics, null, 2),
    );
    for (const n of [
      "cardViewport",
      "cardFace",
      "frontBlock1",
      "frontBlock2",
      "photoFrame",
      "fatecLogoFront",
      "frontBlock3",
      "footerLogo",
      "backBlock1",
      "backHeader",
      "qrContainer",
      "backBlock2",
    ])
      for (const prop of ["x", "y", "width", "height"])
        assert(
          Math.abs(samples.student[n][prop] - samples.employee[n][prop]) < 2,
          n +
            " " +
            prop +
            " parity " +
            width +
            ": " +
            samples.student[n][prop] +
            " vs " +
            samples.employee[n][prop],
        );
    assert.equal(samples.student.frontBlock2.background,'rgb(186, 26, 26)');
    assert.equal(samples.employee.frontBlock2.background,'rgb(0, 92, 109)','Employee card preserves its original petroleum blue');
    assert.equal(samples.employee.backBlock1.background,'rgb(0, 92, 109)');
  }
  for (const mode of [
    "approved",
    "pending",
    "rejected",
    "missing",
    "rejected-replacement",
    "error",
    "expired",
    "renewed",
    "absent",
  ]) {
    const state = {};
    if (["pending", "rejected", "missing"].includes(mode))
      state.photo = {
        approvedPhotoId: null,
        pendingPhotoId: mode === "pending" ? "pending" : null,
        reviewStatus:
          mode === "pending"
            ? "PENDING"
            : mode === "rejected"
              ? "REJECTED"
              : null,
      };
    if (mode === "rejected-replacement")
      state.photo = { reviewStatus: "REJECTED", pendingPhotoId: null };
    if (["pending", "rejected", "missing"].includes(mode))
      state.credential = {
        valid: false,
        reasonCode:
          mode === "pending"
            ? "PHOTO_PENDING"
            : mode === "rejected"
              ? "PHOTO_REJECTED"
              : "PHOTO_MISSING",
      };
    if (mode === "error") state.photoError = true;
    if (mode === "expired")
      state.credential = {
        valid: false,
        reasonCode: "NO_ACTIVE_ASSIGNMENT",
        validUntil: null,
      };
    if (mode === "absent")
      state.profile = {
        registrationNumber: null,
        admissionDate: null,
        rg: null,
        activeAssignments: [],
      };
    const c = await contextFor("employee", 390, state);
    const page = await c.newPage();
    page.setDefaultTimeout(15000);
    await page.goto(employeeOrigin + "/meus-dados");
    await page.getByRole("heading", { name: "Dados pessoais" }).waitFor();
    if (["approved", "renewed", "expired"].includes(mode)) {
      await page
        .getByRole("button", { name: "Ampliar foto", exact: true })
        .locator('img[src^="blob:"]')
        .waitFor();
      await page
        .getByRole("button", { name: "Ampliar foto", exact: true })
        .click();
      await page.getByRole("dialog").waitFor();
      await page.keyboard.press("Escape");
      assert.equal(await page.getByRole("dialog").count(), 0);
    }
    if (["pending", "rejected", "missing"].includes(mode))
      assert.equal(state.photoCalls || 0, 0);
    await page.screenshot({
      path: join(output, "profile-" + mode + ".png"),
      fullPage: true,
    });
    await page
      .getByRole("link", { name: "Voltar ao menu", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Carteirinha", exact: true })
      .click();
    await page.locator(selector("photoFrame")).waitFor();
    if (["expired", "pending", "rejected", "missing"].includes(mode)) {
      await page.getByRole("button", { name: /Mostrar verso/ }).click();
      await page.waitForTimeout(850);
      assert.equal(await page.getByTitle("QR Code da carteirinha").count(), 0);
    }
    if (mode === "approved") {
      assert.equal(
        state.photoCalls,
        1,
        "Profile/home/card share one private photo request",
      );
      await page
        .getByRole("button", { name: "Voltar ao menu", exact: true })
        .click();
      await page
        .getByRole("button", { name: "Meu Perfil", exact: true })
        .click();
      await page.getByRole("heading", { name: "Dados pessoais" }).waitFor();
      state.profile = {
        displayName: "Outra Pessoa Fictícia",
        accountId: "other-account",
      };
      state.photo = {
        approvedPhotoId: null,
        pendingPhotoId: null,
        reviewStatus: null,
      };
      await page.evaluate(() => {
        sessionStorage.setItem(
          "carteirinha-funcionarios.session",
          "fixture-new-session",
        );
        window.dispatchEvent(new Event("carteirinha-funcionarios.session"));
      });
      await page
        .getByRole("heading", { name: "Outra Pessoa Fictícia", exact: true })
        .waitFor();
      assert.equal(
        await page.locator('img[src^="blob:"]').count(),
        0,
        "Old photo removed on session change",
      );
      state.revoked = true;
      await page.evaluate(() => window.dispatchEvent(new Event("focus")));
      await page.waitForURL("**/login");
    }
    await c.close();
  }
  await writeFile(
    join(output, "metrics.json"),
    JSON.stringify(metrics, null, 2),
  );
  console.log(
    "Parity: 4 widths x student/employee x front/back; profile states, photo privacy, keyboard/touch and QR passed.",
  );
} finally {
  await browser?.close();
  for (const s of servers) await new Promise((r) => s.httpServer.close(r));
}
