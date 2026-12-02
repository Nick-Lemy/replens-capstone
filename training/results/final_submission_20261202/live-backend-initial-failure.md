# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: live-backend.spec.ts >> live API journey reads current routes and handles an undecodable uploaded clip
- Location: tests/browser/live-backend.spec.ts:5:1

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText(/Analysis could not finish|could not finish|video|decode/i)
Expected: visible
Error: strict mode violation: getByText(/Analysis could not finish|could not finish|video|decode/i) resolved to 2 elements:
    1) <div class="flex-1">Your browser cannot preview this format. The anal…</div> aka getByText('Your browser cannot preview')
    2) <p class="text-sm font-medium">Sending your video</p> aka getByText('Sending your video')

Call log:
  - Expect "toBeVisible" getByText(/Analysis could not finish|could not finish|video|decode/i) with timeout 30000ms
  - waiting for getByText(/Analysis could not finish|could not finish|video|decode/i)

```

# Page snapshot

```yaml
- generic [ref=e3]:
  - banner [ref=e4]:
    - generic [ref=e5]:
      - button "RepLens home" [ref=e6] [cursor=pointer]:
        - generic [ref=e7]: RepLens.
      - generic [ref=e9]:
        - button "Predict" [ref=e10] [cursor=pointer]
        - button "History" [ref=e11] [cursor=pointer]
        - button "Info" [ref=e12] [cursor=pointer]
        - button "Account" [ref=e13] [cursor=pointer]
      - button "Switch to light mode" [ref=e15] [cursor=pointer]
  - main [ref=e22]:
    - generic [ref=e23]:
      - heading "Estimate reps remaining." [level=1] [ref=e24]
      - button "Choose a curl video" [disabled] [ref=e25]
      - generic [ref=e32]:
        - paragraph [ref=e33]: browser-smoke.mp4
        - paragraph [ref=e34]: 0.0 MB
      - status [ref=e35]:
        - generic [ref=e38]: Your browser cannot preview this format. The analyzer may still decode it; an H.264 MP4 is the most compatible option.
        - button "Dismiss message" [ref=e39] [cursor=pointer]
      - generic [ref=e43]:
        - generic [ref=e44]:
          - generic [ref=e45]:
            - paragraph [ref=e46]: Removing audio
            - paragraph [ref=e47]: You can keep this screen open while we work.
          - generic [ref=e48]: 1%
        - progressbar "Analysis progress" [ref=e49]
        - button "Cancel analysis" [ref=e51] [cursor=pointer]
    - button "Privacy Policy" [ref=e53] [cursor=pointer]
```

# Test source

```ts
  1  | import { test, expect } from "@playwright/test";
  2  |
  3  | const enabled = process.env.PLAYWRIGHT_LIVE_API === "1";
  4  |
  5  | test("live API journey reads current routes and handles an undecodable uploaded clip", async ({ page }) => {
  6  |   test.skip(!enabled, "run with PLAYWRIGHT_LIVE_API=1 and API_PROXY_TARGET pointed at a disposable local uvicorn");
  7  |   await page.goto("/");
  8  |   await expect(page.getByRole("heading", { name: /estimate reps remaining/i })).toBeVisible();
  9  |   await expect(page.getByText("Upload your curl set")).toBeVisible();
  10 |   await page.getByLabel("Choose a curl video").setInputFiles({
  11 |     name: "browser-smoke.mp4",
  12 |     mimeType: "video/mp4",
  13 |     buffer: Buffer.from("synthetic undecodable browser smoke file"),
  14 |   });
  15 |   await expect(page.getByRole("button", { name: "Analyze set" })).toBeEnabled({ timeout: 10_000 });
  16 |   await page.getByRole("button", { name: "Analyze set" }).click();
> 17 |   await expect(page.getByText(/Analysis could not finish|could not finish|video|decode/i)).toBeVisible({ timeout: 30_000 });
     |                                                                                            ^ Error: expect(locator).toBeVisible() failed
  18 |   await expect(page.getByRole("button", { name: "Analyze set" })).toBeVisible();
  19 | });
  20 |
  21 | const privateClipPath = process.env.PLAYWRIGHT_REAL_CLIP;
  22 |
  23 | test.describe("opt-in local research clip", () => {
  24 |   test("uploads a local clip through the real API and reaches results", async ({ page }) => {
  25 |     test.skip(!enabled || !privateClipPath, "set PLAYWRIGHT_LIVE_API=1 and PLAYWRIGHT_REAL_CLIP to a local clip; the clip is not copied into the worktree");
  26 |     test.setTimeout(300_000);
  27 |     await page.goto("/");
  28 |     await page.getByLabel("Choose a curl video").setInputFiles(privateClipPath!);
  29 |     const [completed] = await Promise.all([
  30 |       page.waitForResponse(async (response) => {
  31 |         if (
  32 |           response.request().method() !== "GET" ||
  33 |           !/\/api\/analyses\/[^/]+$/.test(new URL(response.url()).pathname) ||
  34 |           !response.ok()
  35 |         ) return false;
  36 |         return (await response.json()).state === "completed";
  37 |       }, { timeout: 280_000 }),
  38 |       page.getByRole("button", { name: "Analyze set" }).click(),
  39 |     ]);
  40 |     await expect(page.getByRole("heading", { name: /your set review/i })).toBeVisible({ timeout: 280_000 });
  41 |     await expect(page.getByRole("heading", { name: "Explore each rep" })).toBeVisible();
  42 |     const { result } = await completed.json();
  43 |     expect(result.model_choice).toBe("speed_shaking");
  44 |     expect(result.model.family).toBe("ridge_speed_transverse");
  45 |     expect(result.rep_count).toBeGreaterThan(0);
  46 |     expect(result.reps).toHaveLength(result.rep_count);
  47 |     for (const rep of result.reps) {
  48 |       if (rep.rep < 4) {
  49 |         expect(rep.rir).toBeNull();
  50 |         expect(rep.prediction_status).toBe("building_history");
  51 |       } else if (rep.rir === null) {
  52 |         expect(rep.prediction_status).toBe("unavailable");
  53 |       } else {
  54 |         expect(Number.isFinite(rep.rir)).toBe(true);
  55 |         expect(rep.prediction_status).toBe("available");
  56 |       }
  57 |     }
  58 |   });
  59 | });
  60 |
```
