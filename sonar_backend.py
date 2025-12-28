"""
📡 Wifi-Sonar Backend
High-Tech Military Radar / Submarine Sonar WiFi Scanner
Uses native OS tools to scan WiFi networks and streams data via WebSocket
"""

import asyncio
import subprocess
import platform
import re
import json
import random
from datetime import datetime
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
import uvicorn

app = FastAPI(title="Wifi-Sonar Backend", version="1.0.0")

# Allow the frontend to connect
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# MAC Vendor Database (Simplified)
MAC_VENDORS = {
    "00:11:22": "Cimsys Inc",
    "00:1A:2B": "Ayecom Technology",
    "00:50:56": "VMware Inc",
    "AC:DE:48": "Apple Inc",
    "DC:A6:32": "Raspberry Pi",
    "B8:27:EB": "Raspberry Pi",
    "00:1E:58": "D-Link Corp",
    "00:14:BF": "Cisco-Linksys",
    "00:1F:3A": "Hon Hai/Foxconn",
    "00:25:9C": "Cisco-Linksys",
    "F8:1A:67": "TP-Link",
    "50:C7:BF": "TP-Link",
    "EC:08:6B": "TP-Link",
    "14:CC:20": "TP-Link",
    "C0:25:E9": "TP-Link",
    "00:0C:43": "Ralink Technology",
    "00:17:9A": "D-Link Corp",
    "00:22:6B": "Cisco-Linksys",
    "00:26:F2": "Netgear",
    "20:4E:7F": "Netgear",
    "00:1B:2F": "Netgear",
    "00:24:B2": "Netgear",
    "C4:04:15": "Netgear",
    "00:1D:7E": "Cisco-Linksys",
    "E8:94:F6": "TP-Link",
    "30:B5:C2": "TP-Link",
}

def get_vendor(mac_address: str) -> str:
    """Look up vendor from MAC address prefix"""
    if not mac_address:
        return "Unknown Vendor"
    prefix = mac_address.upper()[:8]
    return MAC_VENDORS.get(prefix, "Unknown Vendor")

def get_channel_from_frequency(freq: str) -> int:
    """Convert frequency to channel number"""
    try:
        freq_mhz = int(freq)
        if 2412 <= freq_mhz <= 2484:
            return (freq_mhz - 2412) // 5 + 1
        elif 5180 <= freq_mhz <= 5825:
            return (freq_mhz - 5180) // 5 + 36
    except:
        pass
    return random.randint(1, 11)

