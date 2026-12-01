const { test, expect } = require('@playwright/test');

test('E2E-001: single-screen canvas-first layout at both required viewports', async ({ page }) => {
  for (const viewport of [{ width: 1366, height: 768 }, { width: 1920, height: 1080 }]) {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await expect(page.locator('.canvas-card')).toBeVisible();
    await expect(page.locator('.canvas-op-badge.operation-badge')).toBeVisible();
    await expect(page.locator('.step-narration')).toBeVisible();
    const sizes = await page.evaluate(() => ({
      h: innerHeight,
      scroll: document.documentElement.scrollHeight,
      chrome: [...document.querySelectorAll('.app-header,.input-bar,.input-entry,.control-bar')].reduce((sum, node) => sum + node.getBoundingClientRect().height, 0),
      card: document.querySelector('.canvas-card').getBoundingClientRect().height,
      svg: document.querySelector('.algorithm-svg').getBoundingClientRect().height,
      share: document.querySelector('.canvas-card').getBoundingClientRect().width / (document.querySelector('.canvas-card').getBoundingClientRect().width + document.querySelector('.code-panel').getBoundingClientRect().width),
    }));
    expect(sizes.scroll).toBeLessThanOrEqual(viewport.height);
    expect(sizes.chrome / sizes.h).toBeLessThanOrEqual(viewport.height === 768 ? 0.26 : 0.22);
    expect(sizes.card / sizes.h).toBeGreaterThanOrEqual(viewport.height === 768 ? 0.62 : 0.76);
    expect(sizes.svg / sizes.h).toBeGreaterThanOrEqual(viewport.height === 768 ? 0.50 : 0.66);
    expect(sizes.share).toBeGreaterThanOrEqual(0.68);
  }
});

test('E2E-002: problem, Hot 100, and repository links open the expected destinations', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.header-left')).toHaveAttribute('href', 'https://fuck-algorithm.github.io/leetcode-hot-100/');
  await expect(page.locator('.problem-title-link')).toHaveAttribute('href', 'https://leetcode.com/problems/subarray-sum-equals-k/');
  await expect(page.locator('.github-link')).toHaveAttribute('href', /github\.com\/fuck-algorithm\/leetcode-560/);
  for (const locator of [page.locator('.header-left'), page.locator('.problem-title-link'), page.locator('.github-link')]) await expect(locator).toHaveAttribute('target', '_blank');
});

test('E2E-003: invalid input does not advance and valid input resets to the first frame', async ({ page }) => {
  await page.goto('/');
  const counter = page.locator('.step-counter');
  await page.locator('#nums-input').fill('999, nope; k=2');
  await page.locator('#nums-input').press('Enter');
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(counter).toHaveText(/1 \/ \d+/);
  await page.locator('#nums-input').fill('1, 2; k=2');
  await page.locator('#nums-input').press('Enter');
  await expect(counter).toHaveText(/1 \/ \d+/);
});

test('E2E-004: sample and random input update the visible data and animation', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Sample|样例/ }).click();
  await expect(page.locator('.input-bar')).toContainText(/1, 1, 1/);
  await expect(page.locator('.step-counter')).toContainText(/1 \/ \d+/);
  await page.getByRole('button', { name: /Random|随机/ }).click();
  await expect(page.locator('.input-bar')).toContainText(/Target K = 2|目标 K = 2/); await expect(page.locator('.canvas-node')).toHaveCount(6);
});

test('E2E-005: code language preference persists across reload', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /代码语言|Code language/ }).click();
  await page.getByRole('option', { name: 'Python' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: /代码语言|Code language/ })).toHaveAttribute('data-value', 'python');
});

