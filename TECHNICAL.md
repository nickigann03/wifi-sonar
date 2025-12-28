# 🔧 TECHNICAL DOCUMENTATION

<div align="center">

```
╔═══════════════════════════════════════════════════════════════════╗
║                     WIFI-SONAR // TECHNICAL SPEC                  ║
║                         Version 2.0.0                             ║
╚═══════════════════════════════════════════════════════════════════╝
```

</div>

---

## 📋 Table of Contents

1. [System Architecture](#1-system-architecture)
2. [Data Flow](#2-data-flow)
3. [Backend Deep Dive](#3-backend-deep-dive)
4. [Frontend Deep Dive](#4-frontend-deep-dive)
5. [WiFi Scanning Internals](#5-wifi-scanning-internals)
6. [Canvas Rendering Pipeline](#6-canvas-rendering-pipeline)
7. [WebSocket Protocol](#7-websocket-protocol)
8. [Audio System](#8-audio-system)
9. [Component Architecture](#9-component-architecture)
10. [Security Considerations](#10-security-considerations)

---

## 1. System Architecture

### High-Level Overview

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                              WIFI-SONAR SYSTEM                               │
├──────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│                            ┌─────────────────┐                               │
│                            │  NEARBY WIFI    │                               │
│                            │   NETWORKS      │                               │
│                            │  📶 📶 📶 📶 📶  │                               │
│                            └────────┬────────┘                               │
│                                     │                                        │
│                          Radio Waves (2.4GHz/5GHz)                           │
│                                     │                                        │
│                                     ▼                                        │
│  ┌────────────────────────────────────────────────────────────────────────┐  │
│  │                         OPERATING SYSTEM                               │  │
│  │                                                                        │  │
│  │   ┌────────────────────┐         ┌────────────────────────────────┐   │  │
│  │   │   WiFi Adapter     │         │   Native Scanning Tools        │   │  │
│  │   │   Driver           │◄───────►│                                │   │  │
│  │   │                    │         │   Windows: netsh wlan          │   │  │
│  │   │   - Beacon Capture │         │   macOS:   airport             │   │  │
│  │   │   - Signal Meter   │         │   Linux:   iwlist/nmcli        │   │  │
│  │   └────────────────────┘         └──────────────┬─────────────────┘   │  │
│  │                                                 │                      │  │
│  └─────────────────────────────────────────────────┼──────────────────────┘  │
│                                                    │                         │
│                                                    ▼                         │
│  ┌─────────────────────────────────────────────────────────────────────┐     │
│  │                       PYTHON BACKEND                                │     │
│  │                                                                     │     │
│  │  ┌─────────────┐    ┌─────────────┐    ┌──────────────────────┐    │     │
│  │  │  FastAPI    │    │   Scanner   │    │    WebSocket         │    │     │
│  │  │  Server     │◄──►│   Module    │◄──►│    Handler           │    │     │
│  │  │             │    │             │    │                      │    │     │
│  │  │  Port 8080  │    │  Parse      │    │  JSON Streaming      │    │     │
│  │  │             │    │  Normalize  │    │  Every 3 seconds     │    │     │
│  │  └─────────────┘    └─────────────┘    └──────────┬───────────┘    │     │
│  │                                                   │                │     │
│  └───────────────────────────────────────────────────┼────────────────┘     │
│                                                      │                       │
│                                    WebSocket ws://localhost:8080/ws          │
│                                                      │                       │
│                                                      ▼                       │
│  ┌───────────────────────────────────────────────────────────────────────┐   │
│  │                        REACT FRONTEND                                 │   │
│  │                                                                       │   │
│  │   ┌───────────────┐  ┌───────────────┐  ┌───────────────────────┐    │   │
│  │   │   App.jsx     │  │  Components   │  │   Canvas Renderer     │    │   │
│  │   │               │  │               │  │                       │    │   │
│  │   │ - WebSocket   │  │ - HudHeader   │  │ - requestAnimationFr  │    │   │
│  │   │ - State Mgmt  │  │ - TargetPanel │  │ - 60fps Animation     │    │   │
│  │   │ - Audio Ctx   │  │ - LockOnModal │  │ - Sweep + Blips       │    │   │
│  │   └───────────────┘  └───────────────┘  └───────────────────────┘    │   │
│  │                                                                       │   │
│  │                              PORT 5173                                │   │
│  └───────────────────────────────────────────────────────────────────────┘   │
│                                                                              │
│                                     │                                        │
│                                     ▼                                        │
│                            ┌─────────────────┐                               │
│                            │    BROWSER      │                               │
│                            │   (End User)    │                               │
│                            └─────────────────┘                               │
│                                                                              │
└──────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Data Flow

### Request/Response Cycle

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           DATA FLOW DIAGRAM                                 │
└─────────────────────────────────────────────────────────────────────────────┘

     SCAN CYCLE (Every 3 Seconds)
     ═════════════════════════════

  ┌──────────────┐
  │   OS WIFI    │
  │   SUBSYSTEM  │
  └──────┬───────┘
         │
         │ 1. Execute: netsh wlan show network mode=bssid
         ▼
  ┌──────────────────────────────────────────────────────────────────┐
  │                      RAW OUTPUT (TEXT)                           │
  │                                                                  │
  │  SSID 1 : FBI_Surveillance_Van                                   │
  │      Network type            : Infrastructure                    │
  │      Authentication          : WPA2-Personal                     │
  │      BSSID 1                 : aa:bb:cc:dd:ee:ff                 │
  │           Signal             : 85%                               │
  │           Radio type         : 802.11ac                          │
  │           Channel            : 6                                 │
  │  ...                                                             │
  └──────────────────────────────────┬───────────────────────────────┘
                                     │
                                     │ 2. Regex Parsing
                                     ▼
  ┌──────────────────────────────────────────────────────────────────┐
  │                      PARSED NETWORKS (LIST)                      │
  │                                                                  │
  │  [                                                               │
  │    {                                                             │
  │      ssid: "FBI_Surveillance_Van",                               │
  │      bssid: "aa:bb:cc:dd:ee:ff",                                 │
  │      signal: 85,                                                 │
  │      security: "WPA2-Personal",                                  │
  │      channel: 6,                                                 │
  │      danger: false                                               │
  │    },                                                            │
  │    ...                                                           │
  │  ]                                                               │
  └──────────────────────────────────┬───────────────────────────────┘
                                     │
                                     │ 3. Vendor Lookup + Formatting
                                     ▼
  ┌──────────────────────────────────────────────────────────────────┐
  │                      JSON PAYLOAD                                │
  │                                                                  │
  │  {                                                               │
  │    "timestamp": "2025-12-28T21:30:00",                           │
  │    "count": 3,                                                   │
  │    "networks": [                                                 │
  │      {                                                           │
  │        "id": "aa:bb:cc:dd:ee:ff",                                │
  │        "ssid": "FBI_Surveillance_Van",                           │
  │        "bssid": "aa:bb:cc:dd:ee:ff",                             │
  │        "signal": 85,                                             │
  │        "security": "WPA2-Personal",                              │
  │        "channel": 6,                                             │
  │        "vendor": "Cisco-Linksys",                                │
  │        "danger": false,                                          │
  │        "radio_type": "802.11ac"                                  │
  │      }                                                           │
  │    ]                                                             │
  │  }                                                               │
  └──────────────────────────────────┬───────────────────────────────┘
                                     │
                                     │ 4. WebSocket send_json()
                                     ▼
  ┌──────────────────────────────────────────────────────────────────┐
  │                      FRONTEND PROCESSING                         │
  │                                                                  │
  │   ws.onmessage ─────┬─────────────────────────────┐              │
  │                     │                             │              │
  │                     ▼                             ▼              │
  │            ┌─────────────────┐          ┌─────────────────┐      │
  │            │  setTargets()   │          │  playSonarPing()│      │
  │            │  Update State   │          │  Audio Feedback │      │
  │            └────────┬────────┘          └─────────────────┘      │
  │                     │                                            │
  │                     ▼                                            │
  │            ┌─────────────────────────────────────────────┐       │
  │            │              RE-RENDER                      │       │
  │            │                                             │       │
  │            │  ┌───────────┐ ┌───────────┐ ┌───────────┐  │       │
  │            │  │ HudHeader │ │  Radar    │ │  Target   │  │       │
  │            │  │           │ │  Canvas   │ │  Panel    │  │       │
  │            │  └───────────┘ └───────────┘ └───────────┘  │       │
  │            └─────────────────────────────────────────────┘       │
  │                                                                  │
  └──────────────────────────────────────────────────────────────────┘
```

---

## 3. Backend Deep Dive

### Module Structure

```
sonar_backend.py
│
├── IMPORTS
│   ├── asyncio          # Async handling
│   ├── subprocess       # OS command execution
│   ├── platform         # OS detection
│   ├── re               # Regex parsing
│   ├── fastapi          # Web framework
│   └── uvicorn          # ASGI server
│
├── CONSTANTS
│   └── MAC_VENDORS      # MAC prefix → Vendor mapping
│
├── UTILITY FUNCTIONS
│   ├── get_vendor()     # MAC → Vendor lookup
│   └── get_channel_from_frequency()
│
├── CORE FUNCTION
│   └── scan_wifi()      # Main scanning logic
│       │
│       ├── Windows Path
│       │   └── netsh wlan show network mode=bssid
│       │
│       ├── macOS Path
│       │   └── /System/.../airport -s
│       │
│       └── Fallback
│           └── Mock data for testing
│
└── ENDPOINTS
    ├── GET /            # Health check
    ├── GET /scan        # Single HTTP scan
    └── WS  /ws          # WebSocket streaming
```

### Scanning Logic Flowchart

```
                    ┌─────────────────────┐
                    │   scan_wifi()       │
                    └──────────┬──────────┘
                               │
                               ▼
                    ┌─────────────────────┐
                    │ Detect OS Platform  │
                    └──────────┬──────────┘
                               │
              ┌────────────────┼────────────────┐
              │                │                │
              ▼                ▼                ▼
     ┌─────────────┐  ┌─────────────┐  ┌─────────────┐
     │   Windows   │  │    macOS    │  │    Linux    │
     │             │  │             │  │             │
     │ netsh wlan  │  │  airport -s │  │  (Future)   │
     │   show      │  │             │  │             │
     │  network    │  │             │  │             │
     └──────┬──────┘  └──────┬──────┘  └──────┬──────┘
            │                │                │
            └────────────────┼────────────────┘
                             │
                             ▼
                    ┌─────────────────────┐
                    │   Parse Output      │
                    │   with Regex        │
                    └──────────┬──────────┘
                               │
                               ▼
                    ┌─────────────────────┐
                    │   For Each Network: │
                    │                     │
                    │   - Extract SSID    │
                    │   - Extract BSSID   │
                    │   - Extract Signal  │
                    │   - Extract Auth    │
                    │   - Extract Channel │
                    │   - Lookup Vendor   │
                    │   - Determine Danger│
                    └──────────┬──────────┘
                               │
                               ▼
                    ┌─────────────────────┐
                    │   Return JSON List  │
                    └─────────────────────┘
```

### Danger Detection Logic

```
┌─────────────────────────────────────────────────────────────────┐
│                    SECURITY CLASSIFICATION                       │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│   Authentication Type              Danger?    Color              │
│   ════════════════════════════════════════════════════           │
│                                                                  │
│   "Open" ─────────────────────────► TRUE ────► 🔴 RED            │
│   "WEP"  ─────────────────────────► TRUE ────► 🔴 RED            │
│   "WPA"  ─────────────────────────► FALSE ───► 🟢 CYAN           │
│   "WPA2-Personal" ────────────────► FALSE ───► 🟢 CYAN           │
│   "WPA2-Enterprise" ──────────────► FALSE ───► 🟢 CYAN           │
│   "WPA3-Personal" ────────────────► FALSE ───► 🟢 CYAN           │
│                                                                  │
│   Code:                                                          │
│   ─────                                                          │
│   is_danger = "Open" in auth or "WEP" in auth                    │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 4. Frontend Deep Dive

### Component Hierarchy

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         COMPONENT TREE                                  │
└─────────────────────────────────────────────────────────────────────────┘

                              App.jsx
                                 │
            ┌────────────────────┼────────────────────┐
            │                    │                    │
            ▼                    ▼                    ▼
      ┌───────────┐       ┌───────────┐       ┌───────────────┐
      │ HudHeader │       │   Radar   │       │  TargetPanel  │
      │           │       │  Section  │       │               │
      │ - Title   │       │           │       │ - Network List│
      │ - Time    │       │ ┌───────┐ │       │ - Sort by     │
      │ - Status  │       │ │Radar  │ │       │   Signal      │
      │ - Counter │       │ │Canvas │ │       │ - Click to    │
      │           │       │ │       │ │       │   Select      │
      └───────────┘       │ └───────┘ │       │               │
                          │           │       └───────┬───────┘
                          │ ┌───────┐ │               │
                          │ │Audio  │ │               │
                          │ │Toggle │ │               │
                          │ └───────┘ │               │
                          └───────────┘               │
                                                      │
                                                      ▼
                                              ┌───────────────┐
                                              │  LockOnModal  │
                                              │               │
                                              │ - Typewriter  │
                                              │ - Network Info│
                                              │ - Status Badge│
                                              └───────────────┘
```

### State Management

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         STATE ARCHITECTURE                              │
└─────────────────────────────────────────────────────────────────────────┘

  App.jsx (Parent State)
  ══════════════════════

  ┌─────────────────────────────────────────────────────────────────────┐
  │                                                                     │
  │   ┌─────────────────────────────────────────────────────────────┐   │
  │   │  const [targets, setTargets] = useState([]);                │   │
  │   │  // Array of network objects from WebSocket                 │   │
  │   └─────────────────────────────────────────────────────────────┘   │
  │                                                                     │
  │   ┌─────────────────────────────────────────────────────────────┐   │
  │   │  const [selectedTarget, setSelectedTarget] = useState(null);│   │
  │   │  // Currently selected network for modal                    │   │
  │   └─────────────────────────────────────────────────────────────┘   │
  │                                                                     │
  │   ┌─────────────────────────────────────────────────────────────┐   │
  │   │  const [showModal, setShowModal] = useState(false);         │   │
  │   │  // Controls LockOnModal visibility                         │   │
  │   └─────────────────────────────────────────────────────────────┘   │
  │                                                                     │
  │   ┌─────────────────────────────────────────────────────────────┐   │
  │   │  const [isConnected, setIsConnected] = useState(false);     │   │
  │   │  // WebSocket connection status                             │   │
  │   └─────────────────────────────────────────────────────────────┘   │
  │                                                                     │
  │   ┌─────────────────────────────────────────────────────────────┐   │
  │   │  const [audioEnabled, setAudioEnabled] = useState(true);    │   │
  │   │  // Audio feedback toggle                                   │   │
  │   └─────────────────────────────────────────────────────────────┘   │
  │                                                                     │
  └─────────────────────────────────────────────────────────────────────┘


  Data Flow (Props)
  ═════════════════

         targets ────────────────┬──────────────────┐
                                 │                  │
                                 ▼                  ▼
                          ┌────────────┐    ┌─────────────┐
                          │ RadarCanvas│    │ TargetPanel │
                          └────────────┘    └─────────────┘

         selectedTarget ─────────┬──────────────────┐
                                 │                  │
                                 ▼                  ▼
                          ┌────────────┐    ┌─────────────┐
                          │ RadarCanvas│    │ LockOnModal │
                          └────────────┘    └─────────────┘

         onTargetClick ──────────┬──────────────────┐
                                 │                  │
                                 ▼                  ▼
                          ┌────────────┐    ┌─────────────┐
                          │ RadarCanvas│    │ TargetPanel │
                          │ (onClick)  │    │ (onClick)   │
                          └────────────┘    └─────────────┘
```

---

## 5. WiFi Scanning Internals

### Windows Scanning Command

```
┌─────────────────────────────────────────────────────────────────────────┐
│                      WINDOWS WIFI SCANNING                              │
└─────────────────────────────────────────────────────────────────────────┘

  Command:
  ────────
  netsh wlan show network mode=bssid

  What it does:
  ─────────────

  ┌─────────────────────────────────────────────────────────────────────┐
  │                                                                     │
  │   1. Tells Windows to initiate a passive scan                       │
  │                                                                     │
  │   2. WiFi adapter listens for BEACON FRAMES                         │
  │      (All WiFi routers broadcast these every ~100ms)                │
  │                                                                     │
  │   3. Collects information from each beacon:                         │
  │      - SSID (Network name)                                          │
  │      - BSSID (Router MAC address)                                   │
  │      - Signal strength (RSSI → converted to %)                      │
  │      - Security type                                                │
  │      - Channel                                                      │
  │      - Radio type (802.11n, ac, ax, etc.)                           │
  │                                                                     │
  │   4. Returns formatted text output                                  │
  │                                                                     │
  └─────────────────────────────────────────────────────────────────────┘

  Beacon Frame Structure:
  ───────────────────────

  ┌────────────────────────────────────────────────────────────────────┐
  │                         BEACON FRAME                               │
  ├────────────────────────────────────────────────────────────────────┤
  │  Frame Control │ Duration │ Address │ Sequence │ Frame Body       │
  │                │          │         │ Control  │                  │
  ├────────────────┴──────────┴─────────┴──────────┼──────────────────┤
  │                                                │                  │
  │                                                │  - Timestamp     │
  │                                                │  - Beacon Int.   │
  │                                                │  - Capabilities  │
  │                                                │  - SSID          │
  │                                                │  - Rates         │
  │                                                │  - DS Param Set  │
  │                                                │  - RSN (Security)│
  │                                                │                  │
  └────────────────────────────────────────────────┴──────────────────┘
```

### Signal Strength Mapping

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    SIGNAL TO DISTANCE MAPPING                           │
└─────────────────────────────────────────────────────────────────────────┘

  Signal (%)        Distance (px)       Position on Radar
  ═══════════════════════════════════════════════════════════════

  100% ─────────────► 40px  ─────────► ● Very close to center
   90% ─────────────► 68px  ─────────► ●
   80% ─────────────► 96px  ─────────►  ●
   70% ─────────────► 124px ─────────►   ●
   60% ─────────────► 152px ─────────►    ●
   50% ─────────────► 180px ─────────►     ●
   40% ─────────────► 208px ─────────►      ●
   30% ─────────────► 236px ─────────►       ●
   20% ─────────────► 264px ─────────►        ●
   10% ─────────────► 292px ─────────►         ●
    0% ─────────────► 320px ─────────►          ● At outer ring


  Formula:
  ────────
  distance = maxRadius - (signal / 100) * (maxRadius - minRadius)
  distance = 320 - (signal / 100) * (320 - 40)
  distance = 320 - (signal * 2.8)


  Visual Representation:
  ──────────────────────

                         RADAR RINGS
                    ┌─────────────────┐
                    │                 │
            ┌───────┴───────┐         │
            │               │         │
        ┌───┴───┐       ┌───┴───┐     │
        │       │       │       │     │
        │   ●   │   ●   │   ●   │   ● │
        │ 85%   │  67%  │  45%  │ 12% │
        │       │       │       │     │
        └───────┘       └───────┘     │
            │               │         │
            └───────────────┘         │
                    │                 │
                    └─────────────────┘

         Close        ◄──────►        Far
        (Strong)                    (Weak)
```

---

## 6. Canvas Rendering Pipeline

### Animation Loop

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    CANVAS RENDER LOOP (60 FPS)                          │
└─────────────────────────────────────────────────────────────────────────┘

  requestAnimationFrame(render)
          │
          ▼
  ┌───────────────────────────────────────────────────────────────────────┐
  │                         render() function                             │
  │                                                                       │
  │   ┌─────────────────────────────────────────────────────────────┐     │
  │   │  1. CLEAR CANVAS (with fade)                                │     │
  │   │                                                             │     │
  │   │     ctx.fillStyle = 'rgba(5, 5, 5, 0.15)';                  │     │
  │   │     ctx.fillRect(0, 0, width, height);                      │     │
  │   │                                                             │     │
  │   │     (Low alpha = trailing effect)                           │     │
  │   └─────────────────────────────────────────────────────────────┘     │
  │                              │                                        │
  │                              ▼                                        │
  │   ┌─────────────────────────────────────────────────────────────┐     │
  │   │  2. DRAW GRID                                               │     │
  │   │                                                             │     │
  │   │     - Crosshairs (vertical + horizontal)                    │     │
  │   │     - Diagonal lines (45°)                                  │     │
  │   │     - Distance rings (4 circles)                            │     │
  │   │     - Ring labels (-30dBm, -50dBm, etc.)                    │     │
  │   └─────────────────────────────────────────────────────────────┘     │
  │                              │                                        │
  │                              ▼                                        │
  │   ┌─────────────────────────────────────────────────────────────┐     │
  │   │  3. DRAW CENTER POINT                                       │     │
  │   │                                                             │     │
  │   │     - Glowing green dot                                     │     │
  │   │     - "YOU" label                                           │     │
  │   └─────────────────────────────────────────────────────────────┘     │
  │                              │                                        │
  │                              ▼                                        │
  │   ┌─────────────────────────────────────────────────────────────┐     │
  │   │  4. DRAW SWEEP LINE                                         │     │
  │   │                                                             │     │
  │   │     sweepX = centerX + radius * cos(angle)                  │     │
  │   │     sweepY = centerY + radius * sin(angle)                  │     │
  │   │                                                             │     │
  │   │     - Draw trailing arc (fading behind)                     │     │
  │   │     - Draw main line (gradient green)                       │     │
  │   └─────────────────────────────────────────────────────────────┘     │
  │                              │                                        │
  │                              ▼                                        │
  │   ┌─────────────────────────────────────────────────────────────┐     │
  │   │  5. DRAW BLIPS (For each target)                            │     │
  │   │                                                             │     │
  │   │     - Calculate position from signal + angle                │     │
  │   │     - Check if recently swept (for glow effect)             │     │
  │   │     - Draw colored circle (cyan/red)                        │     │
  │   │     - Add pulse effect for danger                           │     │
  │   │     - Draw selection ring if selected                       │     │
  │   │     - Show SSID label on hover                              │     │
  │   └─────────────────────────────────────────────────────────────┘     │
  │                              │                                        │
  │                              ▼                                        │
  │   ┌─────────────────────────────────────────────────────────────┐     │
  │   │  6. UPDATE ANGLE                                            │     │
  │   │                                                             │     │
  │   │     angleRef.current += sweepSpeed;  // 0.015 radians       │     │
  │   │     if (angle >= 2π) angle = 0;      // Reset after full    │     │
  │   │                                                             │     │
  │   │     Full rotation: ~7 seconds (2π / 0.015 / 60fps)          │     │
  │   └─────────────────────────────────────────────────────────────┘     │
  │                              │                                        │
  │                              ▼                                        │
  │            requestAnimationFrame(render)  // Loop                     │
  │                                                                       │
  └───────────────────────────────────────────────────────────────────────┘
```

### Sweep Line Visualization

```
  SWEEP LINE RENDERING
  ════════════════════

                        Sweep Direction
                             ───►

              ┌────────────────────────╮
              │                        │
              │     ╲                  │
              │      ╲╲                │
              │       ╲╲╲              │
              │        ╲╲╲╲            │
              │         ╲╲╲╲╲          │
              │          ▓▓▓▓▓▓        │
              │ Center ──►●────────────┤
              │                        │
              │                        │
              │                        │
              │                        │
              └────────────────────────╯

              ╲╲╲╲╲ = Fading trail (decreasing alpha)
              ▓▓▓▓▓ = Main sweep line (gradient)
              ●     = Center point (YOU)
```

---

## 7. WebSocket Protocol

### Connection Lifecycle

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    WEBSOCKET CONNECTION LIFECYCLE                       │
└─────────────────────────────────────────────────────────────────────────┘

  FRONTEND                                              BACKEND
  ════════                                              ═══════

     │                                                      │
     │  ──────── WebSocket CONNECT ──────────────────────► │
     │           ws://localhost:8080/ws                     │
     │                                                      │
     │                                                      │
     │  ◄─────── CONNECTION ACCEPTED ─────────────────────  │
     │           await websocket.accept()                   │
     │                                                      │
     │                                                      │
     │                  ┌──────────────────────────┐        │
     │                  │     SCAN LOOP            │        │
     │                  │                          │        │
     │  ◄───────────────┤  1. scan_wifi()          │────────│
     │   JSON Data      │  2. send_json(data)      │        │
     │                  │  3. sleep(3 seconds)     │        │
     │                  │  4. repeat               │        │
     │  ◄───────────────┤                          │────────│
     │   JSON Data      │                          │        │
     │                  │                          │        │
     │  ◄───────────────┤                          │────────│
     │   JSON Data      └──────────────────────────┘        │
     │                                                      │
     │   ...continues every 3 seconds...                    │
     │                                                      │
     │                                                      │
     │  ──────── CONNECTION CLOSE ───────────────────────►  │
     │           (User closes browser/tab)                  │
     │                                                      │
     │                                                      │
     │                  WebSocketDisconnect                 │
     │                  exception caught                    │
     │                                                      │
```

### Message Format

```json
{
  "timestamp": "2025-12-28T21:30:00.000Z",
  "count": 3,
  "networks": [
    {
      "id": "aa:bb:cc:dd:ee:01",
      "ssid": "Network_A",
      "bssid": "aa:bb:cc:dd:ee:01",
      "signal": 85,
      "security": "WPA3-Personal",
      "channel": 6,
      "vendor": "TP-Link",
      "danger": false,
      "radio_type": "802.11ax"
    },
    {
      "id": "aa:bb:cc:dd:ee:02",
      "ssid": "Free_WiFi",
      "bssid": "aa:bb:cc:dd:ee:02",
      "signal": 45,
      "security": "Open",
      "channel": 11,
      "vendor": "Unknown",
      "danger": true,
      "radio_type": "802.11n"
    }
  ]
}
```

---

## 8. Audio System

### Web Audio API Sound Generation

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    WEB AUDIO SYNTHESIS                                  │
└─────────────────────────────────────────────────────────────────────────┘

  SONAR PING
  ══════════

  ┌─────────────────────────────────────────────┐
  │                                             │
  │   AudioContext                              │
  │       │                                     │
  │       ▼                                     │
  │   ┌───────────────┐      ┌───────────────┐  │
  │   │  Oscillator   │─────►│   GainNode    │──┼──► Speaker
  │   │               │      │               │  │
  │   │  Type: sine   │      │  0.15 → 0.01  │  │
  │   │  Freq: 1200Hz │      │   (fade out)  │  │
  │   │    → 800Hz    │      │               │  │
  │   └───────────────┘      └───────────────┘  │
  │                                             │
  │   Duration: 300ms                           │
  │                                             │
  └─────────────────────────────────────────────┘

  Waveform:

  Frequency │
   1200 Hz  │╲
            │ ╲
            │  ╲
            │   ╲
            │    ╲
            │     ╲
    800 Hz  │      ──────────────
            └─────────────────────► Time
            0ms                300ms


  DANGER ALERT
  ═════════════

  ┌─────────────────────────────────────────────┐
  │                                             │
  │   AudioContext                              │
  │       │                                     │
  │       ▼                                     │
  │   ┌───────────────┐      ┌───────────────┐  │
  │   │  Oscillator   │─────►│   GainNode    │──┼──► Speaker
  │   │               │      │               │  │
  │   │  Type: square │      │  0.08 → 0.01  │  │
  │   │  Freq: 400Hz  │      │   (2 pulses)  │  │
  │   │               │      │               │  │
  │   └───────────────┘      └───────────────┘  │
  │                                             │
  │   Pattern: BEEP ─ pause ─ BEEP              │
  │           100ms   50ms   100ms              │
  │                                             │
  └─────────────────────────────────────────────┘

  Waveform (square):

            │  ┌──┐    ┌──┐    ┌──┐    ┌──┐
            │  │  │    │  │    │  │    │  │
            │──┘  └────┘  └────┘  └────┘  └──
            │
            └───────────────────────────────► Time
```

---

## 9. Component Architecture

### Component Specifications

```
┌─────────────────────────────────────────────────────────────────────────┐
│                      COMPONENT SPECIFICATIONS                           │
└─────────────────────────────────────────────────────────────────────────┘


  ┌─────────────────────────────────────────────────────────────────────┐
  │  RadarCanvas.jsx                                                    │
  ├─────────────────────────────────────────────────────────────────────┤
  │                                                                     │
  │  Props:                                                             │
  │  ──────                                                             │
  │  - targets: Network[]        // Array of network objects            │
  │  - onTargetHover: (t) => {}  // Callback when hovering blip         │
  │  - onTargetClick: (t) => {}  // Callback when clicking blip         │
  │  - selectedTarget: Network   // Currently selected network          │
  │                                                                     │
  │  Internal State:                                                    │
  │  ───────────────                                                    │
  │  - hoveredTarget: Network    // Currently hovered blip              │
  │  - angleRef: number          // Current sweep angle (radians)       │
  │  - mouseRef: {x, y}          // Mouse position for hit detection    │
  │                                                                     │
  │  Key Functions:                                                     │
  │  ──────────────                                                     │
  │  - signalToDistance()        // Convert signal % to pixel distance  │
  │  - getNetworkAngle()         // Generate consistent angle from SSID │
  │  - getTargetAtPosition()     // Hit detection for mouse events      │
  │  - render()                  // Main animation frame                │
  │                                                                     │
  └─────────────────────────────────────────────────────────────────────┘


  ┌─────────────────────────────────────────────────────────────────────┐
  │  HudHeader.jsx                                                      │
  ├─────────────────────────────────────────────────────────────────────┤
  │                                                                     │
  │  Props:                                                             │
  │  ──────                                                             │
  │  - targetCount: number       // Number of detected networks         │
  │  - isConnected: boolean      // WebSocket connection status         │
  │  - lastScan: Date            // Timestamp of last scan              │
  │                                                                     │
  │  Internal State:                                                    │
  │  ───────────────                                                    │
  │  - time: Date                // Current time (updates every sec)    │
  │                                                                     │
  │  Displays:                                                          │
  │  ─────────                                                          │
  │  - Application title + version                                      │
  │  - Frequency bands (2.4GHz / 5GHz)                                  │
  │  - System time + date                                               │
  │  - Connection status indicator                                      │
  │  - Target counter                                                   │
  │                                                                     │
  └─────────────────────────────────────────────────────────────────────┘


  ┌─────────────────────────────────────────────────────────────────────┐
  │  TargetPanel.jsx                                                    │
  ├─────────────────────────────────────────────────────────────────────┤
  │                                                                     │
  │  Props:                                                             │
  │  ──────                                                             │
  │  - targets: Network[]        // Array of network objects            │
  │  - selectedTarget: Network   // Currently selected network          │
  │  - onSelectTarget: (t) => {} // Callback when selecting network     │
  │                                                                     │
  │  Features:                                                          │
  │  ─────────                                                          │
  │  - Sorted by signal strength (strongest first)                      │
  │  - Visual signal bars (████, ███░, ██░░, etc.)                      │
  │  - Color-coded security indicators                                  │
  │  - Click to open LockOnModal                                        │
  │  - Legend for safe/danger colors                                    │
  │                                                                     │
  └─────────────────────────────────────────────────────────────────────┘


  ┌─────────────────────────────────────────────────────────────────────┐
  │  LockOnModal.jsx                                                    │
  ├─────────────────────────────────────────────────────────────────────┤
  │                                                                     │
  │  Props:                                                             │
  │  ──────                                                             │
  │  - target: Network           // Selected network to display         │
  │  - onClose: () => {}         // Callback to close modal             │
  │                                                                     │
  │  Internal State:                                                    │
  │  ───────────────                                                    │
  │  - displayText: string       // Current typewriter text             │
  │  - analysisComplete: boolean // Whether animation finished          │
  │                                                                     │
  │  Features:                                                          │
  │  ─────────                                                          │
  │  - Typewriter animation on open                                     │
  │  - Analysis lines displayed sequentially                            │
  │  - Network identity section (SSID, BSSID, Vendor, Channel)          │
  │  - Signal strength meter                                            │
  │  - Security status with vulnerability assessment                    │
  │  - Animated status badge (SECURE/INSECURE)                          │
  │                                                                     │
  └─────────────────────────────────────────────────────────────────────┘
```

---

## 10. Security Considerations

### Privacy & Ethics

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    SECURITY & PRIVACY NOTES                             │
└─────────────────────────────────────────────────────────────────────────┘

  ⚠️  IMPORTANT DISCLAIMERS
  ═════════════════════════

  1. PASSIVE SCANNING ONLY
     ─────────────────────
     This tool uses passive WiFi scanning, which means it only listens
     for broadcast beacon frames. It does NOT:
     - Attempt to connect to any networks
     - Capture network traffic
     - Decrypt any data
     - Store any persistent information

  2. LEGAL CONSIDERATIONS
     ─────────────────────
     While passive scanning is legal in most jurisdictions, users should:
     - Be aware of local laws regarding WiFi monitoring
     - Not use this tool to target specific individuals
     - Not use this tool in restricted areas (government, military)

  3. DATA HANDLING
     ─────────────
     - All data is processed in memory only
     - No network information is stored to disk
     - No data is transmitted to external servers
     - WebSocket connection is local only (localhost)

  4. INTENDED USE
     ────────────
     This tool is designed for:
     ✓ Educational purposes
     ✓ Understanding WiFi security
     ✓ Network diagnostics
     ✓ Demonstrating visualization techniques

     This tool is NOT designed for:
     ✗ Unauthorized network access
     ✗ Tracking individuals
     ✗ Security exploitation

```

---

<div align="center">

```
╔═══════════════════════════════════════════════════════════════════╗
║                                                                   ║
║                   END OF TECHNICAL DOCUMENTATION                  ║
║                                                                   ║
║                        📡 WIFI-SONAR 📡                           ║
║                         Version 2.0.0                             ║
║                                                                   ║
╚═══════════════════════════════════════════════════════════════════╝
```

</div>
