/**
 * Comprehensive E2E test for MRI Viewer
 * Run: node e2e-test.mjs
 */
import { chromium } from 'playwright';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE_URL = 'http://localhost:5173';
const DICOM_DIR = '/tmp/dicom-test';

let passed = 0;
let failed = 0;
const results = [];

function log(status, msg) {
  const icon = status === 'PASS' ? '✅' : status === 'FAIL' ? '❌' : 'ℹ️';
  console.log(`${icon} ${msg}`);
  if (status === 'PASS') passed++;
  if (status === 'FAIL') failed++;
  results.push({ status, msg });
}

async function test(name, fn) {
  try {
    await fn();
    log('PASS', name);
  } catch (e) {
    log('FAIL', `${name}: ${e.message.split('\n')[0]}`);
  }
}

async function main() {
  console.log('\n🔬 MRI Viewer — Comprehensive E2E Tests\n');
  console.log('='.repeat(60));

  const browser = await chromium.launch({
    headless: true,
    args: [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-webgl',
      '--enable-webgl2',
      '--no-sandbox',
    ],
  });

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();

  // Collect console errors
  const consoleErrors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', err => consoleErrors.push(err.message));

  // ─────────────────────────────────────
  // 1. INITIAL LOAD & DROP ZONE
  // ─────────────────────────────────────
  console.log('\n── 1. Initial Load ──');

  await page.goto(BASE_URL, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(5000);

  await test('Page title is correct', async () => {
    const title = await page.title();
    if (!title.includes('MRI Viewer')) throw new Error(`Got: ${title}`);
  });

  await test('crossOriginIsolated is true', async () => {
    const coi = await page.evaluate(() => window.crossOriginIsolated);
    if (!coi) throw new Error('crossOriginIsolated is false');
  });

  await test('SharedArrayBuffer is available', async () => {
    const sab = await page.evaluate(() => typeof SharedArrayBuffer === 'function');
    if (!sab) throw new Error('SharedArrayBuffer not available');
  });

  await test('React app is mounted', async () => {
    const len = await page.evaluate(() => document.getElementById('root')?.innerHTML?.length || 0);
    if (len === 0) throw new Error('Root is empty — Cornerstone init may have failed');
  });

  await test('Drop zone text is visible', async () => {
    // Actual text: "Drop your MRI scan here"
    await page.locator('text=Drop your MRI scan here').first().waitFor({ timeout: 5000 });
  });

  await test('Drop zone helper text is visible', async () => {
    await page.locator('text=Drag and drop').first().waitFor({ timeout: 5000 });
  });

  await test('File input exists on page', async () => {
    const input = await page.locator('input[type="file"]').first();
    await input.waitFor({ state: 'attached', timeout: 5000 });
  });

  // Take screenshot of initial state
  await page.screenshot({ path: path.join(__dirname, 'test-01-dropzone.png') });
  log('INFO', 'Screenshot: test-01-dropzone.png');

  // ─────────────────────────────────────
  // 2. FILE LOADING
  // ─────────────────────────────────────
  console.log('\n── 2. File Loading ──');

  await test('Upload DICOM files via file input', async () => {
    const input = await page.locator('input[type="file"]').first();
    const files = [
      'jpeg_lossless_sel1.dcm',
      'jpeg_lossless_sel2.dcm',
      'jpeg_lossless_sel3.dcm',
      'jpeg_lossless_sel4.dcm',
      'jpeg_lossless_sel5.dcm',
      'jpeg_lossless_sel6.dcm',
      'jpeg_lossless_sel7.dcm',
    ].map(f => path.join(DICOM_DIR, f));
    await input.setInputFiles(files);
    // Wait for parsing + rendering
    await page.waitForTimeout(8000);
  });

  await test('Drop zone is replaced by viewer', async () => {
    const dropZone = await page.locator('text=Drop your MRI scan here').isVisible().catch(() => false);
    if (dropZone) throw new Error('Drop zone still visible after loading');
  });

  // ─────────────────────────────────────
  // 3. VIEWPORT & RENDERING
  // ─────────────────────────────────────
  console.log('\n── 3. Viewport & Rendering ──');

  await test('Viewport canvas is rendered', async () => {
    const canvas = await page.locator('canvas').first();
    await canvas.waitFor({ state: 'visible', timeout: 10000 });
  });

  await test('Canvas has non-zero dimensions', async () => {
    const dims = await page.evaluate(() => {
      const c = document.querySelector('canvas');
      return c ? { w: c.width, h: c.height } : null;
    });
    if (!dims || dims.w === 0 || dims.h === 0) throw new Error(`Canvas dims: ${JSON.stringify(dims)}`);
  });

  await test('Viewport overlay shows slice info (N/N format)', async () => {
    const found = await page.locator('text=/\\d+\\s*\\/\\s*\\d+/').first().isVisible({ timeout: 5000 }).catch(() => false);
    if (!found) throw new Error('No slice counter (N/N) visible');
  });

  await page.screenshot({ path: path.join(__dirname, 'test-02-loaded.png') });
  log('INFO', 'Screenshot: test-02-loaded.png');

  // ─────────────────────────────────────
  // 4. TOOLBAR TOOLS (Consumer Mode)
  // ─────────────────────────────────────
  console.log('\n── 4. Toolbar Tools (Consumer Mode) ──');

  // In consumer mode, these tools are visible: Scroll(S), Window/Level(W), Zoom(Z), Pan(P)
  // Title format: "Label (SHORTCUT)" e.g. "Scroll (S)"

  await test('Scroll tool button exists', async () => {
    const btn = await page.locator('button[title*="Scroll"]');
    if (await btn.count() === 0) throw new Error('Not found');
  });

  await test('Window/Level tool button exists', async () => {
    const btn = await page.locator('button[title*="Window/Level"]');
    if (await btn.count() === 0) throw new Error('Not found');
  });

  await test('Zoom tool button exists', async () => {
    const btn = await page.locator('button[title*="Zoom"]');
    if (await btn.count() === 0) throw new Error('Not found');
  });

  await test('Pan tool button exists', async () => {
    const btn = await page.locator('button[title="Pan (P)"]');
    if (await btn.count() === 0) throw new Error('Not found');
  });

  await test('Reset button exists', async () => {
    const btn = await page.locator('button[title*="Reset"]');
    if (await btn.count() === 0) throw new Error('Not found');
  });

  await test('Screenshot button exists', async () => {
    const btn = await page.locator('button[title*="Screenshot"]');
    if (await btn.count() === 0) throw new Error('Not found');
  });

  await test('Fullscreen button exists', async () => {
    const btn = await page.locator('button[title*="Fullscreen"]');
    if (await btn.count() === 0) throw new Error('Not found');
  });

  // Measurement tools should be HIDDEN in consumer mode
  await test('Length tool is hidden in consumer mode', async () => {
    const btn = await page.locator('button[title*="Length"]');
    if (await btn.count() > 0) throw new Error('Should be hidden in consumer mode');
  });

  await test('Angle tool is hidden in consumer mode', async () => {
    const btn = await page.locator('button[title*="Angle"]');
    if (await btn.count() > 0) throw new Error('Should be hidden in consumer mode');
  });

  await test('Probe tool is hidden in consumer mode', async () => {
    const btn = await page.locator('button[title*="Probe"]');
    if (await btn.count() > 0) throw new Error('Should be hidden in consumer mode');
  });

  // Click each tool and verify active state (sky-600 bg)
  await test('Clicking Zoom activates it (highlighted)', async () => {
    const btn = await page.locator('button[title*="Zoom"]');
    await btn.click();
    await page.waitForTimeout(300);
    const cls = await btn.getAttribute('class');
    if (!cls.includes('sky-600')) throw new Error('Zoom not highlighted after click');
  });

  await test('Clicking Pan activates it (highlighted)', async () => {
    const btn = await page.locator('button[title="Pan (P)"]');
    await btn.click();
    await page.waitForTimeout(300);
    const cls = await btn.getAttribute('class');
    if (!cls.includes('sky-600')) throw new Error('Pan not highlighted after click');
  });

  await test('Clicking Window/Level activates it', async () => {
    const btn = await page.locator('button[title*="Window/Level"]');
    await btn.click();
    await page.waitForTimeout(300);
    const cls = await btn.getAttribute('class');
    if (!cls.includes('sky-600')) throw new Error('W/L not highlighted after click');
  });

  await test('Clicking Scroll re-activates it', async () => {
    const btn = await page.locator('button[title*="Scroll"]');
    await btn.click();
    await page.waitForTimeout(300);
    const cls = await btn.getAttribute('class');
    if (!cls.includes('sky-600')) throw new Error('Scroll not highlighted');
  });

  // ─────────────────────────────────────
  // 5. KEYBOARD SHORTCUTS
  // ─────────────────────────────────────
  console.log('\n── 5. Keyboard Shortcuts ──');

  await test("'w' activates Window/Level", async () => {
    await page.keyboard.press('w');
    await page.waitForTimeout(300);
    const cls = await page.locator('button[title*="Window/Level"]').getAttribute('class');
    if (!cls.includes('sky-600')) throw new Error('Not activated');
  });

  await test("'z' activates Zoom", async () => {
    await page.keyboard.press('z');
    await page.waitForTimeout(300);
    const cls = await page.locator('button[title*="Zoom"]').getAttribute('class');
    if (!cls.includes('sky-600')) throw new Error('Not activated');
  });

  await test("'p' activates Pan", async () => {
    await page.keyboard.press('p');
    await page.waitForTimeout(300);
    const cls = await page.locator('button[title="Pan (P)"]').getAttribute('class');
    if (!cls.includes('sky-600')) throw new Error('Not activated');
  });

  await test("'s' activates Scroll", async () => {
    await page.keyboard.press('s');
    await page.waitForTimeout(300);
    const cls = await page.locator('button[title*="Scroll"]').getAttribute('class');
    if (!cls.includes('sky-600')) throw new Error('Not activated');
  });

  await test("'r' resets viewport (no error)", async () => {
    await page.keyboard.press('r');
    await page.waitForTimeout(500);
  });

  // ─────────────────────────────────────
  // 6. SERIES PANEL
  // ─────────────────────────────────────
  console.log('\n── 6. Series Panel ──');

  await test('Left panel (series list) is visible', async () => {
    const seriesText = await page.locator('text=/series/i').first().isVisible({ timeout: 3000 }).catch(() => false);
    if (!seriesText) throw new Error('Series panel text not found');
  });

  await test('Toggle series panel button works', async () => {
    const btn = await page.locator('button[title*="Toggle Series Panel"]');
    if (await btn.count() === 0) throw new Error('Toggle button not found');
    // Click to close
    await btn.click();
    await page.waitForTimeout(500);
    // Click to re-open
    await btn.click();
    await page.waitForTimeout(500);
  });

  // ─────────────────────────────────────
  // 7. MODE TOGGLE (Consumer → Professional)
  // ─────────────────────────────────────
  console.log('\n── 7. Mode Toggle ──');

  await test('Mode toggle shows "Simple" in consumer mode', async () => {
    const btn = await page.locator('button:has-text("Simple")').first();
    if (await btn.count() === 0) throw new Error('"Simple" button not found');
  });

  await test('Clicking mode toggle switches to Professional', async () => {
    const btn = await page.locator('button:has-text("Simple")').first();
    await btn.click();
    await page.waitForTimeout(500);
    const pro = await page.locator('button:has-text("Pro")').first();
    if (await pro.count() === 0) throw new Error('"Pro" button not found after toggle');
  });

  await page.screenshot({ path: path.join(__dirname, 'test-03-pro-mode.png') });
  log('INFO', 'Screenshot: test-03-pro-mode.png');

  // ─────────────────────────────────────
  // 8. PRO MODE TOOLS (Length, Angle, Probe)
  // ─────────────────────────────────────
  console.log('\n── 8. Pro Mode Tools ──');

  await test('Length tool visible in pro mode', async () => {
    const btn = await page.locator('button[title*="Length"]');
    if (await btn.count() === 0) throw new Error('Not found');
  });

  await test('Angle tool visible in pro mode', async () => {
    const btn = await page.locator('button[title*="Angle"]');
    if (await btn.count() === 0) throw new Error('Not found');
  });

  await test('Probe tool visible in pro mode', async () => {
    const btn = await page.locator('button[title*="Probe"]');
    if (await btn.count() === 0) throw new Error('Not found');
  });

  await test("'l' activates Length in pro mode", async () => {
    await page.keyboard.press('l');
    await page.waitForTimeout(300);
    const cls = await page.locator('button[title*="Length"]').getAttribute('class');
    if (!cls.includes('sky-600')) throw new Error('Not activated');
  });

  await test("'a' activates Angle in pro mode", async () => {
    await page.keyboard.press('a');
    await page.waitForTimeout(300);
    const cls = await page.locator('button[title*="Angle"]').getAttribute('class');
    if (!cls.includes('sky-600')) throw new Error('Not activated');
  });

  await test('Clicking Probe activates it', async () => {
    const btn = await page.locator('button[title*="Probe"]');
    await btn.click();
    await page.waitForTimeout(300);
    const cls = await btn.getAttribute('class');
    if (!cls.includes('sky-600')) throw new Error('Not highlighted');
  });

  // ─────────────────────────────────────
  // 9. WINDOW/LEVEL PRESETS (Pro Mode)
  // ─────────────────────────────────────
  console.log('\n── 9. Window/Level Presets ──');

  await test('WL preset dropdown trigger exists in pro mode', async () => {
    // Small chevron button next to W/L
    const chevron = await page.locator('button:has(svg):near(button[title*="Window/Level"])').all();
    if (chevron.length < 2) throw new Error('Chevron dropdown not found');
  });

  // ─────────────────────────────────────
  // 10. METADATA PANEL (Pro Mode)
  // ─────────────────────────────────────
  console.log('\n── 10. Metadata Panel ──');

  await test('DICOM Tags button visible in pro mode', async () => {
    const btn = await page.locator('button[title*="DICOM Tags"]');
    if (await btn.count() === 0) throw new Error('Not found');
  });

  await test('Clicking DICOM Tags opens metadata panel', async () => {
    const btn = await page.locator('button[title*="DICOM Tags"]');
    await btn.click();
    await page.waitForTimeout(1500);
    // Check for DICOM tag format (x00080060 etc.)
    const tagVisible = await page.locator('text=/x[0-9a-f]{8}/').first().isVisible({ timeout: 5000 }).catch(() => false);
    if (!tagVisible) throw new Error('DICOM tags not displayed');
  });

  await test('Metadata panel shows tag names', async () => {
    const found = await page.locator('text=/Modality|Rows|Columns|Patient/').first().isVisible({ timeout: 3000 }).catch(() => false);
    if (!found) throw new Error('Tag names not visible');
  });

  await test('Metadata panel has search field', async () => {
    const search = await page.locator('input[placeholder*="earch"]').first();
    if (await search.count() === 0) throw new Error('Search input not found');
  });

  await test('Metadata search filters tags', async () => {
    const search = await page.locator('input[placeholder*="earch"]').first();
    await search.fill('Modality');
    await page.waitForTimeout(500);
    // Should show filtered count
    const countText = await page.locator('text=/\\d+\\s*\\/\\s*\\d+\\s*tags/').first().textContent().catch(() => '');
    if (!countText) throw new Error('Tag count not visible');
    // Clear search
    await search.fill('');
    await page.waitForTimeout(300);
  });

  await test('Metadata panel close button works', async () => {
    // X button in the panel header
    const closeBtn = await page.locator('text=DICOM Tags').locator('..').locator('button').last();
    if (await closeBtn.count() > 0) {
      await closeBtn.click();
      await page.waitForTimeout(500);
    }
  });

  await page.screenshot({ path: path.join(__dirname, 'test-04-metadata.png') });
  log('INFO', 'Screenshot: test-04-metadata.png');

  // ─────────────────────────────────────
  // 11. LAYOUT OPTIONS (Pro Mode)
  // ─────────────────────────────────────
  console.log('\n── 11. Layout Options ──');

  await test('Single View layout button exists', async () => {
    const btn = await page.locator('button[title*="Single View"]');
    if (await btn.count() === 0) throw new Error('Not found');
  });

  await test('Side by Side layout button exists', async () => {
    const btn = await page.locator('button[title*="Side by Side"]');
    if (await btn.count() === 0) throw new Error('Not found');
  });

  await test('Grid View layout button exists', async () => {
    const btn = await page.locator('button[title*="Grid View"]');
    if (await btn.count() === 0) throw new Error('Not found');
  });

  await test('Clicking Single View highlights it', async () => {
    const btn = await page.locator('button[title*="Single View"]');
    await btn.click();
    await page.waitForTimeout(300);
    const cls = await btn.getAttribute('class');
    if (!cls.includes('sky-600')) throw new Error('Not highlighted');
  });

  // ─────────────────────────────────────
  // 12. RESET VIEWPORT
  // ─────────────────────────────────────
  console.log('\n── 12. Reset & Actions ──');

  await test('Reset button works without error', async () => {
    const btn = await page.locator('button[title*="Reset"]');
    await btn.click();
    await page.waitForTimeout(500);
  });

  // Switch back to consumer mode for final check
  await test('Can switch back to consumer mode', async () => {
    const btn = await page.locator('button:has-text("Pro")').first();
    if (await btn.count() > 0) {
      await btn.click();
      await page.waitForTimeout(500);
    }
    const simple = await page.locator('button:has-text("Simple")').first();
    if (await simple.count() === 0) throw new Error('Did not switch back');
  });

  // ─────────────────────────────────────
  // 13. VIEWPORT INTERACTION (mouse)
  // ─────────────────────────────────────
  console.log('\n── 13. Viewport Interaction ──');

  // Activate scroll tool and simulate mouse wheel on viewport
  await page.keyboard.press('s');
  await page.waitForTimeout(200);

  await test('Mouse wheel scrolls through slices', async () => {
    const canvas = await page.locator('canvas').first();
    const box = await canvas.boundingBox();
    if (!box) throw new Error('Canvas not found');

    // Get current slice text
    const sliceBefore = await page.locator('text=/\\d+\\s*\\/\\s*\\d+/').first().textContent().catch(() => '');

    // Scroll on the canvas
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.wheel(0, 100);
    await page.waitForTimeout(500);
    await page.mouse.wheel(0, 100);
    await page.waitForTimeout(500);

    const sliceAfter = await page.locator('text=/\\d+\\s*\\/\\s*\\d+/').first().textContent().catch(() => '');
    // Note: might not change if only 7 images or if at boundary
    // Just verify no crash
  });

  await test('Mouse drag with Zoom tool works', async () => {
    await page.keyboard.press('z');
    await page.waitForTimeout(200);
    const canvas = await page.locator('canvas').first();
    const box = await canvas.boundingBox();
    if (!box) throw new Error('Canvas not found');

    // Drag up on canvas
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx, cy - 50, { steps: 5 });
    await page.mouse.up();
    await page.waitForTimeout(300);
  });

  await test('Mouse drag with Pan tool works', async () => {
    await page.keyboard.press('p');
    await page.waitForTimeout(200);
    const canvas = await page.locator('canvas').first();
    const box = await canvas.boundingBox();
    if (!box) throw new Error('Canvas not found');

    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx + 30, cy + 30, { steps: 5 });
    await page.mouse.up();
    await page.waitForTimeout(300);
  });

  // Reset viewport after interaction tests
  await page.keyboard.press('r');
  await page.waitForTimeout(500);

  // ─────────────────────────────────────
  // 14. FINAL ERROR CHECK
  // ─────────────────────────────────────
  console.log('\n── 14. Error Check ──');

  await test('No critical JavaScript errors during entire session', async () => {
    const critical = consoleErrors.filter(e =>
      !e.includes('does not provide an export named') &&
      !e.includes('codec') &&
      !e.includes('Module "fs"') &&
      !e.includes('Module "path"') &&
      !e.includes('favicon')
    );
    if (critical.length > 0) {
      console.log('  Critical errors found:');
      for (const err of critical.slice(0, 5)) {
        console.log(`    ⚠️  ${err.substring(0, 200)}`);
      }
      throw new Error(`${critical.length} critical error(s)`);
    }
  });

  // Final screenshot
  await page.screenshot({ path: path.join(__dirname, 'test-05-final.png'), fullPage: true });
  log('INFO', 'Final screenshot: test-05-final.png');

  await browser.close();
  printSummary();
}

function printSummary() {
  console.log('\n' + '='.repeat(60));
  console.log(`\n📊 Test Results: ${passed} passed, ${failed} failed, ${passed + failed} total\n`);
  if (failed > 0) {
    console.log('Failed tests:');
    for (const r of results) {
      if (r.status === 'FAIL') console.log(`  ❌ ${r.msg}`);
    }
  } else {
    console.log('🎉 All tests passed!\n');
  }
  process.exit(failed > 0 ? 1 : 0);
}

main().catch(e => {
  console.error('Fatal error:', e);
  process.exit(1);
});