def scan_wifi():
    """Scan for WiFi networks using native OS tools"""
    system = platform.system()
    networks = []
    
    try:
        if system == "Windows":
            # Windows Command: netsh wlan show networks mode=bssid
            cmd = subprocess.check_output(
                ["netsh", "wlan", "show", "network", "mode=bssid"], 
                encoding='cp850', 
                errors='ignore',
                creationflags=subprocess.CREATE_NO_WINDOW
            )
            
            # Parse the output - Windows netsh groups info by network
            current_network = {}
            
            for line in cmd.split('\n'):
                line = line.strip()
                
                if line.startswith('SSID') and ':' in line and 'BSSID' not in line:
                    # Save previous network if exists
                    if current_network.get('ssid') and current_network.get('bssid'):
                        networks.append(current_network.copy())
                    
                    ssid = line.split(':', 1)[1].strip()
                    current_network = {
                        'ssid': ssid if ssid else '<Hidden Network>',
                        'bssid': '',
                        'signal': 0,
                        'security': 'Unknown',
                        'channel': 0,
                        'danger': False
                    }
                
                elif 'Network type' in line:
                    current_network['network_type'] = line.split(':')[1].strip()
                
                elif 'Authentication' in line:
                    auth = line.split(':')[1].strip()
                    current_network['security'] = auth
                    current_network['danger'] = 'Open' in auth or 'WEP' in auth
                
                elif 'BSSID' in line and ':' in line:
                    # Extract MAC address
                    parts = line.split(':', 1)
                    if len(parts) > 1:
                        bssid = parts[1].strip()
                        current_network['bssid'] = bssid
                        current_network['vendor'] = get_vendor(bssid)
                
                elif 'Signal' in line:
                    match = re.search(r'(\d+)%', line)
                    if match:
                        current_network['signal'] = int(match.group(1))
                
                elif 'Channel' in line and ':' in line:
                    try:
                        channel = int(line.split(':')[1].strip())
                        current_network['channel'] = channel
                    except:
                        pass
                
                elif 'Radio type' in line:
                    current_network['radio_type'] = line.split(':')[1].strip()
            
            # Don't forget the last network
            if current_network.get('ssid') and current_network.get('bssid'):
                networks.append(current_network.copy())
            
            # Format for frontend
            formatted_networks = []
            for i, net in enumerate(networks):
                formatted_networks.append({
                    "id": net.get('bssid', f'unknown_{i}'),
                    "ssid": net.get('ssid', 'Unknown'),
                    "bssid": net.get('bssid', '00:00:00:00:00:00'),
                    "signal": net.get('signal', 0),
                    "security": net.get('security', 'Unknown'),
                    "channel": net.get('channel', 0),
                    "vendor": net.get('vendor', 'Unknown Vendor'),
                    "danger": net.get('danger', False),
                    "radio_type": net.get('radio_type', '802.11n'),
                })
            
            return formatted_networks

        elif system == "Darwin":  # macOS
            cmd_path = "/System/Library/PrivateFrameworks/Apple80211.framework/Versions/Current/Resources/airport"
            cmd = subprocess.check_output([cmd_path, "-s"], encoding='utf-8')
            lines = cmd.split('\n')[1:]  # Skip header
            
            for line in lines:
                parts = line.split()
                if len(parts) > 2:
                    rssi = int(parts[1])
                    signal_percent = max(0, min(100, 2 * (rssi + 100)))
                    is_danger = "NONE" in line or "WEP" in line
                    
                    networks.append({
                        "id": parts[0],
                        "ssid": parts[0],
                        "bssid": parts[1] if len(parts) > 3 else "00:00:00:00:00:00",
                        "signal": signal_percent,
                        "security": "Mixed",
                        "channel": random.randint(1, 11),
                        "vendor": "Unknown Vendor",
                        "danger": is_danger,
                        "radio_type": "802.11ac",
                    })
                    
    except Exception as e:
        print(f"⚠️ Scan Error: {e}")
        print("📡 Using mock data for demonstration...")
        # Mock Data for testing if hardware scan fails
        return [
            {
                "id": "AA:BB:CC:DD:EE:01",
                "ssid": "FBI_Surveillance_Van_#7",
                "bssid": "AA:BB:CC:DD:EE:01",
                "signal": 85,
                "security": "WPA2-Personal",
                "channel": 6,
                "vendor": "Cisco-Linksys",
                "danger": False,
                "radio_type": "802.11ac",
            },
            {
                "id": "AA:BB:CC:DD:EE:02",
                "ssid": "Free_Public_WiFi",
                "bssid": "AA:BB:CC:DD:EE:02",
                "signal": 45,
                "security": "Open",
                "channel": 11,
                "vendor": "TP-Link",
                "danger": True,
                "radio_type": "802.11n",
            },
            {
                "id": "AA:BB:CC:DD:EE:03",
                "ssid": "Skynet_Global_Defense",
                "bssid": "AA:BB:CC:DD:EE:03",
                "signal": 72,
                "security": "WEP",
                "channel": 1,
                "vendor": "Netgear",
                "danger": True,
                "radio_type": "802.11g",
            },
            {
                "id": "AA:BB:CC:DD:EE:04",
                "ssid": "ASUS_5G_Gaming",
                "bssid": "AA:BB:CC:DD:EE:04",
                "signal": 92,
                "security": "WPA3-Personal",
                "channel": 36,
                "vendor": "ASUS",
                "danger": False,
                "radio_type": "802.11ax",
            },
            {
                "id": "AA:BB:CC:DD:EE:05",
                "ssid": "Starbucks_Free_WiFi",
                "bssid": "AA:BB:CC:DD:EE:05",
                "signal": 35,
                "security": "Open",
                "channel": 9,
                "vendor": "Cisco-Linksys",
                "danger": True,
                "radio_type": "802.11n",
            },
            {
                "id": "AA:BB:CC:DD:EE:06",
                "ssid": "Hidden_Bunker_Network",
                "bssid": "AA:BB:CC:DD:EE:06",
                "signal": 58,
                "security": "WPA2-Enterprise",
                "channel": 44,
                "vendor": "Ubiquiti",
                "danger": False,
                "radio_type": "802.11ac",
            },
        ]
        
    return networks if networks else [
        {
            "id": "DEMO:00:00:00:00:01",
            "ssid": "Demo_Network",
            "bssid": "DEMO:00:00:00:00:01",
            "signal": 75,
            "security": "WPA2-Personal",
            "channel": 6,
            "vendor": "Demo Vendor",
            "danger": False,
            "radio_type": "802.11n",
        }
    ]


@app.get("/")
async def root():
    """Health check endpoint"""
    return {
        "status": "online",
        "service": "Wifi-Sonar Backend",
        "version": "1.0.0",
        "timestamp": datetime.now().isoformat()
    }


@app.get("/scan")
async def http_scan():
    """HTTP endpoint for single scan (for testing)"""
    return scan_wifi()


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    """WebSocket endpoint for real-time scanning"""
    await websocket.accept()
    print("📡 ═══════════════════════════════════════════")
    print("📱 Client Connected to Wifi-Sonar")
    print(f"⏰ Time: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print("📡 ═══════════════════════════════════════════")
    
    try:
        while True:
            data = scan_wifi()
            payload = {
                "timestamp": datetime.now().isoformat(),
                "count": len(data),
                "networks": data
            }
            await websocket.send_json(payload)
            print(f"📤 Sent {len(data)} networks to client")
            await asyncio.sleep(3)  # Scan every 3 seconds
            
    except WebSocketDisconnect:
        print("❌ Client Disconnected")
    except Exception as e:
        print(f"⚠️ WebSocket Error: {e}")


if __name__ == "__main__":
    print("╔═══════════════════════════════════════════════════════════╗")
    print("║           📡 WIFI-SONAR BACKEND v1.0.0 📡                  ║")
    print("║       High-Tech Military Radar WiFi Scanner               ║")
    print("╠═══════════════════════════════════════════════════════════╣")
    print("║  WebSocket: ws://localhost:8080/ws                        ║")
    print("║  HTTP API:  http://localhost:8080                         ║")
    print("╚═══════════════════════════════════════════════════════════╝")
    uvicorn.run(app, host="0.0.0.0", port=8080)
