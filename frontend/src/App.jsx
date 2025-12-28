/**
 * 📡 Wifi-Sonar Main Application
 * High-Tech Military Radar WiFi Visualization
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import HudHeader from './components/HudHeader';
import RadarCanvas from './components/RadarCanvas';
import TargetPanel from './components/TargetPanel';
import LockOnModal from './components/LockOnModal';
import './App.css';

function App() {
  const [targets, setTargets] = useState([]);
  const [selectedTarget, setSelectedTarget] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [lastScan, setLastScan] = useState(null);
  const [audioEnabled, setAudioEnabled] = useState(true);

  const wsRef = useRef(null);
  const audioContextRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);

  // Initialize Audio Context
  const initAudio = useCallback(() => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
    }
    return audioContextRef.current;
  }, []);

  // Play sonar ping sound
  const playSonarPing = useCallback(() => {
    if (!audioEnabled) return;

    try {
      const audioCtx = initAudio();
      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }

      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(1200, audioCtx.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(800, audioCtx.currentTime + 0.15);

      gainNode.gain.setValueAtTime(0.15, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);

      oscillator.start(audioCtx.currentTime);
      oscillator.stop(audioCtx.currentTime + 0.3);
    } catch (e) {
      console.log('Audio play failed:', e);
    }
  }, [audioEnabled, initAudio]);

  // Play danger alert sound
  const playDangerAlert = useCallback(() => {
    if (!audioEnabled) return;

    try {
      const audioCtx = initAudio();
      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }

      for (let i = 0; i < 2; i++) {
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);

        oscillator.type = 'square';
        oscillator.frequency.setValueAtTime(400, audioCtx.currentTime + i * 0.15);

        gainNode.gain.setValueAtTime(0.08, audioCtx.currentTime + i * 0.15);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + i * 0.15 + 0.1);

        oscillator.start(audioCtx.currentTime + i * 0.15);
        oscillator.stop(audioCtx.currentTime + i * 0.15 + 0.1);
      }
    } catch (e) {
      console.log('Audio play failed:', e);
    }
  }, [audioEnabled, initAudio]);

  // WebSocket connection
  const connectWebSocket = useCallback(() => {
    try {
      console.log('📡 Connecting to backend...');
      const ws = new WebSocket('ws://localhost:8080/ws');

      ws.onopen = () => {
        console.log('✅ Connected to Wifi-Sonar backend');
        setIsConnected(true);
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          const networks = data.networks || data;

          setTargets(networks);
          setLastScan(new Date());

          // Play ping on data received
          playSonarPing();

          // Check for new danger networks
          const dangerNets = networks.filter(n => n.danger);
          if (dangerNets.length > 0) {
            playDangerAlert();
          }
        } catch (e) {
          console.error('Parse error:', e);
        }
      };

      ws.onclose = () => {
        console.log('❌ Disconnected from backend');
        setIsConnected(false);

        // Attempt reconnection after 3 seconds
        reconnectTimeoutRef.current = setTimeout(() => {
          connectWebSocket();
        }, 3000);
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        setIsConnected(false);
      };

      wsRef.current = ws;
    } catch (e) {
      console.error('Connection failed:', e);
      reconnectTimeoutRef.current = setTimeout(connectWebSocket, 3000);
    }
  }, [playSonarPing, playDangerAlert]);

  // Connect on mount
  useEffect(() => {
    connectWebSocket();

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
    };
  }, [connectWebSocket]);

  // Handle target hover (from radar canvas)
  const handleTargetHover = (target) => {
    // Optional: Show quick info on hover
  };

  // Handle target click (from radar or panel)
  const handleTargetClick = (target) => {
    setSelectedTarget(target);
    setShowModal(true);
    playSonarPing();
  };

  // Handle modal close
  const handleCloseModal = () => {
    setShowModal(false);
    setSelectedTarget(null);
  };

  // Toggle audio
  const toggleAudio = () => {
    setAudioEnabled(!audioEnabled);
    if (!audioEnabled) {
      initAudio();
    }
  };

  return (
    <div className="app-container">
      <HudHeader
        targetCount={targets.length}
        isConnected={isConnected}
        lastScan={lastScan}
      />

      <main className="main-content">
        <div className="radar-section">
          <RadarCanvas
            targets={targets}
            selectedTarget={selectedTarget}
            onTargetHover={handleTargetHover}
            onTargetClick={handleTargetClick}
          />

          {/* Audio toggle button */}
          <button
            className={`audio-toggle ${audioEnabled ? 'enabled' : 'disabled'}`}
            onClick={toggleAudio}
            title={audioEnabled ? 'Mute Audio' : 'Enable Audio'}
          >
            {audioEnabled ? '🔊' : '🔇'}
          </button>

          {/* Status indicator */}
          <div className="radar-status">
            <div className={`status-light ${isConnected ? 'online' : 'offline'}`}></div>
            <span>{isConnected ? 'SCANNING' : 'OFFLINE'}</span>
          </div>
        </div>
      </main>

      <TargetPanel
        targets={targets}
        selectedTarget={selectedTarget}
        onSelectTarget={handleTargetClick}
      />

      {showModal && selectedTarget && (
        <LockOnModal
          target={selectedTarget}
          onClose={handleCloseModal}
        />
      )}
    </div>
  );
}

export default App;
