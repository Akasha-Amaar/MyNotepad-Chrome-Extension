// Configuration must precede the bundled MathJax 3.2.2 tex-mml-svg component.
// Explicit conversions only. No page-wide scanning, menus, or package autoload.
window.MathJax = {
  startup: { typeset: false },
  options: { enableMenu: false, enableAssistiveMml: false },
  tex: {
    packages: ['base', 'ams'],
    formatError: (_jax, error) => { throw error; }
  },
  svg: { fontCache: 'none' }
};

const noteMath = (() => {
  const selector = 'span[data-note-math]';

  function render(marker) {
    const source = marker.dataset.source ?? marker.textContent;
    marker.dataset.source = source;
    marker.contentEditable = 'false';
    marker.title = 'Double-click to edit equation source';
    const display = marker.dataset.display === 'block';
    try {
      let output;
      if (marker.dataset.noteMath === 'tex') {
        output = MathJax.tex2svg(source, { display });
      } else {
        const math = new DOMParser().parseFromString(source, 'application/xml').documentElement;
        const safe = cleanMathML(math);
        if (!safe) throw new Error('Unsupported MathML');
        output = MathJax.mathml2svg(safe, { display });
      }
      if (output.querySelector('[data-mml-node="merror"]')) throw new Error('Unsupported equation');
      // Mount only the SVG. The combined component can also generate a sibling
      // accessibility tree, which the canvas PDF exporter would paint as text.
      const svg = output.querySelector('svg');
      svg.removeAttribute('aria-hidden');
      svg.setAttribute('role', 'math');
      svg.setAttribute('aria-label', source);
      marker.replaceChildren(svg);
    } catch {
      marker.textContent = source;
    }
  }

  function serialize(editor) {
    const copy = editor.cloneNode(true);
    for (const marker of copy.querySelectorAll(selector)) {
      marker.textContent = marker.dataset.source ?? marker.textContent;
      delete marker.dataset.source;
      marker.removeAttribute('contenteditable');
      marker.removeAttribute('title');
    }
    return copy.innerHTML;
  }

  function edit(event) {
    const marker = event.target.closest(selector);
    if (!marker) return false;
    const type = marker.dataset.noteMath === 'tex' ? 'LaTeX' : 'MathML';
    const source = prompt(`Edit ${type} equation`, marker.dataset.source);
    if (!source?.trim()) return false;
    marker.dataset.source = source;
    render(marker);
    return true;
  }

  return { renderAll: editor => editor.querySelectorAll(selector).forEach(render), serialize, edit };
})();
