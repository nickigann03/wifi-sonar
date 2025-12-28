# 📡 WIFI-SONAR

<div align="center">

```
╔═══════════════════════════════════════════════════════════════════════════════╗
║                                                                               ║
║   ██╗    ██╗██╗███████╗██╗      ███████╗ ██████╗ ███╗   ██╗ █████╗ ██████╗    ║
║   ██║    ██║██║██╔════╝██║      ██╔════╝██╔═══██╗████╗  ██║██╔══██╗██╔══██╗   ║
║   ██║ █╗ ██║██║█████╗  ██║█████╗███████╗██║   ██║██╔██╗ ██║███████║██████╔╝   ║
║   ██║███╗██║██║██╔══╝  ██║╚════╝╚════██║██║   ██║██║╚██╗██║██╔══██║██╔══██╗   ║
║   ╚███╔███╔╝██║██║     ██║      ███████║╚██████╔╝██║ ╚████║██║  ██║██║  ██║   ║
║    ╚══╝╚══╝ ╚═╝╚═╝     ╚═╝      ╚══════╝ ╚═════╝ ╚═╝  ╚═══╝╚═╝  ╚═╝╚═╝  ╚═╝   ║
║                                                                               ║
║                    HIGH-TECH MILITARY RADAR WIFI SCANNER                      ║
║                                                                               ║
╚═══════════════════════════════════════════════════════════════════════════════╝
```

