let notepadIcon = null;

// This function is the only one that should interact with the page's DOM
// to create elements. This is why it must be in the content script.
function escapeHTML(str) {
    const div = document.createElement('div');
    div.appendChild(document.createTextNode(str));
    return div.innerHTML;
}

// Function to safely remove the icon from the page.
function removeIcon() {
  if (notepadIcon) {
    notepadIcon.remove();
    notepadIcon = null;
  }
}

// Listen for when the user releases the mouse button.
document.addEventListener('mouseup', (event) => {
  // Do nothing if the user is clicking on our own icon.
  if (event.target && event.target.id === 'my-notepad-icon') {
    return;
  }

  // Use a tiny delay to allow the browser to register the selection.
  setTimeout(() => {
    const selection = window.getSelection();
    if (!selection) return;

    const selectedText = selection.toString().trim();
    
    // Always remove a previous icon before deciding to show a new one.
    removeIcon();

    if (selectedText.length > 0) {
      // Create the icon image element.
      notepadIcon = document.createElement('img');
      // Set the correct path to the icon inside our 'icons' folder.
      notepadIcon.src = chrome.runtime.getURL('icons/icon32.png');
      notepadIcon.id = 'my-notepad-icon'; // Use a specific ID.
      
      // Style the icon to be a floating button.
      notepadIcon.style.position = 'absolute';
      notepadIcon.style.left = `${event.pageX + 5}px`;
      notepadIcon.style.top = `${event.pageY + 5}px`;
      notepadIcon.style.cursor = 'pointer';
      notepadIcon.style.zIndex = '999999';
      notepadIcon.style.width = '24px';
      notepadIcon.style.height = '24px';
      notepadIcon.style.border = '1px solid #ddd';
      notepadIcon.style.borderRadius = '50%';
      notepadIcon.style.backgroundColor = 'white';
      notepadIcon.style.padding = '4px';
      
      // Add the icon to the page.
      document.body.appendChild(notepadIcon);

      // --- This is the action listener ---
      notepadIcon.addEventListener('click', (clickEvent) => {
        // Stop the click from bubbling up to the 'mouseup' listener.
        clickEvent.stopPropagation();
        
        // 1. Escape the text to make it safe.
        const safeText = escapeHTML(selectedText);
        
        // 2. Send the safe text to the background script to be saved.
        chrome.runtime.sendMessage({ action: 'saveNote', text: safeText });

        // 3. Clean up the icon.
        removeIcon();
      });
    }
  }, 10);
});

// If the user clicks anywhere else on the page, remove the icon.
document.addEventListener('mousedown', (event) => {
  if (notepadIcon && event.target.id !== 'my-notepad-icon') {
    removeIcon();
  }
});