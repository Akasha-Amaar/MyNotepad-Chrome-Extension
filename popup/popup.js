document.addEventListener('DOMContentLoaded', () => {
  // --- Element Selections (no changes) ---
  const mainLayout = document.querySelector('.main-layout');
  const sidebar = document.getElementById('sidebar');
  const toggleSidebarBtn = document.getElementById('toggle-sidebar-btn');
  const notepadList = document.getElementById('notepad-list');
  const contentArea = document.getElementById('content-area');
  const currentNotepadTitle = document.getElementById('current-notepad-title');
  const addBtn = document.getElementById('add-notepad-btn');
  const deleteBtn = document.getElementById('delete-notepad-btn');
  const notesContainer = document.getElementById('notes-container');
  const colorPickerTrigger = document.getElementById('color-picker-trigger');
  const colorPalette = document.getElementById('color-palette');
  const colorSwatches = document.querySelectorAll('.color-swatch');
  const boldBtn = document.getElementById('bold-btn');
  const italicBtn = document.getElementById('italic-btn');
  const underlineBtn = document.getElementById('underline-btn');
  const strikethroughBtn = document.getElementById('strikethrough-btn');
  const listBtn = document.getElementById('list-btn');
  const fontSizeSelect = document.getElementById('font-size-select');
  const downloadPdfBtn = document.getElementById('download-pdf-btn');

  let currentNotepads = {};
  let activeNotepad = '';

  const colorMap = {
    white: { bg: '#ffffff', text: '#212529' },
    lightred: { bg: '#ffebee', text: '#424242' },
    pink: { bg: '#fce4ec', text: '#424242' },
    yellow: { bg: '#fffde7', text: '#424242' },
    lightblue: { bg: '#e3f2fd', text: '#424242' },
    lightgreen: { bg: '#e8f5e9', text: '#424242' },
    cream: { bg: '#fdfbeA', text: '#424242' },
    gray: { bg: '#eceff1', text: '#263238' }
  };

  // --- Core Notepad Functions (with 'pink' default) ---
  async function loadNotepads() {
    const result = await chrome.storage.local.get(['notepads', 'activeNotepad']);
    let rawNotepads = result.notepads || { 'Default': { content: '', color: 'pink' } };

    currentNotepads = {};
    Object.keys(rawNotepads).forEach(name => {
      if (typeof rawNotepads[name] === 'string') {
        currentNotepads[name] = { content: rawNotepads[name], color: 'pink' };
      } else {
        currentNotepads[name] = rawNotepads[name];
      }
    });

    activeNotepad = result.activeNotepad || 'Default';
    if (!currentNotepads[activeNotepad]) {
      activeNotepad = Object.keys(currentNotepads)[0];
    }
    
    notepadList.innerHTML = '';
    Object.keys(currentNotepads).forEach(name => {
      const notepadData = currentNotepads[name];
      const listItem = document.createElement('li');
      listItem.textContent = name;
      const colors = colorMap[notepadData.color] || colorMap.pink;
      listItem.style.backgroundColor = colors.bg;
      listItem.style.color = colors.text;
      if (name === activeNotepad) { listItem.classList.add('active'); }
      listItem.addEventListener('click', async () => {
        if (activeNotepad === name) return;
        activeNotepad = name;
        await chrome.storage.local.set({ activeNotepad });
        await loadNotepads();
      });
      notepadList.appendChild(listItem);
    });

    const activeNotepadData = currentNotepads[activeNotepad];
    mainLayout.className = "main-layout color-" + (activeNotepadData.color || 'pink');
    currentNotepadTitle.textContent = activeNotepad;
    notesContainer.innerHTML = activeNotepadData.content || '';
    noteMath.renderAll(notesContainer);
    updateToolbarState();
  }

  async function saveActiveNotepadContent() {
    if (!activeNotepad || !currentNotepads[activeNotepad]) return;
    currentNotepads[activeNotepad].content = noteMath.serialize(notesContainer);
    await chrome.storage.local.set({ notepads: currentNotepads });
  }

  // --- Event Listeners ---
  addBtn.addEventListener('click', async () => {
    const newName = prompt('Enter a name for the new notepad:');
    if (newName && !currentNotepads[newName]) {
      currentNotepads[newName] = { content: '', color: 'pink' };
      activeNotepad = newName;
      await chrome.storage.local.set({ notepads: currentNotepads, activeNotepad });
      await loadNotepads();
    } else if (newName) {
      alert('A notepad with that name already exists.');
    }
  });

  deleteBtn.addEventListener('click', async () => {
    if (Object.keys(currentNotepads).length <= 1) { return; }
    if (confirm(`Are you sure you want to delete "${activeNotepad}"?`)) {
      delete currentNotepads[activeNotepad];
      activeNotepad = Object.keys(currentNotepads)[0];
      await chrome.storage.local.set({ notepads: currentNotepads, activeNotepad });
      await loadNotepads();
    }
  });

  notesContainer.addEventListener('input', saveActiveNotepadContent);
  notesContainer.addEventListener('dblclick', event => {
    if (noteMath.edit(event)) saveActiveNotepadContent();
  });
  toggleSidebarBtn.addEventListener('click', () => sidebar.classList.toggle('minimized'));

  colorPickerTrigger.addEventListener('click', (e) => {
    e.stopPropagation();
    colorPalette.classList.toggle('hidden');
  });

  colorSwatches.forEach(swatch => {
    swatch.addEventListener('click', async () => {
      const newColor = swatch.dataset.color;
      currentNotepads[activeNotepad].color = newColor;
      await chrome.storage.local.set({ notepads: currentNotepads });
      colorPalette.classList.add('hidden');
      await loadNotepads();
    });
  });

  document.addEventListener('click', () => {
    if (!colorPalette.classList.contains('hidden')) {
      colorPalette.classList.add('hidden');
    }
  });

  // --- Download PDF Logic (Updated) ---
  downloadPdfBtn.addEventListener('click', () => {
    const noteTitle = activeNotepad || "My Note";
    const element = notesContainer;
    
    const titleElement = document.createElement('h1');
    titleElement.textContent = noteTitle;
    
    const contentForPdf = document.createElement('div');
    contentForPdf.appendChild(titleElement);
    contentForPdf.append(...element.cloneNode(true).childNodes);
    
    const options = {
      margin:       1,
      filename:     `${noteTitle}.pdf`,
      image:        { type: 'jpeg', quality: 0.98 },
      html2canvas:  { scale: 2, useCORS: true }, // <-- THIS IS THE FIX
      jsPDF:        { unit: 'in', format: 'letter', orientation: 'portrait' }
    };

    html2pdf().from(contentForPdf).set(options).save();
  });

  // --- Formatting Logic (Unchanged) ---
  function updateToolbarState() {
    const blockType = document.queryCommandValue('formatBlock');
    if (fontSizeSelect.querySelector(`option[value="${blockType}"]`)) { fontSizeSelect.value = blockType; } 
    else { fontSizeSelect.value = "p"; }
  }
  function formatText(command, value = null) {
    notesContainer.focus();
    document.execCommand(command, false, value);
    updateToolbarState();
  }
  boldBtn.addEventListener('click', () => formatText('bold'));
  italicBtn.addEventListener('click', () => formatText('italic'));
  underlineBtn.addEventListener('click', () => formatText('underline'));
  strikethroughBtn.addEventListener('click', () => formatText('strikethrough'));
  listBtn.addEventListener('click', () => formatText('insertUnorderedList'));
  fontSizeSelect.addEventListener('change', () => {
    const size = fontSizeSelect.value;
    if (size) formatText('formatBlock', size);
  });
  notesContainer.addEventListener('keyup', updateToolbarState);
  notesContainer.addEventListener('click', updateToolbarState);

  // --- Initial Load ---
  async function initialize() {
    await MathJax.startup.promise;
    await loadNotepads();
  }

  initialize();
});
