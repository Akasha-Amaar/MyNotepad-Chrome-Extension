// This function runs when the extension is first installed or updated.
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

// A single, reusable, and robust function to save data.
async function saveData(dataHtml) {
  const result = await chrome.storage.local.get(['notepads', 'activeNotepad']);
  let notepads = result.notepads || {};
  let activeNotepad = result.activeNotepad;

  // Step 1: Handle a completely uninitialized/empty storage state.
  if (Object.keys(notepads).length === 0) {
    notepads = { 'Default': { content: '', color: 'white' } };
    activeNotepad = 'Default';
  }

  // Step 2: Validate the activeNotepad. If it's invalid (e.g., deleted), pick the first available one.
  if (!activeNotepad || !notepads.hasOwnProperty(activeNotepad)) {
    activeNotepad = Object.keys(notepads)[0];
  }

  // Step 3: Now we have a guaranteed valid activeNotepad. Get its data.
  let activeData = notepads[activeNotepad];
  let currentContent = '';

  // Step 4: **CRITICAL** Check the format of the data and ensure currentContent is a string.
  if (typeof activeData === 'string') {
    // Case A: Handle old data that is just a string.
    currentContent = activeData;
    // Immediately upgrade this notepad's structure in memory for this save operation.
    notepads[activeNotepad] = { content: currentContent, color: 'white' };
  } else if (activeData && typeof activeData.content === 'string') {
    // Case B: Handle new data that is an object with a 'content' property.
    currentContent = activeData.content;
  } else {
    // Case C: Handle corrupted or unexpected data by safely resetting it.
    currentContent = '';
    // Also fix the data structure if it's a broken object.
    notepads[activeNotepad] = { content: '', color: 'white' };
  }
  
  // Step 5: Perform the modification on the guaranteed string.
  const visibleText = currentContent.replace(/<[^>]*>/g, '').trim();

  if (visibleText.length > 0) {
    notepads[activeNotepad].content += "<br>" + dataHtml;
  } else {
    notepads[activeNotepad].content = dataHtml;
  }

  // Step 6: Save the modified (and possibly upgraded) notepads object.
  await chrome.storage.local.set({ notepads: notepads, activeNotepad: activeNotepad });
  console.log('Data saved to notepad:', activeNotepad);
}