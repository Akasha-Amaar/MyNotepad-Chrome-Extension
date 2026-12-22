// Work against the live Range. cloneContents() loses equation ancestors when a
// selection starts inside the visual glyphs or ends inside an accessibility layer.
const captureSelection = (() => {
  const sourceAttributes = ['data-math-source', 'data-math', 'data-latex', 'data-tex', 'data-formula'];
  const legacyFrame = '.MathJax, .MathJax_Display, .MathJax_SVG, .MathJax_SVG_Display, .mjx-chtml, .MJXc-display, .mjx-full-width';
  const texScript = 'script[type^="math/tex" i]';
  const roots = ['.katex', '.katex-display', 'mjx-container', 'math', '[role="math"]',
    '.mwe-math-element', 'img.mwe-math-fallback-image-inline', legacyFrame, texScript,
    ...sourceAttributes.map(name => '[' + name + ']')].join(',');
  const displaySelector = [
    '.katex-display', '.math-block', '.math-display', '.MathJax_Display', '.MathJax_SVG_Display',
    '.MJXc-display', '[display="block"]', '[display="true"]', '[data-math-type="block"]',
    '[data-math-type="display"]', '[data-math-display="block"]', '[data-math-display="true"]'
  ].join(',');
  const texAnnotation = ['application/x-tex', 'application/x-latex', 'text/latex', 'text/x-tex']
    .flatMap(encoding => ['annotation', 'annotation-xml'].map(tag => `${tag}[encoding="${encoding}" i]`)).join(',');

  function readEquation(root) {
    const math = root.matches('math') ? root : root.querySelector('math');
    let script = root.matches(texScript) ? root : null;
    if (root.matches(legacyFrame) && root.nextElementSibling?.matches(texScript)) {
      script = root.nextElementSibling;
    }
    const annotation = root.querySelector(texAnnotation);
    let source = annotation?.textContent.trim() || script?.textContent.trim();
    for (const attr of sourceAttributes) {
      if (source) break;
      source = (root.getAttribute(attr) || root.querySelector('[' + attr + ']')?.getAttribute(attr))?.trim();
    }
    const label = math?.getAttribute('alttext') || root.getAttribute('aria-label') ||
      root.querySelector('[aria-label]')?.getAttribute('aria-label') || root.getAttribute('alt') ||
      root.querySelector('img[alt]')?.alt || root.querySelector('svg title')?.textContent ||
      root.getAttribute('title');
    const display = Boolean(root.closest(displaySelector) || root.querySelector(displaySelector) ||
      /mode\s*=\s*display/i.test(script?.type || '') || getComputedStyle(root).display === 'block');
    // Accessibility labels may contain spoken prose. Only interpret explicitly
    // delimited labels (or ones containing a TeX command) as TeX.
    if (!source && label && /^(?:\$|\\\(|\\\[)|\\[a-zA-Z]+/.test(label)) source = label.trim();
    if (source) {
      const wrapped = source.match(/^\$\$([\s\S]*)\$\$$|^\\\[([\s\S]*)\\\]$|^\\\(([\s\S]*)\\\)$|^\$([^$]*)\$$/);
      return { type: 'tex', value: wrapped ? wrapped.slice(1).find(s => s !== undefined) : source,
        display: display || source.startsWith('$$') || source.startsWith('\\[') };
    }
    const safeMath = cleanMathML(math);
    if (safeMath) return { type: 'mathml', value: safeMath, display };
    const visual = root.querySelector('.katex-html, mjx-math') || root;
    return { type: 'text', value: label || visual.innerText?.trim() || visual.textContent.trim() || '[Equation]' };
  }

  function partsOf(range) {
    const parts = [];
    let hasEquation = false;
    function text(value) {
      const previous = parts.at(-1);
      if (previous?.type === 'text') previous.value += value;
      else if (value) parts.push({ type: 'text', value });
    }
    function lineBreak() {
      if (parts.length && !parts.at(-1).value.endsWith('\n')) text('\n');
    }
    function visit(node) {
      if (!range.intersectsNode(node)) return;
      if (node.nodeType === Node.TEXT_NODE) {
        const start = node === range.startContainer ? range.startOffset : 0;
        const end = node === range.endContainer ? range.endOffset : node.length;
        const value = node.data.slice(start, end);
        text(/^(pre|break-spaces)/.test(getComputedStyle(node.parentElement).whiteSpace)
          ? value : value.replace(/[\t\n\r ]+/g, ' '));
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      if (node.matches(texScript) && node.previousElementSibling?.matches(legacyFrame)) return;
      if (node.matches('script:not([type^="math/tex" i]), style, template, noscript, [hidden], .MathJax_Preview')) return;
      const style = getComputedStyle(node);
      if (node.matches(roots) && (node.matches(texScript) || style.display !== 'none')) {
        hasEquation = true;
        parts.push(readEquation(node));
        return;
      }
      if (style.display === 'none' || style.visibility === 'hidden' || node.getAttribute('aria-hidden') === 'true') return;
      if (node.matches('.sr-only, .visually-hidden, .screen-reader-only')) return;
      if (node.localName === 'br') { text('\n'); return; }
      const block = ['block', 'list-item', 'table-row', 'flex', 'grid'].includes(style.display);
      if (block) lineBreak();
      for (const child of node.childNodes) visit(child);
      if (block) lineBreak();
    }

    let root = range.commonAncestorContainer;
    for (let el = root.nodeType === Node.ELEMENT_NODE ? root : root.parentElement; el; el = el.parentElement) {
      if (el.matches(roots)) root = el;
    }
    visit(root);
    return hasEquation ? parts : null;
  }

  return (selection) => {
    if (!selection || !selection.rangeCount) return [];
    // Form controls expose their text selection through a separate browser API.
    if (document.activeElement?.matches('textarea, input') && selection.toString().trim()) {
      return [{ type: 'text', value: selection.toString().trim() }];
    }
    if (selection.isCollapsed) return [];
    // Keep Chrome's native visible-text/whitespace behavior for prose-only captures.
    const parts = partsOf(selection.getRangeAt(0)) ?? [{ type: 'text', value: selection.toString() }];
    if (parts[0]?.type === 'text') parts[0].value = parts[0].value.trimStart();
    if (parts.at(-1)?.type === 'text') parts.at(-1).value = parts.at(-1).value.trimEnd();
    return parts.filter(part => part.value);
  };
})();
