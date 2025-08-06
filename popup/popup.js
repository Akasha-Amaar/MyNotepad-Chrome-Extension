document.addEventListener('DOMContentLoaded', () => {
  // --- Element Selections (no changes) ---
  const notepadSelect = document.getElementById('notepad-select');
  const addBtn = document.getElementById('add-notepad-btn');
  const deleteBtn = document.getElementById('delete-notepad-btn');
  const notesContainer = document.getElementById('notes-container');
  const boldBtn = document.getElementById('bold-btn');
  const italicBtn = document.getElementById('italic-btn');
  const underlineBtn = document.getElementById('underline-btn');
  const listBtn = document.getElementById('list-btn');
  const fontSizeSelect = document.getElementById('font-size-select');

  let currentNotepads = {};
  let activeNotepad = '';

  // --- Functions to load and save (no changes) ---
  async function loadNotepads() {
    const result = await chrome.storage.local.get(['notepads', 'activeNotepad']);
    currentNotepads = result.notepads || { 'Default': '' };
    activeNotepad = result.activeNotepad || 'Default';
    if (!currentNotepads.hasOwnProperty(activeNotepad)) {
      activeNotepad = Object.keys(currentNotepads)[0];
    }
    notepadSelect.innerHTML = '';
    Object.keys(currentNotepads).forEach(name => {
      const option = document.createElement('option');
      option.value = name;
      option.textContent = name;
      notepadSelect.appendChild(option);
    });
    notepadSelect.value = activeNotepad;
    notesContainer.innerHTML = currentNotepads[activeNotepad] || '';
    updateToolbarState();
  }

  async function saveNotepads() {
    currentNotepads[activeNotepad] = notesContainer.innerHTML;
    await chrome.storage.local.set({
      notepads: currentNotepads,
      activeNotepad: activeNotepad
    });
  }

  // --- Notepad Management Listeners ---
  addBtn.addEventListener('click', async () => {
    const newName = prompt('Enter a name for the new notepad:');
    if (newName && !currentNotepads.hasOwnProperty(newName)) {
      currentNotepads[newName] = '';
      activeNotepad = newName;
      await chrome.storage.local.set({
        notepads: currentNotepads,
        activeNotepad: activeNotepad
      });
      await loadNotepads();
    } else if (newName) {
      alert('A notepad with that name already exists.');
    }
  });

  deleteBtn.addEventListener('click', async () => {
    if (Object.keys(currentNotepads).length <= 1) { alert('You cannot delete the last notepad.'); return; }
    if (confirm(`Are you sure you want to delete the "${activeNotepad}" notepad?`)) {
      delete currentNotepads[activeNotepad];
      activeNotepad = Object.keys(currentNotepads)[0];
      await saveNotepads();
      await loadNotepads();
    }
  });

  // --- THIS IS THE FIX ---
  notepadSelect.addEventListener('change', async () => {
    // 1. Update the active notepad variable.
    activeNotepad = notepadSelect.value;
    // 2. Display the content of the newly selected notepad.
    notesContainer.innerHTML = currentNotepads[activeNotepad] || '';
    // 3. Update the toolbar to reflect its state.
    updateToolbarState();
    // 4. CRUCIAL: Save the fact that we have a new active notepad.
    await saveNotepads();
  });

  // This listener saves content changes when you type.
  notesContainer.addEventListener('input', saveNotepads);

  // --- Formatting and Toolbar Logic (no changes) ---
  function updateToolbarState() {
    const blockType = document.queryCommandValue('formatBlock');
    if (fontSizeSelect.querySelector(`option[value="${blockType}"]`)) {
      fontSizeSelect.value = blockType;
    } else {
      fontSizeSelect.value = "p"; // Default to "Normal"
    }
  }
  
  function formatText(command, value = null) {
    notesContainer.focus();
    document.execCommand(command, false, value);
    updateToolbarState();
  }

  boldBtn.addEventListener('click', () => formatText('bold'));
  italicBtn.addEventListener('click', () => formatText('italic'));
  underlineBtn.addEventListener('click', () => formatText('underline'));
  listBtn.addEventListener('click', () => formatText('insertUnorderedList'));
  fontSizeSelect.addEventListener('change', () => {
    const size = fontSizeSelect.value;
    if (size) formatText('formatBlock', size);
  });
  
  notesContainer.addEventListener('keyup', updateToolbarState);
  notesContainer.addEventListener('click', updateToolbarState);

  // --- Initial Load ---
  loadNotepads();
});