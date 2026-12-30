import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { scenes } from '../src/scenes';

const WIDE = { width: 1440, height: 840 };
const PHONE = { width: 390, height: 844 };
const SHAPES = [
  ['wide', WIDE],
  ['phone', PHONE],
] as const;
/** Pixels two labels may share before they count as running into each other. */
const TOUCH = 3;

/** Fails the test on any error the page throws. */
function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  return errors;
}

async function open(page: Page, address: string) {
  await page.goto(address);
  await expect(page.locator('.scene-name')).toBeVisible();
  await expect(page.locator('.pin').first()).toBeAttached();
  // Labels arrive over several frames, and drawing in software is slow. Wait until they have all arrived and stopped moving.
  const picture = () => page.locator('.pin').evaluateAll((pins) => pins.map((pin) => `${pin.textContent}${(pin as HTMLElement).style.cssText}`).join());
  await expect
    .poll(async () => {
      const before = await picture();
      await page.waitForTimeout(400);
      return before === (await picture()) && !/undefined/.test(before);
    }, { timeout: 20_000 })
    .toBe(true);
}

const step = (page: Page) => page.locator('.dots [aria-current="step"]').getAttribute('aria-label');
const play = (page: Page) => page.locator('.transport .main');

for (const [shape, viewport] of SHAPES) {
  for (const scene of scenes) {
    test(`scene ${scene.number} shows every step clearly, ${shape}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      const errors = watchErrors(page);
      for (const [index, { id, at }] of scene.steps.entries()) {
        await open(page, `?scene=${scene.number}&t=${at + 0.1}&low=1`);
        await page.screenshot({ path: `test-results/pictures/${shape}-${String(scene.number).padStart(2, '0')}-${index + 1}-${id}.png` });
        const labels = await page.locator('.pin').evaluateAll((pins) =>
          pins
            .filter((pin) => Number((pin as HTMLElement).style.opacity) > 0.5 && pin.textContent)
            .map((pin) => {
              const { left, right, top, bottom } = pin.getBoundingClientRect();
              return { text: pin.textContent!, left, right, top, bottom };
            })
            .filter(({ left, right }) => right > left),
        );
        const dock = (await page.locator('.scene-name').boundingBox())!;
        const bar = (await page.locator('.top').boundingBox())!;
        for (const label of labels) {
          const where = `${id}: "${label.text}"`;
          expect(label.left, `${where} runs off the left`).toBeGreaterThanOrEqual(-1);
          expect(label.right, `${where} runs off the right`).toBeLessThanOrEqual(viewport.width + 1);
          expect(label.top, `${where} is behind the top bar`).toBeGreaterThanOrEqual(bar.y + bar.height - 8);
          expect(label.bottom, `${where} is behind the caption`).toBeLessThanOrEqual(dock.y + 4);
        }
        for (const [k, a] of labels.entries()) {
          for (const b of labels.slice(k + 1)) {
            const across = Math.min(a.right, b.right) - Math.max(a.left, b.left);
            const down = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
            expect(across > TOUCH && down > TOUCH, `${id}: "${a.text}" runs into "${b.text}"`).toBe(false);
          }
        }
      }
      expect(errors).toEqual([]);
    });
  }
}

test.describe('keyboard', () => {
  test('space pauses after a scene number is clicked', async ({ page }) => {
    await open(page, '?scene=1&low=1');
    await page.getByRole('button', { name: /^Scene 4:/ }).click();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => step(page)).toBe('Step 2 of 3');
    await page.keyboard.press(' ');
    await expect(play(page)).toHaveText('Play');
    expect(await step(page)).toBe('Step 2 of 3');
  });

  test('space still presses a button reached with the keyboard', async ({ page }) => {
    await open(page, '?scene=1&low=1');
    await page.getByRole('button', { name: /^Scene 4:/ }).focus();
    await page.keyboard.press(' ');
    await expect(page.locator('.scene-name')).toContainText('Scene 4 of 14');
    await expect(play(page)).toHaveText('Pause');
  });

  test("the browser's own shortcuts do not move the story", async ({ page }) => {
    await open(page, '?scene=5&t=12&low=1');
    for (const keys of ['Control+ArrowRight', 'Shift+ArrowRight', 'Alt+ArrowRight']) await page.keyboard.press(keys);
    expect(await step(page)).toBe('Step 2 of 3');
  });
});

test.describe('address', () => {
  for (const [address, scene] of [
    ['?scene=99&low=1', 14],
    ['?scene=0&low=1', 1],
    ['?scene=abc&low=1', 1],
  ] as const) {
    test(`${address} opens scene ${scene}`, async ({ page }) => {
      await open(page, address);
      await expect(page.locator('.scene-name')).toContainText(`Scene ${scene} of 14`);
    });
  }

  test('follows the effects setting both ways', async ({ page }) => {
    await open(page, '?scene=4&t=12&low=1');
    await page.getByRole('button', { name: 'Options' }).click();
    const low = page.getByLabel(/Low effects/);
    await low.uncheck();
    await expect(page).not.toHaveURL(/low=1/);
    await low.check();
    await expect(page).toHaveURL(/low=1/);
    await page.reload();
    await page.getByRole('button', { name: 'Options' }).click();
    await expect(page.getByLabel(/Low effects/)).toBeChecked();
  });
});

test('reduced motion plays nothing by itself', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, '?scene=1&low=1');
  await expect(play(page)).toHaveText('Play');
});

test('pausing after each step stops at its end', async ({ page }) => {
  await open(page, '?scene=1&low=1');
  await page.getByRole('button', { name: 'Options' }).click();
  await page.getByLabel('Pause after each step').check();
  await expect(play(page)).toHaveText('Play', { timeout: 60_000 });
  expect(await step(page)).toBe('Step 1 of 3');
});

test('the text version opens at the scene being watched', async ({ page }) => {
  await open(page, '?scene=6&low=1');
  await page.getByRole('link', { name: 'Read as text' }).click();
  await expect(page.locator('#scene-6 h2')).toBeInViewport();
});

test('a phone picks scenes by name', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await open(page, '?scene=1&low=1');
  await page.getByRole('button', { name: /Choose a scene/ }).click();
  await page.getByRole('button', { name: /Materiality/ }).click();
  await expect(page.locator('.scene-name')).toContainText('Scene 8 of 14');
});

test('opening the technical panel on a phone pauses the story', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await open(page, '?scene=1&low=1');
  await page.locator('.dock .tech-head').click();
  await expect(play(page)).toHaveText('Play');
});

test('the front page and the text version do without the 3D code', async ({ page }) => {
  const scripts: string[] = [];
  page.on('request', (request) => request.resourceType() === 'script' && scripts.push(request.url()));
  for (const address of ['./', '?text=1']) {
    await page.goto(address);
    await expect(page.locator('h1')).toBeVisible();
  }
  expect(scripts.filter((url) => /Player|Line|Pin/.test(url))).toEqual([]);
});

test('says so when the 3D code does not load, and shows the text instead', async ({ page }) => {
  await page.route(/assets\/Player/, (route) => route.abort());
  await page.goto('?scene=3');
  await expect(page.getByRole('alert')).toContainText('did not load');
});

for (const [shape, viewport] of SHAPES) {
  test(`every control is big enough to tap, ${shape}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await open(page, '?scene=9&t=1&low=1');
    for (const button of await page.locator('button:visible').all()) {
      const box = (await button.boundingBox())!;
      expect(Math.min(box.width, box.height), (await button.getAttribute('aria-label')) ?? (await button.innerText())).toBeGreaterThanOrEqual(24);
    }
  });

  for (const [name, address] of [
    ['front page', './'],
    ['text version', '?text=1'],
    ['player', '?scene=8&t=15&low=1'],
  ] as const) {
    test(`the ${name} passes the accessibility checks, ${shape}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto(address);
      await expect(page.locator('h1')).toBeVisible();
      await page.waitForTimeout(1500);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0].target}`)).toEqual([]);
    });
  }
}