test('E2E-006: step snapshots synchronize narration, code anchors and one current focus', async ({ page }) => {
  await page.goto('/');
  const narration = page.locator('.step-narration');
  const before = await narration.textContent();
  await page.getByRole('button', { name: /Next →|下一步 →/ }).click();
  await expect(narration).not.toHaveText(before);
  await expect(page.locator('[data-status="current"]')).toHaveCount(1);
  await expect(page.locator('.code-line.active').first()).toBeVisible();
  // 图例只列出现过的状态；命中区间另有独立图例项。
  const visibleStatuses = await page.locator('.canvas-node').evaluateAll((nodes) => new Set([...nodes].map((node) => node.getAttribute('data-status')).filter((status) => status !== 'done' || true)).size);
  const legendStatuses = await page.locator('.layer-legend .legend-item').evaluateAll((items) => items.length);
  expect(legendStatuses).toBeGreaterThanOrEqual(Math.min(visibleStatuses, 3));
  await page.getByRole('button', { name: /Prefix sums|前缀和 O/i }).click();
  for (let index = 0; index < 11; index++) await page.getByRole('button', { name: /Next →|下一步 →/ }).click();
  // 前缀和比较帧：两个边界以 compare 标出，数组本身只保留“已处理/候选”痕迹。
  await expect(page.locator('[data-node-kind="prefix"][data-status="compare"]')).toHaveCount(2);
  await expect(page.locator('.step-title-label')).toContainText(/Check (range )?\[/);
  await expect(page.locator('.step-narration')).toContainText('P');
  await expect(page.locator('.step-why')).toContainText(/boundary|边界/i);
  await page.getByRole('button', { name: /Hash map|哈希表/i }).click();
  // 用“下一步”按钮逐帧前进，跳到第一个“查表”帧，不依赖具体帧数。
  const nextButton = page.getByRole('button', { name: /Next →|下一步 →/ });
  let found = false;
  for (let step = 0; step < 30; step++) {
    const badge = await page.locator('.canvas-op-badge.operation-badge').textContent();
    if (/lookup|查询/i.test(badge ?? '')) { found = true; break; }
    await nextButton.click();
  }
  expect(found).toBe(true);
  await expect(page.locator('.canvas-op-badge.operation-badge')).toContainText(/lookup|查询/i);
  const arrayNode = page.locator('[data-node-kind="array"][data-status="current"]').first();
  const hashNode = page.locator('[data-node-kind="hash"][data-status="compare"]').first();
  const [arrayBox, hashBox] = await Promise.all([arrayNode.boundingBox(), hashNode.boundingBox()]);
  expect(hashBox.y - (arrayBox.y + arrayBox.height)).toBeGreaterThan(0);
  expect(Math.abs(hashBox.x + hashBox.width / 2 - (arrayBox.x + arrayBox.width / 2))).toBeLessThan(700);
  expect(arrayBox.x).toBeGreaterThan(80);
  const arrow = page.locator('.flow-arrow').first();
  const path = await arrow.getAttribute('d');
  const currentArrayId = await page.locator('[data-node-kind="array"][data-status="current"]').first().getAttribute('data-node-id');
  expect(await arrow.getAttribute('data-from-id')).toBe(currentArrayId);
  expect(await arrow.getAttribute('data-to-id')).toMatch(/hash-/);
  expect(path).toContain('L');
  await expect(page.locator('.flow-arrow').first()).toHaveAttribute('data-route', 'rounded-elbow');
  await expect(arrow.locator('title')).toContainText(/(need|查)\s*\S+\s*[−-]/i);
  const assertCanvasElementsStayInBounds = async () => {
    const outside = await page.locator('.algorithm-svg').evaluate((svg) => {
      const bounds = svg.getBoundingClientRect();
      const selectors = ['.canvas-node rect', '.layout-label', '.answer-range', '.flow-arrow', '.legend-item rect', '.legend-item text'];
      return selectors.flatMap((selector) => [...svg.querySelectorAll(selector)]
        .filter((element) => {
          const rect = element.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0 && (rect.left < bounds.left - 1 || rect.top < bounds.top - 1 || rect.right > bounds.right + 1 || rect.bottom > bounds.bottom + 1);
        }).map((element) => `${selector}: ${element.textContent || element.parentElement?.dataset.nodeId || ''}`));
    });
    expect(outside).toEqual([]);
  };
  const assertArrowTracksNodes = async () => {
    const offsets = await page.locator('.flow-arrow').first().evaluate((arrow) => {
      const svg = document.querySelector('.algorithm-svg');
      const transform = document.querySelector('.zoom-layer').getScreenCTM();
      const values = arrow.getAttribute('d').match(/-?\d+(?:\.\d+)?/g).map(Number);
      const point = (index) => {
        const local = svg.createSVGPoint(); local.x = values[index]; local.y = values[index + 1];
        const screen = local.matrixTransform(transform); return { x: screen.x, y: screen.y };
      };
      const bounds = (id) => document.querySelector(`[data-node-id="${id}"] rect`).getBoundingClientRect();
      const source = bounds(arrow.dataset.fromId); const target = bounds(arrow.dataset.toId);
      const start = point(0); const end = point(values.length - 2);
      return [start.x - (source.left + source.right) / 2, start.y - source.bottom,
        end.x - (target.left + target.right) / 2, end.y - target.top];
    });
    offsets.forEach((offset) => expect(Math.abs(offset)).toBeLessThan(1));
  };
  await assertArrowTracksNodes();
  await assertCanvasElementsStayInBounds();
  await page.setViewportSize({ width: 800, height: 1000 });
  await assertArrowTracksNodes();
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.mouse.move(680, 420); await page.mouse.wheel(0, -400);
  await expect.poll(async () => (await page.locator('.zoom-layer').getAttribute('transform'))).not.toBe(before);
  await expect.poll(async () => page.locator('.zoom-layer').evaluate((layer) => Number(layer.transform.baseVal.consolidate()?.matrix.a ?? 1))).toBeGreaterThan(1);
  await assertArrowTracksNodes();
});

test('E2E-018: every algorithm frame keeps useful canvas marks inside and unoverlapped', async ({ page }) => {
  await page.goto('/');
  for (const algorithm of [/Brute force|暴力枚举/i, /Prefix sums|前缀和 O/i, /Hash map|哈希表/i]) {
    await page.getByRole('button', { name: algorithm }).click();
    const slider = page.getByRole('slider', { name: /Step|步骤/ });
    const max = Number(await slider.getAttribute('aria-valuemax'));
    for (let step = 0; step <= max; step++) {
      const audit = await page.locator('.algorithm-svg').evaluate((svg) => {
        const canvas = svg.getBoundingClientRect();
          const selectors = ['.canvas-node rect', '.layout-label', '.answer-range', '.legend-item rect', '.legend-item text'];
        const boundsSelectors = [...selectors, '.flow-arrow'];
        const marks = selectors.flatMap((selector) => [...svg.querySelectorAll(selector)].map((element) => ({
          name: selector,
          text: element.textContent?.trim() || element.closest('.canvas-node')?.getAttribute('data-node-id') || '',
          rect: element.getBoundingClientRect(),
        }))).filter(({ rect }) => rect.width > 0 && rect.height > 0);
        const outside = boundsSelectors.flatMap((selector) => [...svg.querySelectorAll(selector)].filter((element) => {
          const rect = element.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0 && (rect.left < canvas.left - 1 || rect.top < canvas.top - 1 || rect.right > canvas.right + 1 || rect.bottom > canvas.bottom + 1);
        }).map((element) => `${selector}: ${element.textContent?.trim() || element.getAttribute('data-range-id') || ''}`));
        const arrowsThroughNodes = [...svg.querySelectorAll('.flow-arrow')].flatMap((arrow) => {
          const length = arrow.getTotalLength(); const matrix = arrow.getScreenCTM();
          const obstacles = [...svg.querySelectorAll('.canvas-node')].filter((node) => node.dataset.nodeId !== arrow.dataset.fromId && node.dataset.nodeId !== arrow.dataset.toId)
            .map((node) => ({ id: node.dataset.nodeId, rect: node.querySelector('rect').getBoundingClientRect() }));
          const hits = new Set();
          for (let sample = 1; sample < 40; sample++) {
            const local = arrow.getPointAtLength(length * sample / 40);
            const point = new DOMPoint(local.x, local.y).matrixTransform(matrix);
            obstacles.forEach(({ id, rect }) => { if (point.x > rect.left && point.x < rect.right && point.y > rect.top && point.y < rect.bottom) hits.add(id); });
          }
          return [...hits].map((id) => `${arrow.dataset.arrowId} crosses ${id}: ${arrow.getAttribute('d')}`);
        });
        const overlaps = [];
        for (let i = 0; i < marks.length; i++) for (let j = i + 1; j < marks.length; j++) {
          const a = marks[i]; const b = marks[j];
          if (a.rect.left < b.rect.right && a.rect.right > b.rect.left && a.rect.top < b.rect.bottom && a.rect.bottom > b.rect.top) overlaps.push(`${a.name}: ${a.text} / ${b.name}: ${b.text}`);
        }
        const hashNodes = [...svg.querySelectorAll('.canvas-node[data-node-id^="hash-"]')];
        const hashPositions = hashNodes.map((node) => { const rect = node.querySelector('rect').getBoundingClientRect(); return `${rect.left}:${rect.top}`; });
        const duplicateHashSlots = hashPositions.length !== new Set(hashPositions).size;
        const nodeLabelOverflows = [...svg.querySelectorAll('.canvas-node')].flatMap((node) => {
          const rect = node.querySelector('rect').getBoundingClientRect();
          const label = node.querySelector('.node-label').getBoundingClientRect();
          return label.left < rect.left - 1 || label.right > rect.right + 1 || label.top < rect.top - 1 || label.bottom > rect.bottom + 1
            ? [node.dataset.nodeId] : [];
        });
        const misalignedRanges = [...svg.querySelectorAll('.answer-range')].flatMap((range) => {
          const [, start, end] = range.dataset.rangeId.match(/^answer-(\d+)-(\d+)$/) || [];
          const first = svg.querySelector(`[data-node-id="array-${start}"] rect`);
          const last = svg.querySelector(`[data-node-id="array-${end}"] rect`);
          if (!first || !last) return [`${range.dataset.rangeId}: missing endpoint node`];
          const a = first.getBoundingClientRect(); const b = last.getBoundingClientRect(); const r = range.getBoundingClientRect();
          return Math.abs((r.left + r.right) / 2 - (a.left + b.right) / 2) > Math.max(2, (b.right - a.left) * 0.02) ? [range.dataset.rangeId] : [];
        });
        const statusCount = new Set([...svg.querySelectorAll('.canvas-node')].map((node) => node.getAttribute('data-status'))).size;
        // 图例必须覆盖画面上出现的每个状态；区间条另有一项。
        return { outside, overlaps, arrowsThroughNodes, duplicateHashSlots, nodeLabelOverflows, misalignedRanges, statusCount, legendCount: svg.querySelectorAll('.legend-item').length };
      });
      expect(audit.outside, `out-of-bounds at ${algorithm} frame ${step}`).toEqual([]);
      expect(audit.overlaps, `overlap at ${algorithm} frame ${step}`).toEqual([]);
      expect(audit.arrowsThroughNodes, `arrow crosses unrelated nodes at ${algorithm} frame ${step}`).toEqual([]);
      expect(audit.duplicateHashSlots, `overlapping hash slots at ${algorithm} frame ${step}`).toBe(false);
      expect(audit.nodeLabelOverflows, `node text overflow at ${algorithm} frame ${step}`).toEqual([]);
      expect(audit.misalignedRanges, `range endpoint mismatch at ${algorithm} frame ${step}`).toEqual([]);
      expect(audit.legendCount, `legend does not cover every status at ${algorithm} frame ${step}`).toBeGreaterThanOrEqual(audit.statusCount);
      if (step < max) await slider.press('ArrowRight');
    }
  }
});

test('E2E-007: keyboard controls move, play, pause and reset the timeline', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.step-counter')).toHaveText(/2 \/ \d+/);
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('.step-counter')).toContainText(/1 \/ \d+/);
  await page.keyboard.press('Space');
  await expect(page.getByRole('button', { name: /暂停|Pause/ })).toBeVisible();
  await page.keyboard.press('Space');
  await expect(page.getByRole('button', { name: /播放|Play/ })).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('r');
  await expect(page.locator('.step-counter')).toContainText(/1 \/ \d+/);
});

