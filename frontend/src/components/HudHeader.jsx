/**
 * 📡 HUD Header Component
 * Top header with title and system status
 */

import React, { useState, useEffect } from 'react';
import './HudHeader.css';

const HudHeader = ({ targetCount, isConnected, lastScan }) => {
    const [time, setTime] = useState(new Date());

    useEffect(() => {
        const timer = setInterval(() => setTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    const formatTime = (date) => {
        return date.toLocaleTimeString('en-US', {
            hour12: false,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
    };

    const formatDate = (date) => {
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        }).replace(/\//g, '.');
    };

    return (
        <header className="hud-header">
            <div className="header-left">
                <div className="title-block">
                    <h1 className="main-title">
                        <span className="title-icon">📡</span>
                        WIFI_SONAR
                    </h1>
                    <div className="subtitle">
                        <span className="version">V.2.0.0</span>
                        <span className="divider">//</span>
                        <span className="codename">PHANTOM_SWEEP</span>
                    </div>
                </div>
            </div>

            <div className="header-center">
                <div className="scan-info">
                    <div className="info-block">
                        <span className="label">FREQUENCY BAND</span>
                        <span className="value">2.4GHz / 5GHz</span>
                    </div>
                    <div className="info-block">
                        <span className="label">SCAN MODE</span>
                        <span className="value">PASSIVE // REALTIME</span>
                    </div>
                </div>
            </div>

            <div className="header-right">
                <div className="status-panel">
                    <div className="status-row">
                        <span className="label">SYSTEM TIME</span>
                        <span className="value time-value">{formatTime(time)}</span>
                    </div>
                    <div className="status-row">
                        <span className="label">DATE</span>
                        <span className="value">{formatDate(time)}</span>
                    </div>
                </div>

                <div className="connection-status">
                    <span className={`status-indicator ${isConnected ? 'connected' : 'disconnected'}`}></span>
                    <span className="status-text">
                        {isConnected ? 'BACKEND ONLINE' : 'CONNECTING...'}
                    </span>
                </div>

                <div className="target-counter">
                    <span className="counter-label">TARGETS</span>
                    <span className="counter-value">{String(targetCount).padStart(2, '0')}</span>
                </div>
            </div>
        </header>
    );
};

export default HudHeader;