![Version](https://img.shields.io/badge/Version-2.0.0-00ff00?style=for-the-badge&labelColor=050505)
![Python](https://img.shields.io/badge/Python-3.8+-00ffff?style=for-the-badge&labelColor=050505)
![React](https://img.shields.io/badge/React-18+-61dafb?style=for-the-badge&labelColor=050505)
![License](https://img.shields.io/badge/License-MIT-ff6600?style=for-the-badge&labelColor=050505)

**A cyberpunk-styled real-time WiFi network visualization tool**

[Features](#-features) • [Installation](#-installation) • [Usage](#-usage) • [Architecture](#-architecture) • [Technical Docs](./TECHNICAL.md)

</div>

---

## 🎯 Overview

**Wifi-Sonar** transforms your laptop into a military-grade radar system, visualizing invisible radio waves from nearby WiFi networks. Watch as the green sweep rotates across the radar, revealing network "blips" in real-time.

<img width="1917" height="907" alt="image" src="https://github.com/user-attachments/assets/ff5dcb8a-a2d3-4faa-bcc7-7083f4bdb0e5" />

```
                            ╭─────────────────────────╮
                            │     WIFI NETWORKS       │
                            │  Broadcasting Signals   │
                            ╰───────────┬─────────────╯
                                        │
                    ╔═══════════════════▼═══════════════════╗
                    ║                                       ║
                    ║           YOUR LAPTOP                 ║
                    ║    ┌─────────────────────────┐        ║
                    ║    │   📡 WiFi Adapter       │        ║
                    ║    │   (Passive Scanning)    │        ║
                    ║    └───────────┬─────────────┘        ║
                    ║                │                      ║
                    ╚════════════════╪══════════════════════╝
                                     │
              ┌──────────────────────┼──────────────────────┐
              │                      │                      │
              ▼                      ▼                      ▼
        ┌──────────┐           ┌──────────┐           ┌──────────┐
        │ Network1 │           │ Network2 │           │ Network3 │
        │  -45dBm  │           │  -67dBm  │           │  -82dBm  │
        │  🟢 SAFE │           │  🟢 SAFE │           │  🔴 OPEN │
        └──────────┘           └──────────┘           └──────────┘
```

---

## ✨ Features

### 🎨 Visual Design
- **Cyberpunk Military UI** - Dark void background with phosphor green accents
- **Real-time Radar Sweep** - Rotating beam with gradient fade trail
- **Animated Blips** - Networks appear as pulsing dots on the radar
- **HUD Interface** - Military-style heads-up display with live stats

### 📡 Network Detection
- **All Nearby Networks** - Not just connected, ALL visible WiFi
- **Signal Strength Mapping** - Strong = closer to center, Weak = outer edge
- **Security Analysis** - Color-coded: Cyan (safe) / Red (danger)
- **Vendor Identification** - MAC address lookup for router manufacturer

### 🔊 Immersive Experience
- **Sonar Ping Audio** - Synthesized ping on each scan cycle
- **Danger Alerts** - Warning beeps for insecure networks
- **Lock-On Modal** - Click any network for detailed analysis

---

## 🎨 The Vibe

```
┌─────────────────────────────────────────────────────────────────┐
│                         COLOR PALETTE                            │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│   ████████  Deep Void Black      #050505   Background            │
│   ████████  Dim Grid Green       #003300   Grid Lines            │
│   ████████  Phosphor Green       #00FF00   Sweep / Text          │
│   ████████  Safe Cyan            #00FFFF   Secure Networks        │
│   ████████  Danger Red           #FF0000   Insecure Networks      │
│   ████████  Warning Amber        #FF9900   Alerts                 │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🚀 Installation

### Prerequisites

| Requirement | Version | Purpose |
|------------|---------|---------|
| Python | 3.8+ | Backend server |
| Node.js | 18+ | Frontend build |
| Windows/macOS | - | WiFi scanning |

### Quick Start

```bash
# 1. Clone the repository
git clone https://github.com/yourusername/wifi-sonar.git
cd wifi-sonar

# 2. Install Python dependencies
pip install -r requirements.txt

# 3. Install Frontend dependencies
cd frontend
npm install
cd ..
```

---

## 💻 Usage

### Starting the Application

**Terminal 1 - Backend Server:**
```bash
python sonar_backend.py
```
```
╔═══════════════════════════════════════════════════════════╗
║           📡 WIFI-SONAR BACKEND v1.0.0 📡                  ║
║       High-Tech Military Radar WiFi Scanner               ║
╠═══════════════════════════════════════════════════════════╣
║  WebSocket: ws://localhost:8080/ws                        ║
║  HTTP API:  http://localhost:8080                         ║
╚═══════════════════════════════════════════════════════════╝
```

**Terminal 2 - Frontend Dev Server:**
```bash
cd frontend
npm run dev
```
```
  VITE v7.3.0  ready in 580 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

**Open Browser:** http://localhost:5173

---

## 🏗️ Architecture

```
┌────────────────────────────────────────────────────────────────────────┐
│                           WIFI-SONAR SYSTEM                            │
├────────────────────────────────────────────────────────────────────────┤
│                                                                        │
│  ┌─────────────────────┐         ┌─────────────────────────────────┐   │
│  │                     │         │                                 │   │
│  │   PYTHON BACKEND    │◄───────►│         REACT FRONTEND          │   │
│  │                     │WebSocket│                                 │   │
│  │  ┌───────────────┐  │   :8080 │  ┌───────────────────────────┐  │   │
│  │  │ FastAPI       │  │         │  │ Vite + React 18           │  │   │
│  │  │ + Uvicorn     │  │         │  │                           │  │   │
│  │  └───────┬───────┘  │         │  │  ┌─────────────────────┐  │  │   │
│  │          │          │         │  │  │   RadarCanvas.jsx   │  │  │   │
│  │  ┌───────▼───────┐  │         │  │  │   (HTML5 Canvas)    │  │  │   │
│  │  │ WiFi Scanner  │  │         │  │  └─────────────────────┘  │  │   │
│  │  │ (netsh/airport│  │         │  │  ┌─────────────────────┐  │  │   │
│  │  └───────┬───────┘  │         │  │  │   HudHeader.jsx     │  │  │   │
│  │          │          │         │  │  └─────────────────────┘  │  │   │
│  │  ┌───────▼───────┐  │         │  │  ┌─────────────────────┐  │  │   │
│  │  │ JSON Parser   │──┼─────────┼──►  │   TargetPanel.jsx   │  │  │   │
│  │  │ + Formatter   │  │   JSON  │  │  └─────────────────────┘  │  │   │
│  │  └───────────────┘  │         │  │  ┌─────────────────────┐  │  │   │
│  │                     │         │  │  │   LockOnModal.jsx   │  │  │   │
│  └─────────────────────┘         │  │  └─────────────────────┘  │  │   │
│                                  │  └───────────────────────────┘  │   │
│                                  │                                 │   │
│                                  └─────────────────────────────────┘   │
│                                                                        │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 📁 Project Structure

```
wifi-sonar/
│
├── 📄 sonar_backend.py      # FastAPI WebSocket server
├── 📄 requirements.txt      # Python dependencies
├── 📄 README.md             # This file
├── 📄 TECHNICAL.md          # Technical documentation
│
└── 📁 frontend/             # React application
    │
    ├── 📄 index.html        # Entry HTML
    ├── 📄 package.json      # Node dependencies
    ├── 📄 vite.config.js    # Vite configuration
    │
    └── 📁 src/
        │
        ├── 📄 main.jsx      # React entry point
        ├── 📄 App.jsx       # Main application component
        ├── 📄 App.css       # App styles
        ├── 📄 index.css     # Global cyberpunk theme
        │
        └── 📁 components/
            │
            ├── 📄 RadarCanvas.jsx   # Canvas radar visualization
            ├── 📄 RadarCanvas.css
            ├── 📄 HudHeader.jsx     # Top status bar
            ├── 📄 HudHeader.css
            ├── 📄 TargetPanel.jsx   # Network list sidebar
            ├── 📄 TargetPanel.css
            ├── 📄 LockOnModal.jsx   # Target detail popup
            └── 📄 LockOnModal.css
```

---

## 🔧 API Reference

### HTTP Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/` | Health check, returns server status |
| `GET` | `/scan` | Single scan, returns network array |

### WebSocket

| Endpoint | Description |
|----------|-------------|
| `ws://localhost:8080/ws` | Real-time scanning stream (every 3 seconds) |

### Network Data Schema

```json
{
  "id": "AA:BB:CC:DD:EE:FF",
  "ssid": "Network_Name",
  "bssid": "AA:BB:CC:DD:EE:FF",
  "signal": 75,
  "security": "WPA3-Personal",
  "channel": 6,
  "vendor": "TP-Link",
  "danger": false,
  "radio_type": "802.11ac"
}
```

---

## ⚠️ Security Notes

| Security Type | Status | Color |
|--------------|--------|-------|
| WPA3 | ✅ Excellent | 🟢 Cyan |
| WPA2 | ✅ Good | 🟢 Cyan |
| WPA | ⚠️ Outdated | 🟡 Amber |
| WEP | ❌ Insecure | 🔴 Red |
| Open | ❌ No Security | 🔴 Red |

**This tool is for educational purposes only. Always respect network privacy and local laws.**

---

## 🎧 Audio System

Audio is generated using the **Web Audio API**:

```
SONAR PING                          DANGER ALERT
─────────────                       ─────────────
Frequency: 1200Hz → 800Hz           Frequency: 400Hz
Waveform:  Sine                     Waveform:  Square
Duration:  300ms                    Duration:  2x 100ms
Trigger:   On scan data             Trigger:   Insecure network
```

Toggle audio with the 🔊 button on the radar display.

---

## 🛠️ Tech Stack

| Layer | Technology | Purpose |
|-------|------------|---------|
| **Backend** | Python 3.11 | Runtime |
| | FastAPI | Web framework |
| | Uvicorn | ASGI server |
| | WebSockets | Real-time streaming |
| **Frontend** | React 18 | UI framework |
| | Vite | Build tool |
| | HTML5 Canvas | Radar animation |
| | Web Audio API | Sound effects |

---

## 📜 License

MIT License - See [LICENSE](LICENSE) for details.

---

<div align="center">

**Made with 💚 and a love for cyberpunk aesthetics**

```
    ╔═══════════════════════════════════════╗
    ║   📡 SCAN COMPLETE // END OF FILE 📡  ║
    ╚═══════════════════════════════════════╝
```

</div>