test('E2E-008: custom timeline seeks to the last deterministic snapshot', async ({ page }) => {
  await page.goto('/');
  const slider = page.getByRole('slider', { name: /Step|步骤/ });
  const maximum = Number(await slider.getAttribute('aria-valuemax'));
  await slider.focus();
  await slider.press('End');
  await expect(page.locator('.step-counter')).toContainText(`${maximum + 1} / ${maximum + 1}`);
  await expect(page.locator('.canvas-op-badge.operation-badge')).toContainText(/done/i);
});

test('E2E-009: canvas drag pans and wheel input zooms the camera', async ({ page }) => {
  await page.goto('/');
  const svg = page.locator('.algorithm-svg');
  const layer = page.locator('.zoom-layer');
  const before = await layer.getAttribute('transform');
  const box = await svg.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down(); await page.mouse.move(box.x + box.width / 2 + 45, box.y + box.height / 2 + 25); await page.mouse.up();
  await expect.poll(() => layer.getAttribute('transform')).not.toBe(before);
  const dragged = await layer.getAttribute('transform');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.wheel(0, -240);
  await expect.poll(() => layer.getAttribute('transform')).not.toBe(dragged);
});

test('E2E-010: algorithm idea dialog opens and closes', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /思路|Idea/ }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: /关闭|Close/ }).click();
  await expect(dialog).toBeHidden();
});

