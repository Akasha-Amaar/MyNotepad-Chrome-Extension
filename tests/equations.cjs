// Run with Playwright installed and its Chromium build available:
// node --test tests/equations.cjs
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');

test('floating capture, persistence, rendering and PDF', async t => {
  const extension = path.resolve(__dirname, '..');
  const context = await chromium.launchPersistentContext('', {
    channel: 'chromium', headless: true,
    args: ['--disable-extensions-except=' + extension, '--load-extension=' + extension]
  });
  t.after(() => context.close());
  const worker = context.serviceWorkers()[0] || await context.waitForEvent('serviceworker');
  const base = worker.url().slice(0, worker.url().lastIndexOf('/'));
  const page = await context.newPage();
  const popup = await context.newPage();
  const errors = [];
  popup.on('pageerror', error => errors.push(error.message));
  popup.on('requestfailed', request => errors.push(request.url()));
  const external = [];
  await context.route(/^https?:/, route => {
    if (route.request().url() === 'http://fixture.test/') {
      return route.fulfill({ contentType: 'text/html', body: '<!doctype html><main></main>' });
    }
    external.push(route.request().url());
    return route.abort();
  });
  await page.goto('http://fixture.test/');
  await popup.goto(base + '/popup/popup.html');
  await popup.waitForFunction(() => document.querySelector('#current-notepad-title').textContent === 'Default');
  const editor = popup.locator('#notes-container');
  const notes = () => worker.evaluate(async () => (await chrome.storage.local.get('notepads')).notepads);
  await worker.evaluate(() => chrome.storage.local.set({
    notepads: { Old: '<b>Existing</b><img alt="saved image">', Other: { content: 'untouched', color: 'cream' } },
    activeNotepad: 'Old'
  }));

  async function capture(html, start, end) {
    const before = JSON.stringify(await notes());
    await page.evaluate(({ html, start, end }) => {
      const fixture = document.querySelector('main');
      fixture.innerHTML = html;
      const range = document.createRange();
      range.selectNodeContents(fixture);
      if (start) range.setStart(fixture.querySelector(start[0]).firstChild, start[1]);
      if (end) range.setEnd(fixture.querySelector(end[0]).firstChild, end[1]);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      fixture.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, clientX: 30, clientY: 40 }));
    }, { html, start, end });
    await page.locator('#my-notepad-icon').click();
    await popup.waitForFunction(async before => JSON.stringify((await chrome.storage.local.get('notepads')).notepads) !== before, before);
    return (await notes()).Old.content;
  }

  await t.test('plain text, escaping, selection bounds and legacy note upgrade', async () => {
    const stored = await capture('<p>prefix &lt;b&gt;ordinary&lt;/b&gt; suffix</p>', ['p', 7], ['p', 22]);
    assert.match(stored, /<div>&lt;b&gt;ordinary&lt;\/b&gt;<\/div>$/);
    assert.ok(stored.startsWith('<b>Existing</b><img'));
    assert.equal((await notes()).Other.content, 'untouched');
  });

  const fraction = String.raw`\frac{1}{1+\frac{a}{b}}`;
  const matrix = String.raw`\begin{pmatrix}a&b\\c&d\end{pmatrix}`;
  function katex(tex) {
    return `<span class="katex"><span class="katex-mathml"><math><semantics><mi>x</mi><annotation encoding="application/x-tex">${tex}</annotation></semantics></math></span><span class="katex-html" aria-hidden="true">visual copy</span></span>`;
  }
  await t.test('mixed order, inline nested fraction and standalone matrix', async () => {
    await capture(`<p>First ${katex(fraction)} then <span class="math-block" data-math="${matrix}"><span class="katex">matrix glyphs</span></span> last.</p>`);
    const html = (await notes()).Old.content;
    assert.ok(!html.includes('visual copy') && !html.includes('matrix glyphs'));
    await popup.reload();
    await editor.locator('svg').nth(1).waitFor();
    assert.deepEqual(await editor.locator('[data-note-math]').evaluateAll(nodes =>
      nodes.map(n => [n.dataset.source, n.dataset.display])), [[fraction, 'inline'], [matrix, 'block']]);
    assert.deepEqual(await editor.locator('div').last().evaluate(n =>
      [...n.childNodes].map(n => n.dataset?.source ?? n.textContent)), ['First ', fraction, ' then ', matrix, ' last.']);
    assert.equal(await editor.locator('[data-mml-node="mfrac"]').count(), 2);
    assert.equal(await editor.locator('[data-mml-node="mtd"]').count(), 4);
    assert.equal(await editor.locator('mjx-assistive-mml, .katex-html').count(), 0);
  });

  await t.test('partial selection inside glyphs and across adjacent equations', async () => {
    const html = await capture(katex('x_1') + '<em> plus </em>' + katex('y^2'),
      ['.katex-html', 3], ['.katex:last-child .katex-html', 5]);
    assert.match(html, /"inline">x_1<\/span> plus <span[^>]+>y\^2<\/span><\/div>$/);
    const inside = await capture('<p>before ' + katex('z') + ' after</p>', ['.katex-html', 2], ['.katex-html', 3]);
    assert.match(inside, /<div><span[^>]+>z<\/span><\/div>$/);
  });

  await t.test('glyph-only selection, accessible LaTeX and repeated equations', async () => {
    const formula = '<span role="math" aria-label="\\(x_1\\)"><svg width="20" height="10"><path d="M0 0 L10 8"/></svg></span>';
    const html = await capture(formula + formula);
    assert.ok(html.endsWith('<div>' + '<span data-note-math="tex" data-display="inline">x_1</span>'.repeat(2) + '</div>'));
    await page.evaluate(() => {
      getSelection().collapse(document.querySelector('main'), 0);
      document.querySelector('main').dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
    });
    await page.waitForTimeout(40); // Content script waits 10 ms after mouseup.
    assert.equal(await page.locator('#my-notepad-icon').count(), 0);
  });

  await t.test('MathJax assistive MathML, standalone MathML and legacy TeX scripts', async () => {
    const mml = '<math display="block"><mfrac><msup><mi>α</mi><mn>2</mn></msup><msub><mi>β</mi><mn>1</mn></msub></mfrac></math>';
    await capture('<mjx-container display="true"><mjx-math>duplicate</mjx-math><mjx-assistive-mml>' + mml + '</mjx-assistive-mml></mjx-container>' +
      '<span class="MathJax_Preview">preview</span><span class="MathJax">duplicate</span><script type="math/tex; mode=display">a+b</script>' +
      '<math><msqrt><mi>x</mi></msqrt></math>');
    await popup.reload();
    await editor.locator('[data-mml-node="msqrt"]').waitFor();
    assert.equal(await editor.locator('[data-note-math="mathml"] svg').count(), 2);
    assert.equal(await editor.locator('[data-source="a+b"][data-display="block"] svg').count(), 1);
    assert.doesNotMatch((await notes()).Old.content, /duplicate|preview/);
  });

  await t.test('source attributes, operators, accessibility labels and safe fallbacks', async () => {
    const operators = String.raw`\int_0^1 \sum_{i=1}^{n} \vec{\alpha}_i^2\,dx`;
    await capture(String.raw`<span data-math-source="${operators}">glyphs</span><span role="math" aria-label="spoken formula"></span><span data-tex="\unknowncommand">glyph</span>` +
      '<math><mi href="https://invalid.test/" onclick="bad()">x</mi><annotation-xml encoding="text/html"><b>forbidden</b></annotation-xml></math>');
    await popup.reload();
    await editor.locator('[data-mml-node="mover"]').waitFor();
    const stored = (await notes()).Old.content;
    assert.doesNotMatch(stored, /onclick|invalid\.test|forbidden|glyphs/);
    assert.match(stored, /spoken formula/);
    assert.equal(await editor.locator('[data-note-math]').filter({ hasText: '\\unknowncommand' }).innerText(), '\\unknowncommand');
  });

  await t.test('edit equation and prose, format, switch and reopen', async () => {
    popup.once('dialog', dialog => dialog.accept('x^3'));
    await editor.locator('[data-source="z"]').dblclick();
    await popup.waitForFunction(async () => (await chrome.storage.local.get('notepads')).notepads.Old.content.includes('x^3'));
    await editor.focus();
    await popup.keyboard.press('Control+End');
    await popup.locator('#bold-btn').click();
    await popup.keyboard.type('edited prose');
    await popup.waitForFunction(async () => (await chrome.storage.local.get('notepads')).notepads.Old.content.includes('edited prose'));
    assert.doesNotMatch((await notes()).Old.content, /<svg|mjx-container|data-source=/);
    await popup.getByText('Other', { exact: true }).click();
    await popup.waitForFunction(() => document.querySelector('#notes-container').textContent === 'untouched');
    await popup.getByText('Old', { exact: true }).click();
    await popup.reload();
    await editor.locator('[data-source="x^3"] svg').waitFor();
    assert.match(await editor.innerText(), /edited prose/);
    assert.equal(await editor.locator('img[alt="saved image"]').count(), 1);
  });

  await t.test('download rendered PDF', async () => {
    const download = popup.waitForEvent('download');
    await popup.locator('#download-pdf-btn').click();
    const file = await download;
    assert.equal(file.suggestedFilename(), 'Old.pdf');
    assert.equal(await file.failure(), null);
    const bytes = await fs.readFile(await file.path());
    assert.match(bytes.subarray(0, 8).toString(), /^%PDF-/);
    if (process.env.NOTEPAD_TEST_PDF) await file.saveAs(process.env.NOTEPAD_TEST_PDF);
  });
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
});
