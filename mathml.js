// Rebuild presentation MathML from a small vocabulary. Never import page nodes,
// styles, links, IDs, event handlers, or annotation-xml into the editor.
const cleanMathML = (() => {
  const namespace = 'http://www.w3.org/1998/Math/MathML';
  const tags = new Set(('math mrow mi mn mo mtext ms mspace mfrac msqrt mroot msub msup ' +
    'msubsup munder mover munderover mmultiscripts mprescripts none mtable mtr mlabeledtr ' +
    'mtd mstyle mpadded mphantom menclose mfenced').split(' '));
  const attributes = new Set(('display displaystyle scriptlevel mathvariant stretchy symmetric ' +
    'fence separator largeop movablelimits accent accentunder form linethickness bevelled ' +
    'lspace rspace minsize maxsize rowalign columnalign rowspacing columnspacing rowlines ' +
    'columnlines columnspan rowspan frame notation open close separators').split(' '));

  function copy(node) {
    if (node.nodeType === Node.TEXT_NODE) return document.createTextNode(node.data);
    if (node.namespaceURI !== namespace) return null;
    if (node.localName === 'semantics') {
      return node.firstElementChild && copy(node.firstElementChild);
    }
    if (!tags.has(node.localName)) return null;
    const element = document.createElementNS(namespace, node.localName);
    for (const { name, value } of node.attributes) {
      if (attributes.has(name)) element.setAttribute(name, value);
    }
    for (const child of node.childNodes) {
      const result = copy(child);
      if (result) element.append(result);
    }
    return element;
  }

  return (math) => {
    if (math?.localName !== 'math') return '';
    const safe = copy(math);
    return safe?.firstElementChild ? new XMLSerializer().serializeToString(safe) : '';
  };
})();
