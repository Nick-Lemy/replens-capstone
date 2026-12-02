import { test, expect } from "@playwright/test";
import { installUiFixtures } from "./fixtures";

test("live camera explains provisional feedback and its counter handles slowing and lost tracking", async ({ page }) => {
  await installUiFixtures(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Open live camera" }).click();
  await expect(page.getByText("Live count and pace are provisional.")).toBeVisible();

  const states = await page.evaluate(async () => {
    const modulePath = "/src/features/live/repCounter.ts";
    const { LiveRepCounter } = await import(modulePath);
    const counter = new LiveRepCounter();
    const points = (curled: boolean) => {
      const landmarks = Array.from({ length: 33 }, () => ({ x: 0, y: 0, z: 0, visibility: 1 }));
      for (const [shoulder, elbow, wrist, x] of [[11, 13, 15, 0.3], [12, 14, 16, 0.7]]) {
        landmarks[shoulder] = { x, y: 0.2, z: 0, visibility: 1 };
        landmarks[elbow] = { x, y: 0.4, z: 0, visibility: 1 };
        landmarks[wrist] = { x: curled ? x + 0.1 : x, y: curled ? 0.3 : 0.6, z: 0, visibility: 1 };
      }
      return landmarks;
    };
    let time = 0;
    const initial = counter.update(points(false), time);
    const completed = [];
    for (const duration of [1000, 1000, 1000, 1600, 1600]) {
      counter.update(points(true), time + duration / 2);
      time += duration;
      completed.push(counter.update(points(false), time));
    }
    const lost = counter.update(undefined, time + 1000);
    const recovered = counter.update(points(false), time + 1100);
    return { initial, completed, lost, recovered };
  });

  expect(states.initial).toMatchObject({ count: 0, tracking: true, movement: "building" });
  expect(states.completed.map((state) => state.count)).toEqual([1, 2, 3, 4, 5]);
  expect(states.completed[4]).toMatchObject({ tracking: true, movement: "slowing" });
  expect(states.lost).toMatchObject({ count: 5, tracking: false, movement: "unavailable" });
  expect(states.recovered).toMatchObject({ count: 5, tracking: true });
});
