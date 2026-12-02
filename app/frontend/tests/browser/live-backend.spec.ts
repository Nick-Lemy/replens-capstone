import { test, expect } from "@playwright/test";

const enabled = process.env.PLAYWRIGHT_LIVE_API === "1";

test("live API journey reads current routes and handles an undecodable uploaded clip", async ({ page }) => {
  test.skip(!enabled, "run with PLAYWRIGHT_LIVE_API=1 and API_PROXY_TARGET pointed at a disposable local uvicorn");
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /estimate reps remaining/i })).toBeVisible();
  await expect(page.getByText("Upload your curl set")).toBeVisible();
  await page.getByLabel("Choose a curl video").setInputFiles({
    name: "browser-smoke.mp4",
    mimeType: "video/mp4",
    buffer: Buffer.from("synthetic undecodable browser smoke file"),
  });
  await expect(page.getByRole("button", { name: "Analyze set" })).toBeEnabled({ timeout: 10_000 });
  await page.getByRole("button", { name: "Analyze set" }).click();
  await expect(page.getByRole("status").filter({
    hasText: "Analysis could not finish. Please try a shorter, clearer video.",
  })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole("button", { name: "Analyze set" })).toBeEnabled();
});

const privateClipPath = process.env.PLAYWRIGHT_REAL_CLIP;

test.describe("opt-in local research clip", () => {
  test("uploads a local clip through the real API and reaches results", async ({ page }) => {
    test.skip(!enabled || !privateClipPath, "set PLAYWRIGHT_LIVE_API=1 and PLAYWRIGHT_REAL_CLIP to a local clip; the clip is not copied into the worktree");
    test.setTimeout(300_000);
    await page.goto("/");
    await page.getByLabel("Choose a curl video").setInputFiles(privateClipPath!);
    const [completed] = await Promise.all([
      page.waitForResponse(async (response) => {
        if (
          response.request().method() !== "GET" ||
          !/\/api\/analyses\/[^/]+$/.test(new URL(response.url()).pathname) ||
          !response.ok()
        ) return false;
        return (await response.json()).state === "completed";
      }, { timeout: 280_000 }),
      page.getByRole("button", { name: "Analyze set" }).click(),
    ]);
    await expect(page.getByRole("heading", { name: /your set review/i })).toBeVisible({ timeout: 280_000 });
    await expect(page.getByRole("heading", { name: "Explore each rep" })).toBeVisible();
    const { result } = await completed.json();
    expect(result.model_choice).toBe("speed_shaking");
    expect(result.model.family).toBe("ridge_speed_transverse");
    expect(result.rep_count).toBeGreaterThan(0);
    expect(result.reps).toHaveLength(result.rep_count);
    for (const rep of result.reps) {
      if (rep.rep < 4) {
        expect(rep.rir).toBeNull();
        expect(rep.prediction_status).toBe("building_history");
      } else if (rep.rir === null) {
        expect(rep.prediction_status).toBe("unavailable");
      } else {
        expect(Number.isFinite(rep.rir)).toBe(true);
        expect(rep.prediction_status).toBe("available");
      }
    }
  });
});
