document.addEventListener('DOMContentLoaded', () => {
  // --- Element Selections (no changes) ---
  const sidebar = document.getElementById('sidebar');
  const toggleSidebarBtn = document.getElementById('toggle-sidebar-btn');
  const notepadList = document.getElementById('notepad-list');
  const currentNotepadTitle = document.getElementById('current-notepad-title');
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

  // --- REWRITTEN loadNotepads function ---
  async function loadNotepads() {
    const result = await chrome.storage.local.get(['notepads', 'activeNotepad']);
    currentNotepads = result.notepads || { 'Default': '' };
    activeNotepad = result.activeNotepad || 'Default';
    if (!currentNotepads.hasOwnProperty(activeNotepad)) {
      activeNotepad = Object.keys(currentNotepads)[0];
    }

    notepadList.innerHTML = '';
    Object.keys(currentNotepads).forEach(name => {
      const listItem = document.createElement('li');
      listItem.textContent = name;
      listItem.dataset.notepadName = name;
      
      if (name === activeNotepad) {
        listItem.classList.add('active');
      }

      // --- THIS IS THE FIX ---
      listItem.addEventListener('click', async () => {
        // If the clicked notepad is already the active one, do nothing.
        if (activeNotepad === name) {
          return;
        }

        // 1. Set the new active notepad name.
        activeNotepad = name;

        // 2. Save this change of active notepad to storage.
        //    We are NOT calling the generic saveNotepads() function here.
        await chrome.storage.local.set({ activeNotepad: activeNotepad });
        
        // 3. Reload the entire UI to correctly display the new notepad's content.
        await loadNotepads();
      });
      
      notepadList.appendChild(listItem);
    });

    currentNotepadTitle.textContent = activeNotepad;
    notesContainer.innerHTML = currentNotepads[activeNotepad] || '';
    updateToolbarState();
  }

  async function saveNotepads() {
    // This function is now ONLY for saving content when the user types.
    currentNotepads[activeNotepad] = notesContainer.innerHTML;
    await chrome.storage.local.set({
      notepads: currentNotepads,
    });
  }

  // --- Event Listeners ---
  
  toggleSidebarBtn.addEventListener('click', () => {
    sidebar.classList.toggle('minimized');
  });

  addBtn.addEventListener('click', async () => {
    const newName = prompt('Enter a name for the new notepad:');
    if (newName && !currentNotepads.hasOwnProperty(newName)) {
      currentNotepads[newName] = '';
      activeNotepad = newName;
      // Correctly saves the new empty state and new active name
      await chrome.storage.local.set({ notepads: currentNotepads, activeNotepad: activeNotepad });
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
      // Save the state after deletion
      await chrome.storage.local.set({ notepads: currentNotepads, activeNotepad: activeNotepad });
      await loadNotepads();
    }
  });

  notesContainer.addEventListener('input', saveNotepads);

  // --- Formatting and Toolbar Logic (no changes here) ---
  function updateToolbarState() { /* ... same as before ... */ }
  function formatText(command, value = null) { /* ... same as before ... */ }
  // (All the listeners for bold, italic, etc. are the same)
  function updateToolbarState() {
    const blockType = document.queryCommandValue('formatBlock');
    if (fontSizeSelect.querySelector(`option[value="${blockType}"]`)) {
      fontSizeSelect.value = blockType;
    } else {
      fontSizeSelect.value = "p";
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