# 📝 MyNotepad - Chrome Extension

![MyNotepad Logo](image.png)

**MyNotepad** is a powerful and intuitive Chrome extension designed to seamlessly integrate a flexible, feature-rich notepad directly into your browsing workflow.  

It eliminates the need to switch tabs or open separate applications to capture ideas, text snippets, and images. With MyNotepad, you can save important information without breaking your focus.  

The core philosophy of this extension is **contextual capture** and **deep personalization**. It stays out of your way until you need it, and when you do, it provides a beautiful, customizable environment for your notes.  

All data is stored privately and securely in your browser’s local storage, accessible with a single click.  

---

## ✨ Key Features

### 📝 Effortless Text & Image Capture
- **Highlight to Save** → Highlight any text on a webpage, and a small icon will appear. One click sends the selected text directly to your active notepad.  
- **Right-Click to Save** → Right-click on any image and select **“Save Image to MyNotepad”** from the context menu to add it instantly.  

### Mathematical equations

Highlight prose and equations together and click the floating icon. The Notepad keeps inline equations in the sentence and displays standalone equations on their own line. Selecting part of a formula captures the complete formula. Double-click an equation in the editor to edit its LaTeX or MathML source.

Capture recognizes KaTeX, MathJax, presentation MathML, and equation source attributes such as `data-math-source` and `data-math`. The popup renders formulas offline with the bundled MathJax 3.2.2 library. PDF export preserves their appearance. Unsupported TeX remains visible as source. For recognized equations without recoverable source, capture uses an accessible label or visible text when available.

### 🎨 Complete Visual Customization
- **Per-Notepad Coloring** → Assign one of 8 distinct color themes (Light Red, Pink, Blue, Gray, etc.) to each notepad.  
- **Synced UI** → The entire interface (sidebar + editor) dynamically adapts to the selected notepad’s theme.  
- **Collapsible Sidebar** → Sleek, animated sidebar listing all notepads, which can be minimized for focus.  

### 🗂️ Multi-Notepad Organization
- Create and name multiple notepads for different tasks.  
- Sidebar shows a clear, color-coded list of notes for easy navigation.  
- Add or delete notepads via a clean control panel in the sidebar footer.  

### ✍️ Rich Text Editor
- Capsule-style toolbar with modern formatting options:  
  **Bold**, *Italic*, <u>Underline</u>, ~~Strikethrough~~, and Bullet Points.  
- Adjustable font sizes: Normal, Medium, Large.  

### 📄 One-Click PDF Export
- Export notes directly as PDF with **one click**.  
- Powered by **html2pdf.js**, preserving formatting, colors, and saved images.  

---

## 🛠️ Installation & Usage

### 🔹 Prerequisites
- **Google Chrome** installed.  
- **Git** (optional) → only needed if you want to clone instead of downloading ZIP.  

---

### Step 1: Get the Code

**Option A: Clone with Git (recommended if you have Git installed)**  
```bash
git clone https://github.com/Akasha-Amaar/MyNotepad-Chrome-Extension.git
```

This will create a folder named MyNotepad-Chrome-Extension with all project files.

---

### Option B: Download ZIP (simpler)
- Go to the repository page.
- Click the green Code button → Download ZIP.
- Extract the ZIP file to get the MyNotepad-Chrome-Extension folder.

---

### Step 2: Load the Extension into Chrome
- Open Chrome and go to chrome://extensions.
- Enable Developer Mode (toggle in top right).
- Click Load unpacked.
- Select the MyNotepad-Chrome-Extension folder (the one containing manifest.json).
- The extension will now appear in your extensions list.

---

### Step 3: Pin and Use
- Click the puzzle piece icon (🧩) in the Chrome toolbar.
- Find MyNotepad in the list and click the pin icon (📌).
- The notepad icon will now stay in your toolbar — click it anytime to open MyNotepad.

---

## ⚠️ Disclaimer

This README file was AI-generated and then manually refined for clarity and readability.
