// This function runs when the extension is installed or updated.
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "saveImageToNotepad",
    title: "Save Image to MyNotepad",
    contexts: ["image"]
  });
});

// Listener for when the context menu item is clicked
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "saveImageToNotepad" && info.srcUrl) {
    saveData(`<img src="${info.srcUrl}" style="max-width:100%; display:block;">`);
  }
});

// Listener for messages from the content script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'saveNote' && message.text) {
    saveData(`<div>${message.text}</div>`);
  }
  return true;
});

// A single, reusable function to save data to the active notepad.
async function saveData(dataHtml) {
  const result = await chrome.storage.local.get(['notepads', 'activeNotepad']);
  let notepads = result.notepads || { 'Default': '' };
  let activeNotepad = result.activeNotepad || 'Default';

  // Ensure the active notepad exists.
  if (!notepads.hasOwnProperty(activeNotepad)) {
    activeNotepad = Object.keys(notepads)[0] || 'Default';
    if (!notepads.hasOwnProperty(activeNotepad)) {
        notepads[activeNotepad] = '';
    }
  }

  const currentContent = notepads[activeNotepad] || '';

  // --- THIS IS THE NEW, MORE ROBUST FIX ---
  // We check if the notepad is visually empty by stripping all HTML tags
  // and whitespace. If nothing is left, we treat it as empty.
  const visibleText = currentContent.replace(/<[^>]*>/g, '').trim();

  if (visibleText.length > 0) {
    // If there's visible text, add a separator BEFORE the new content.
    notepads[activeNotepad] += "<br>" + dataHtml;
  } else {
    // Otherwise, just overwrite the content (which might be <br> etc.)
    // with the new, clean data.
    notepads[activeNotepad] = dataHtml;
  }

  // Save the updated notepads object back to storage.
  await chrome.storage.local.set({ notepads: notepads });
  console.log('Data saved to notepad:', activeNotepad);
}