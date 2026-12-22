chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'saveImageToNotepad',
    title: 'Save Image to MyNotepad',
    contexts: ['image']
  });
});

function escapeHTML(value) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function selectionHTML(parts) {
  if (!Array.isArray(parts)) return '';
  const content = parts.map(part => {
    if (typeof part?.value !== 'string' || !part.value) return '';
    const value = escapeHTML(part.value);
    if (part.type === 'text') return value.replace(/\r\n?|\n/g, '<br>');
    if (part.type !== 'tex' && part.type !== 'mathml') return '';
    const display = part.display === true ? 'block' : 'inline';
    return `<span data-note-math="${part.type}" data-display="${display}">${value}</span>`;
  }).join('');
  return content && `<div>${content}</div>`;
}

chrome.contextMenus.onClicked.addListener(info => {
  if (info.menuItemId === 'saveImageToNotepad' && info.srcUrl) {
    appendToActiveNote(`<img src="${escapeHTML(info.srcUrl)}" style="max-width:100%; display:block;">`).catch(console.error);
  }
});

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (message.action !== 'saveNote') return;
  const html = selectionHTML(message.parts);
  if (!html) return;
  appendToActiveNote(html).then(() => respond({ saved: true }), error => {
    console.error('Could not save selection', error);
    respond({ saved: false });
  });
  return true;
});

// Serialize read-modify-write operations when multiple tabs capture at once.
let pendingSave = Promise.resolve();
function appendToActiveNote(html) {
  const operation = pendingSave.then(async () => {
    const result = await chrome.storage.local.get(['notepads', 'activeNotepad']);
    const notepads = result.notepads || {};
    const names = Object.keys(notepads);
    const activeNotepad = Object.hasOwn(notepads, result.activeNotepad)
      ? result.activeNotepad : names[0] || 'Default';
    const old = notepads[activeNotepad];
    const note = old && typeof old === 'object' ? old : { content: old, color: 'white' };
    const previous = typeof note.content === 'string' ? note.content : '';
    note.content = previous ? previous + '<br>' + html : html;
    notepads[activeNotepad] = note;
    await chrome.storage.local.set({ notepads, activeNotepad });
  });
  pendingSave = operation.catch(() => {});
  return operation;
}
