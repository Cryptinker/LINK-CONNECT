import { test, expect, request } from "@playwright/test";
const base = "http://127.0.0.1:3100";
test("API lifecycle, role and ownership enforcement", async () => {
  const admin = await request.newContext({
      baseURL: base,
      extraHTTPHeaders: { Origin: base },
    }),
    customer = await request.newContext({
      baseURL: base,
      extraHTTPHeaders: { Origin: base },
    }),
    recipient = await request.newContext({
      baseURL: base,
      extraHTTPHeaders: { Origin: base },
    }),
    publicVisitor = await request.newContext({
      baseURL: base,
      extraHTTPHeaders: { Origin: base },
    });
  const post = (
    ctx: typeof admin,
    action: string,
    data: Record<string, unknown> = {},
  ) => ctx.post("/api/link", { data: { action, ...data } });
  expect(
    (
      await post(admin, "login", {
        email: "admin@demo.otherkind.local",
        password: "LinkDemo2026!",
      })
    ).ok(),
  ).toBeTruthy();
  expect(
    (
      await post(customer, "login", {
        email: "jordan@demo.otherkind.local",
        password: "LinkDemo2026!",
      })
    ).ok(),
  ).toBeTruthy();
  expect(
    (
      await post(recipient, "signup", {
        name: "Recipient",
        email: "recipient@example.com",
        password: "Password123!",
      })
    ).ok(),
  ).toBeTruthy();
  expect(
    (
      await post(customer, "createBatch", {
        name: "no",
        product: "LINK Key",
        count: 1,
      })
    ).ok(),
  ).toBeFalsy();
  const created = await post(admin, "createBatch", {
    name: "E2E batch",
    product: "LINK Key",
    count: 2,
  });
  expect(created.ok()).toBeTruthy();
  const batch = await created.json();
  expect(batch.rows).toHaveLength(2);
  const row = batch.rows[0];
  const replaced = await post(admin, "replaceActivation", {id:batch.rows[1].id,confirm:true});
  expect(replaced.ok()).toBeTruthy();
  const replacement = (await replaced.json()).row;
  expect(replacement.activation).not.toBe(batch.rows[1].activation);
  expect((await post(customer, "activate", {code:batch.rows[1].activation,nickname:"Old code",mode:"Identity"})).ok()).toBeFalsy();
  expect(row.url).toContain(row.publicId);
  expect(row.url).not.toContain(row.activation);
  const inventory = await (await admin.get("/api/link")).json();
  expect(JSON.stringify(inventory)).not.toContain(row.activation);
  expect(
    await (await post(publicVisitor, "tap", { publicId: row.publicId })).json(),
  ).toMatchObject({ status: "unactivated" });
  const a = await post(customer, "activate", {
    code: row.activation,
    nickname: "E2E key",
    mode: "Identity",
  });
  expect(a.ok()).toBeTruthy();
  const d = (await a.json()).device;
  expect(
    (
      await post(recipient, "activate", {
        code: row.activation,
        nickname: "Stolen",
        mode: "Identity",
      })
    ).ok(),
  ).toBeFalsy();
  const save = {
    id: d.id,
    nickname: "E2E key",
    mode: "Recovery",
    enabled: true,
    config: { ...d.config, instructions: "Return to reception" },
  };
  expect((await post(recipient, "saveDevice", save)).ok()).toBeFalsy();
  expect((await post(customer, "saveDevice", save)).ok()).toBeTruthy();
  expect(
    await (await post(publicVisitor, "tap", { publicId: row.publicId })).json(),
  ).toMatchObject({ status: "active", mode: "Recovery" });
  expect(
    (
      await post(publicVisitor, "recovery", {
        publicId: row.publicId,
        message: "Found this",
        contact: "contact optional",
        location: "",
      })
    ).ok(),
  ).toBeTruthy();
  const inbox = await (await customer.get("/api/link")).json();
  expect(
    inbox.notifications.some(
      (n: { message: string }) => n.message === "Found this",
    ),
  ).toBeTruthy();
  expect(
    (
      await post(customer, "saveDevice", {
        ...save,
        mode: "Custom URL",
        config: { ...d.config, destination: "https://example.com" },
      })
    ).ok(),
  ).toBeTruthy();
  expect(
    (
      await post(customer, "lost", {
        id: d.id,
        lost: true,
        instructions: "Lost",
      })
    ).ok(),
  ).toBeTruthy();
  expect(
    await (await post(publicVisitor, "tap", { publicId: row.publicId })).json(),
  ).toMatchObject({ mode: "Recovery", lost: true });
  expect(
    (
      await post(customer, "lost", { id: d.id, lost: false, instructions: "" })
    ).ok(),
  ).toBeTruthy();
  expect(
    await (await post(publicVisitor, "tap", { publicId: row.publicId })).json(),
  ).toMatchObject({ mode: "Custom URL", lost: false });
  expect((await post(admin,"disable",{id:d.id,enabled:false})).ok()).toBeTruthy();
  expect(await (await post(publicVisitor,"tap",{publicId:row.publicId})).json()).toMatchObject({status:"disabled"});
  expect((await post(admin,"disable",{id:d.id,enabled:true})).ok()).toBeTruthy();
  const transfer = await (
    await post(customer, "transfer", { id: d.id })
  ).json();
  expect(
    (
      await post(recipient, "redeemTransfer", {
        code: transfer.code,
        confirm: true,
      })
    ).ok(),
  ).toBeTruthy();
  expect((await post(customer, "saveDevice", save)).ok()).toBeFalsy();
  const mine = await (await recipient.get("/api/link")).json();
  expect(mine.devices[0].publicId).toBe(row.publicId);
  expect(mine.devices[0].enabled).toBe(false);
  expect(mine.devices[0].config.destination).toBe("");
  for (const ctx of [admin, customer, recipient, publicVisitor])
    await ctx.dispose();
});
test("customer desktop/mobile UI, device preview, QR and accessible keyboard navigation", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "One tap. Endless ways to connect." }),
  ).toBeVisible();
  await page.goto("/sign-in");
  await page
    .getByRole("button", { name: "Try demo customer", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Welcome back, Jordan." }),
  ).toBeVisible();
  await page.screenshot({ path: "test-results/desktop.png", fullPage: true });
  await page.getByRole("link", { name: "Everyday keys" }).click();
  await expect(
    page.getByRole("heading", { name: "Everyday keys", level: 1 }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Permanent URL" }).click();
  await expect(
    page.getByAltText("QR code for permanent LINK URL"),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Download QR" })).toBeVisible();
  await page
    .getByRole("textbox", { name:"Instructions", exact: true })
    .fill("Browser UI test instructions");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("status")).toContainText("Changes saved");
  const tapPath = await page
    .getByRole("link", { name: "Simulate tap" })
    .getAttribute("href");
  expect(tapPath).toBeTruthy();
  await page.goto(tapPath!);
  await expect(page.getByText("Browser UI test instructions")).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/app");
  await expect(
    page.getByRole("navigation", { name: "Mobile navigation" }),
  ).toBeVisible();
  await page
    .getByRole("navigation", { name: "Mobile navigation" })
    .getByRole("link", { name: "Activity" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Activity", exact: true }),
  ).toBeVisible();
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => document.activeElement?.tagName)).not.toBe(
    "BODY",
  );
  await page.screenshot({ path: "test-results/mobile.png", fullPage: true });
});
test("manufacturing UI creates printable one-time credentials", async ({
  page,
}) => {
  await page.goto("/sign-in");
  await page
    .getByRole("button", { name: "Try demo manufacturing admin" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Manufacturing overview" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Create batch" }).click();
  await page.getByRole("button", { name: "Generate 1 LINK device" }).click();
  await expect(
    page.getByRole("heading", { name: "New activation credentials" }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Export CSV" })).toBeVisible();
  await expect(
    page.getByAltText("QR code for permanent LINK URL"),
  ).toBeVisible();
});
