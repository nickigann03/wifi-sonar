/**
 * 📡 Lock-On Modal Component
 * Hacker terminal style target info display
 */

import React, { useState, useEffect } from 'react';
import './LockOnModal.css';

const LockOnModal = ({ target, onClose }) => {
    const [displayText, setDisplayText] = useState('');
    const [analysisComplete, setAnalysisComplete] = useState(false);

    const analysisLines = [
        'INITIATING TARGET ANALYSIS...',
        'PROBING NETWORK INTERFACE...',
        'EXTRACTING BEACON FRAMES...',
        'ANALYZING SECURITY PROTOCOL...',
        'CROSS-REFERENCING MAC DATABASE...',
        'VULNERABILITY SCAN COMPLETE.',
        ''
    ];

    useEffect(() => {
        if (!target) return;

        setDisplayText('');
        setAnalysisComplete(false);

        let lineIndex = 0;
        let charIndex = 0;
        let currentText = '';

        const typeInterval = setInterval(() => {
            if (lineIndex >= analysisLines.length) {
                clearInterval(typeInterval);
                setAnalysisComplete(true);
                return;
            }

            const currentLine = analysisLines[lineIndex];

            if (charIndex < currentLine.length) {
                currentText += currentLine[charIndex];
                setDisplayText(currentText);
                charIndex++;
            } else {
                currentText += '\n';
                setDisplayText(currentText);
                lineIndex++;
                charIndex = 0;
            }
        }, 25);

        return () => clearInterval(typeInterval);
    }, [target]);

    if (!target) return null;

    const getVulnerabilityStatus = () => {
        if (target.danger) {
            if (target.security.includes('Open')) return 'CRITICAL - OPEN AUTH';
            if (target.security.includes('WEP')) return 'HIGH - WEAK ENCRYPTION';
            return 'ELEVATED - INSECURE';
        }
        if (target.security.includes('WPA3')) return 'MINIMAL - WPA3 SECURED';
        if (target.security.includes('WPA2')) return 'LOW - WPA2 SECURED';
        return 'MODERATE - MIXED SECURITY';
    };

    return (
        <div className="lockon-overlay" onClick={onClose}>
            <div className="lockon-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <div className="header-decoration">
                        <span className="bracket">[</span>
                        <span className="icon">◉</span>
                        <span className="bracket">]</span>
                    </div>
                    <h2 className="modal-title">TARGET ACQUIRED</h2>
                    <button className="close-btn" onClick={onClose}>×</button>
                </div>

                <div className="terminal-output">
                    <pre className="analysis-text">{displayText}</pre>
                    <span className="cursor">_</span>
                </div>

                {analysisComplete && (
                    <div className="target-data">
                        <div className="data-section">
                            <div className="section-title">// NETWORK IDENTITY</div>
                            <div className="data-grid">
                                <div className="data-item">
                                    <span className="label">SSID</span>
                                    <span className="value highlight">{target.ssid}</span>
                                </div>
                                <div className="data-item">
                                    <span className="label">BSSID</span>
                                    <span className="value mono">{target.bssid}</span>
                                </div>
                                <div className="data-item">
                                    <span className="label">VENDOR</span>
                                    <span className="value">{target.vendor}</span>
                                </div>
                                <div className="data-item">
                                    <span className="label">CHANNEL</span>
                                    <span className="value">{target.channel || 'AUTO'}</span>
                                </div>
                            </div>
                        </div>

                        <div className="data-section">
                            <div className="section-title">// SIGNAL ANALYSIS</div>
                            <div className="signal-display">
                                <div className="signal-meter">
                                    <div
                                        className="signal-fill"
                                        style={{ width: `${target.signal}%` }}
                                    ></div>
                                </div>
                                <span className="signal-percent">{target.signal}%</span>
                            </div>
                            <div className="data-item">
                                <span className="label">RADIO TYPE</span>
                                <span className="value">{target.radio_type || '802.11n'}</span>
                            </div>
                        </div>

                        <div className="data-section security-section">
                            <div className="section-title">// SECURITY STATUS</div>
                            <div className="data-item">
                                <span className="label">PROTOCOL</span>
                                <span className={`value ${target.danger ? 'danger' : 'safe'}`}>
                                    {target.security}
                                </span>
                            </div>
                            <div className="data-item">
                                <span className="label">VULNERABILITY</span>
                                <span className={`value ${target.danger ? 'danger' : 'safe'}`}>
                                    {getVulnerabilityStatus()}
                                </span>
                            </div>
                            <div className={`status-badge ${target.danger ? 'danger' : 'safe'}`}>
                                {target.danger ? '⚠ NETWORK INSECURE' : '✓ NETWORK SECURED'}
                            </div>
                        </div>
                    </div>
                )}

                <div className="modal-footer">
                    <span className="timestamp">
                        SCAN TIME: {new Date().toLocaleTimeString()}
                    </span>
                </div>
            </div>
        </div>
    );
};

export default LockOnModal;
