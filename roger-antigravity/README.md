# Roger // Antigravity AI Space Companion

Roger is a highly immersive, responsive, and otherworldly AI chatbot website featuring a futuristic zero-gravity floating interface. Elements drift, float, and react as if suspended in deep space. 

It is powered by the **Groq API** (running Llama 3.3 by default), includes a zero-dependency real-time web search crawler, and filters responses dynamically based on whether you need code implementation or theoretical explanations.

---

## 🌌 Core Features

### 1. Zero-Gravity Physics & Visuals
* **Anti-Gravity Backdrop**: A high-performance 2D HTML5 canvas starfield and nebula simulator. Stars drift in zero gravity and gently repel/scatter when your mouse pointer floats near them.
* **Floating Mechanics**: Sidebar cards, chat bubbles, and input consoles float with gentle, non-synchronous CSS translations, giving the interface a weightless feel.
* **Holographic Emblem**: A rotating 3D-effect vector logo of Roger pulsing with cosmic neon colors (Cyan, Electric Blue, Soft Gold).
* **🤔 Thinking Indicator**: A spinning, drifting emoji representing calculation cycles while waiting for telemetry stream responses.
* **Glassmorphism Panels**: UI cards built with glass surfaces utilizing backdrop filter blurs (`backdrop-filter: blur(16px)`), translucent borders, and neon glowing shadows.

### 2. Intelligent Backend & Telemetry
* **Real-time Web Search Crawler**: Built-in zero-dependency scraper in `server.js` that pulls contextual snippets from DuckDuckGo HTML results in real-time, giving Roger up-to-date internet research capabilities.
* **Citations & Sources**: A dedicated "Sources" section is automatically appended at the bottom of responses listing reference URLs and titles used.
* **Dynamic Formatting Filter**:
  * **Theory Mode**: Conceptual or general queries return only text, explanations, and structures. Roger is strictly blocked from generating code blocks unless requested.
  * **Code Mode**: If you explicitly request code/scripts, Roger delivers detailed code structures with syntax highlighting blocks and a click-to-copy button.

### 3. Local History Persistence
* All conversations are saved securely in browser `localStorage`, allowing you to create new chats, delete logs, and restore active history tracks.

---

## 📂 File Structure

```
roger-antigravity/
├── README.md
├── frontend/
│   ├── index.html
│   ├── css/
│   │   └── style.css
│   └── js/
│       └── app.js
└── backend/
    ├── server.js
    ├── .env.example
    └── env.example
```

---

## ⚙️ Setup & Installation

### Prerequisites
* **Node.js** (v18.0.0 or higher is required for the native global `fetch` API used on the backend server).

### Configuration Options

You can set your API Key in two ways:

#### Option A: Server-side environment variables (Recommended)
1. Inside the `backend/` directory, copy the example environment file to `.env`:
   ```bash
   cd backend
   cp .env.example .env
   ```
2. Open `.env` and insert your **Groq API Key**:
   ```env
   GROQ_API_KEY=gsk_your_actual_key_here
   PORT=3000
   ```

#### Option B: Client-side Browser settings
1. Start the server and load the website.
2. Click the **Settings** gear icon in the desktop header or bottom sidebar.
3. Paste your Groq API Key (starts with `gsk_`) directly into the input modal. It will be saved securely in your browser's `localStorage` and sent over the proxy server.

---

## 🚀 Running the Application

1. Open your terminal in the `roger-antigravity` root directory.
2. Run the Node.js server script:
   ```bash
   node backend/server.js
   ```
3. Open your browser and navigate to:
   **`http://localhost:3000`**

---

## 🛠️ Tech Stack & Languages
* **Frontend**: HTML5, CSS3 (Vanilla transitions, flex/grid layouts, variables, keyframes), JavaScript (ES6+ standard web APIs).
* **Backend**: Node.js (Pure built-in modules: `http`, `fs`, `path` — no external dependency installations required).
