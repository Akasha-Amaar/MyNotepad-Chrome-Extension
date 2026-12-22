let notepadIcon = null;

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

    const parts = captureSelection(selection);
    
    // Always remove a previous icon before deciding to show a new one.
    removeIcon();

    if (parts.length > 0) {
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
        
        chrome.runtime.sendMessage({ action: 'saveNote', parts });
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