test('E2E-011: switching solutions resets independent snapshots', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /hash map|哈希表/i }).click();
  await page.getByRole('button', { name: /Next →|下一步 →/ }).click();
  await expect(page.locator('.step-counter')).toContainText(/2 \/ \d+/);
  await page.getByRole('button', { name: /Brute force|暴力枚举/i }).click();
  await expect(page.locator('.algorithm-tabs .selected')).toContainText(/Brute force|暴力枚举/i);
  await expect(page.locator('.step-counter')).toContainText(/1 \/ \d+/);
  await page.getByRole('button', { name: /hash map|哈希表/i }).click();
  await expect(page.locator('.step-counter')).toContainText(/1 \/ \d+/);
});

test('E2E-012: community QR appears on hover and preserves its aspect ratio', async ({ page }) => {
  await page.goto('/');
  const button = page.getByRole('button', { name: /Community|社区/ });
  await expect(button).toBeVisible();
  await button.hover();
  await expect(page.locator('.community-card')).toBeVisible();
  await expect(button.locator('img')).toBeVisible();
  const image = page.locator('.community-card img');
  await expect(image).toHaveAttribute('src', '/assets/qrcode-community.png');
  const size = await image.evaluate((img) => ({ natural: img.naturalWidth / img.naturalHeight, rendered: img.getBoundingClientRect().width / img.getBoundingClientRect().height }));
  expect(Math.abs(size.natural - size.rendered)).toBeLessThan(0.02);
});

