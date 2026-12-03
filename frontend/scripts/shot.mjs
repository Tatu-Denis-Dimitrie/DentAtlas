#!/usr/bin/env node
/**
 * Headless screenshot / interaction tool (Playwright + locally installed Chrome, WebGL via SwiftShader).
 *
 * Single shot:
 *   node scripts/shot.mjs --url http://localhost:5173/ --out C:/path/shot.png
 *        [--width 1440] [--height 900] [--full] [--wait 2500] [--wait-for "#explorare canvas"]
 *        [--eval "window.__dental.store.selectTooth(16)"] [--click "[data-fdi='16']"]
 *        [--scroll "#anatomie"] [--selector "#anatomie"] [--mobile] [--scale 1] [--gpu]
 *   (--eval / --click / --scroll may be repeated; they run in the order given, before the shot.)
 *
 * Scripted sequence:
 *   node scripts/shot.mjs --steps C:/path/steps.json
 *   steps.json = {
 *     "url": "http://localhost:5173/", "width": 1440, "height": 900, "mobile": false,
 *     "steps": [
 *       { "wait": 2000 },
 *       { "waitFor": "canvas" },
 *       { "eval": "window.scrollTo(0, 900)" },
 *       { "click": "[data-fdi='16']" },
 *       { "hover": "selector" },
 *       { "mouse": [700, 450] },          // move the mouse to page coordinates
 *       { "clickAt": [700, 450] },        // click at page coordinates
 *       { "scrollTo": "#anatomie" },
 *       { "key": "Escape" },
 *       { "shot": "C:/path/a.png", "full": false, "selector": "#optional" }
 *     ]
 *   }
 *
 * Console errors/warnings, page errors and failed requests are printed to stdout, prefixed with [console.*].
 * The --eval result (if not undefined) is printed as [eval] <json>.
 */
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

function parseArgs(argv) {
  const out = { evals: [], actions: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => argv[++i];
    switch (a) {
      case '--url': out.url = next(); break;
      case '--out': out.out = next(); break;
      case '--width': out.width = Number(next()); break;
      case '--height': out.height = Number(next()); break;
      case '--scale': out.scale = Number(next()); break;
      case '--full': out.full = true; break;
      case '--gpu': out.gpu = true; break;
      case '--mobile': out.mobile = true; break;
      case '--wait': out.actions.push({ wait: Number(next()) }); break;
      case '--wait-for': out.actions.push({ waitFor: next() }); break;
      case '--eval': out.actions.push({ eval: next() }); break;
      case '--click': out.actions.push({ click: next() }); break;
      case '--hover': out.actions.push({ hover: next() }); break;
      case '--scroll': out.actions.push({ scrollTo: next() }); break;
      case '--selector': out.selector = next(); break;
      case '--steps': out.steps = next(); break;
      case '--timeout': out.timeout = Number(next()); break;
      default:
        console.error(`Unknown argument: ${a}`);
        process.exit(2);
    }
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));

let plan;
if (args.steps) {
  plan = JSON.parse(fs.readFileSync(args.steps, 'utf8'));
} else {
  if (!args.url || !args.out) {
    console.error('Usage: node scripts/shot.mjs --url <url> --out <file.png> [options]  |  --steps <steps.json>');
    process.exit(2);
  }
  plan = {
    url: args.url,
    width: args.width,
    height: args.height,
    mobile: args.mobile,
    scale: args.scale,
    steps: [...args.actions, { shot: args.out, full: !!args.full, selector: args.selector }],
  };
}

const width = plan.width ?? (plan.mobile ? 390 : 1440);
const height = plan.height ?? (plan.mobile ? 844 : 900);
const timeout = args.timeout ?? plan.timeout ?? 30000;

const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  // --gpu: hardware WebGL through ANGLE/D3D11 (realistic timings); default: SwiftShader (works everywhere, slow).
  args: [
    ...(args.gpu ? ['--use-angle=d3d11', '--enable-gpu'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']),
    '--ignore-gpu-blocklist',
    '--enable-webgl',
    '--hide-scrollbars',
  ],
});

let exitCode = 0;
try {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: plan.scale ?? 1,
    isMobile: !!plan.mobile,
    hasTouch: !!plan.mobile,
    reducedMotion: plan.reducedMotion ? 'reduce' : 'no-preference',
  });
  const page = await context.newPage();
  page.setDefaultTimeout(timeout);
  page.on('console', (msg) => {
    const t = msg.type();
    if (t === 'error' || t === 'warning' || plan.verbose) console.log(`[console.${t}] ${msg.text()}`);
  });
  page.on('pageerror', (err) => console.log(`[console.pageerror] ${err.message}\n${err.stack ?? ''}`));
  page.on('requestfailed', (req) => console.log(`[console.requestfailed] ${req.url()} ${req.failure()?.errorText ?? ''}`));
  page.on('response', (res) => {
    if (res.status() >= 400) console.log(`[console.http${res.status()}] ${res.url()}`);
  });

  await page.goto(plan.url, { waitUntil: 'load', timeout });

  for (const step of plan.steps ?? []) {
    if (step.wait != null) {
      await page.waitForTimeout(step.wait);
    } else if (step.waitFor) {
      await page.waitForSelector(step.waitFor, { state: 'visible', timeout });
    } else if (step.eval) {
      const result = await page.evaluate(async (code) => {
        // eslint-disable-next-line no-new-func
        const fn = new Function(`return (async () => { return (${code}); })()`);
        const r = await fn();
        try { return JSON.stringify(r); } catch { return String(r); }
      }, step.eval).catch(async (e) => {
        // fall back to statement-style code
        return page.evaluate(async (code) => {
          // eslint-disable-next-line no-new-func
          const fn = new Function(`return (async () => { ${code} })()`);
          const r = await fn();
          try { return JSON.stringify(r); } catch { return String(r); }
        }, step.eval).catch((e2) => { console.log(`[eval-error] ${e2.message}`); return undefined; });
      });
      if (result !== undefined && result !== 'undefined') console.log(`[eval] ${result}`);
    } else if (step.click) {
      await page.click(step.click, { timeout });
    } else if (step.hover) {
      await page.hover(step.hover, { timeout });
    } else if (step.mouse) {
      await page.mouse.move(step.mouse[0], step.mouse[1], { steps: 4 });
    } else if (step.clickAt) {
      await page.mouse.click(step.clickAt[0], step.clickAt[1]);
    } else if (step.scrollTo) {
      await page.locator(step.scrollTo).first().scrollIntoViewIfNeeded();
      await page.evaluate((sel) => {
        const el = document.querySelector(sel);
        if (el) el.scrollIntoView({ block: 'start', behavior: 'instant' });
      }, step.scrollTo);
    } else if (step.key) {
      await page.keyboard.press(step.key);
    } else if (step.shot) {
      fs.mkdirSync(path.dirname(path.resolve(step.shot)), { recursive: true });
      if (step.selector) {
        await page.locator(step.selector).first().screenshot({ path: step.shot });
      } else {
        await page.screenshot({ path: step.shot, fullPage: !!step.full });
      }
      console.log(`[shot] ${path.resolve(step.shot)}`);
    }
  }
  await context.close();
} catch (e) {
  console.error(`[shot-error] ${e.message}`);
  exitCode = 1;
} finally {
  await browser.close();
}
process.exit(exitCode);
