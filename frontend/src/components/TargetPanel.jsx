/**
 * 📡 Target Panel Component
 * Displays list of detected networks in a HUD-style sidebar
 */

import React from 'react';
import './TargetPanel.css';

const TargetPanel = ({ targets, selectedTarget, onSelectTarget }) => {
    // Sort by signal strength (strongest first)
    const sortedTargets = [...targets].sort((a, b) => b.signal - a.signal);

    const getSignalBars = (signal) => {
        if (signal >= 80) return '████';
        if (signal >= 60) return '███░';
        if (signal >= 40) return '██░░';
        if (signal >= 20) return '█░░░';
        return '░░░░';
    };

    const getSecurityClass = (security, danger) => {
        if (danger) return 'security-danger';
        if (security.includes('WPA3')) return 'security-excellent';
        if (security.includes('WPA2')) return 'security-good';
        return 'security-warning';
    };

    return (
        <aside className="target-panel">
            <div className="panel-header">
                <div className="panel-title">
                    <span className="icon">◉</span>
                    TARGET REGISTRY
                </div>
                <div className="panel-stats">
                    <span className="safe-count">
                        SAFE: {targets.filter(t => !t.danger).length}
                    </span>
                    <span className="danger-count">
                        RISK: {targets.filter(t => t.danger).length}
                    </span>
                </div>
            </div>

            <div className="target-list">
                {sortedTargets.length === 0 ? (
                    <div className="no-targets">
                        <div className="scanning-text">SCANNING...</div>
                        <div className="scanning-animation">
                            <span></span><span></span><span></span>
                        </div>
                    </div>
                ) : (
                    sortedTargets.map((target, index) => (
                        <div
                            key={target.id}
                            className={`target-item ${target.danger ? 'danger' : 'safe'} ${selectedTarget?.id === target.id ? 'selected' : ''
                                }`}
                            onClick={() => onSelectTarget(target)}
                        >
                            <div className="target-index">{String(index + 1).padStart(2, '0')}</div>

                            <div className="target-main">
                                <div className="target-header">
                                    <span className={`target-indicator ${target.danger ? 'danger' : 'safe'}`}></span>
                                    <span className="target-ssid" title={target.ssid}>
                                        {target.ssid.length > 18 ? target.ssid.substring(0, 18) + '...' : target.ssid}
                                    </span>
                                </div>

                                <div className="target-details">
                                    <div className="detail-row">
                                        <span className="detail-label">BSSID</span>
                                        <span className="detail-value bssid">{target.bssid}</span>
                                    </div>
                                    <div className="detail-row">
                                        <span className="detail-label">CH</span>
                                        <span className="detail-value">{target.channel || '--'}</span>
                                        <span className="detail-label">SEC</span>
                                        <span className={`detail-value ${getSecurityClass(target.security, target.danger)}`}>
                                            {target.security}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="target-signal">
                                <div className="signal-bars">{getSignalBars(target.signal)}</div>
                                <div className="signal-value">{target.signal}%</div>
                            </div>

                            {target.danger && (
                                <div className="danger-badge">
                                    <span className="danger-icon">⚠</span>
                                </div>
                            )}
                        </div>
                    ))
                )}
            </div>

            <div className="panel-footer">
                <div className="legend">
                    <div className="legend-item">
                        <span className="legend-dot safe"></span>
                        <span>SECURE</span>
                    </div>
                    <div className="legend-item">
                        <span className="legend-dot danger"></span>
                        <span>INSECURE</span>
                    </div>
                </div>
            </div>
        </aside>
    );
};

export default TargetPanel;