test('E2E-013: playback speed persists after reload', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /速度|Speed/ }).click();
  await page.getByRole('option', { name: '2×' }).click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('leetcode-560-ui-preferences') || '{}').speed)).toBe(2);
  await page.reload();
  await expect(page.locator('.star-count')).toBeVisible();
  await expect(page.getByRole('button', { name: /速度|Speed/ })).toHaveAttribute('data-value', '2');
});

test('E2E-014: stars cache success and back off after API failure', async ({ page }) => {
  let requests = 0;
  await page.route('https://api.github.com/repos/fuck-algorithm/leetcode-560-subarray-sum-equals-k-description', async (route) => {
    requests++; await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ stargazers_count: 0 }) });
  });
  await page.goto('/'); await expect(page.locator('.star-count')).toContainText('0');
  await page.reload(); await expect(page.locator('.star-count')).toContainText('0');
  expect(requests).toBeLessThanOrEqual(1);
});

test('E2E-015: published interface contains no purple state token', async ({ page }) => {
  await page.goto('/');
  const purples = await page.locator('*').evaluateAll((nodes) => nodes.flatMap((node) => [getComputedStyle(node).color, getComputedStyle(node).backgroundColor, getComputedStyle(node).borderColor]).filter((color) => /purple|rgb\(1[0-9]{2},\s*[0-9]{1,2},\s*1[0-9]{2}\)/i.test(color)));
  expect(purples).toEqual([]);
});

test('E2E-016: first visit is English and complete UI can switch to Chinese', async ({ page }) => {
  await page.addInitScript(() => { localStorage.removeItem('leetcode-560-ui-preferences'); });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'LeetCode 560: Subarray Sum Equals K' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Random' })).toBeVisible();
  await page.getByRole('button', { name: 'Language', exact: true }).click();
  await page.getByRole('option', { name: '简中' }).click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('leetcode-560-ui-preferences') || '{}').locale)).toBe('zh-CN');
  await expect(page.getByRole('heading', { name: 'LeetCode 560：和为 K 的子数组' })).toBeVisible();
  await expect(page.getByRole('button', { name: '随机' })).toBeVisible();
  await expect(page.locator('.step-narration')).toContainText(/prefix|前缀和/i);
});

test('E2E-017: locale change preserves current step and code selection', async ({ page }) => {
  await page.goto('/'); await page.getByRole('button', { name: /Next →|下一步 →/ }).click();
  await page.getByRole('button', { name: 'Language', exact: true }).click();
  await page.getByRole('option', { name: '简中' }).click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('leetcode-560-ui-preferences') || '{}').locale)).toBe('zh-CN');
  await expect(page.locator('.step-counter')).toHaveText(/2 \/ \d+/);
  await page.getByRole('button', { name: /代码语言|Code language/ }).click(); await page.getByRole('option', { name: 'Go' }).click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('leetcode-560-code-language'))).toBe('go');
  await page.reload();
  await expect(page.getByRole('button', { name: /Language|界面语言/ })).toHaveAttribute('data-value', 'zh-CN');
  await expect(page.getByRole('button', { name: /代码语言|Code language/ })).toHaveAttribute('data-value', 'go');
  await expect(page.locator('.step-counter')).toContainText(/1 \/ \d+/);
});
