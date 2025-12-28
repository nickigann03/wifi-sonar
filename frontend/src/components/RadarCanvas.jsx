/**
 * 📡 RadarCanvas Component
 * Military-grade radar visualization using HTML5 Canvas
 * Features: Sweep animation, blips, grid rings, hover detection
 */

import React, { useEffect, useRef, useCallback, useState } from 'react';
import './RadarCanvas.css';

const RadarCanvas = ({ targets, onTargetHover, onTargetClick, selectedTarget }) => {
  const canvasRef = useRef(null);
  const animationRef = useRef(null);
  const angleRef = useRef(0);
  const mouseRef = useRef({ x: 0, y: 0 });
  const [hoveredTarget, setHoveredTarget] = useState(null);
  
  // Configuration
  const config = {
    centerX: 350,
    centerY: 350,
    maxRadius: 320,
    rings: [100, 180, 250, 320], // Distance rings
    ringLabels: ['-30dBm', '-50dBm', '-70dBm', '-90dBm'],
    sweepSpeed: 0.015,
    trailLength: 0.8,
    colors: {
      background: '#050505',
      grid: '#003300',
      gridBright: '#004400',
      sweep: '#00ff00',
      blipSafe: '#00ffff',
      blipDanger: '#ff0000',
      center: '#00ff00',
      text: '#00aa00',
    }
  };

  // Convert signal strength (0-100) to distance from center
  const signalToDistance = (signal) => {
    // Strong signal = close to center, weak = far
    const normalized = Math.max(0, Math.min(100, signal));
    return config.maxRadius - (normalized / 100) * (config.maxRadius - 40);
  };

  // Generate consistent angle for each network (based on SSID hash)
  const getNetworkAngle = (ssid, bssid) => {
    const str = ssid + bssid;
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5) - hash) + str.charCodeAt(i);
      hash = hash & hash;
    }
    return (Math.abs(hash) % 360) * (Math.PI / 180);
  };

  // Check if mouse is over a target
  const getTargetAtPosition = useCallback((x, y) => {
    if (!targets || targets.length === 0) return null;
    
    for (const target of targets) {
      const angle = getNetworkAngle(target.ssid, target.bssid);
      const distance = signalToDistance(target.signal);
      const targetX = config.centerX + distance * Math.cos(angle);
      const targetY = config.centerY + distance * Math.sin(angle);
      
      const dx = x - targetX;
      const dy = y - targetY;
      const hitRadius = target.danger ? 12 : 10;
      
      if (dx * dx + dy * dy <= hitRadius * hitRadius) {
        return target;
      }
    }
    return null;
  }, [targets]);

  // Mouse move handler
  const handleMouseMove = useCallback((e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvas.width / rect.width);
    const y = (e.clientY - rect.top) * (canvas.height / rect.height);
    
    mouseRef.current = { x, y };
    
    const target = getTargetAtPosition(x, y);
    if (target !== hoveredTarget) {
      setHoveredTarget(target);
      if (onTargetHover) onTargetHover(target);
    }
    
    canvas.style.cursor = target ? 'pointer' : 'default';
  }, [getTargetAtPosition, hoveredTarget, onTargetHover]);

  // Click handler
  const handleClick = useCallback((e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvas.width / rect.width);
    const y = (e.clientY - rect.top) * (canvas.height / rect.height);
    
    const target = getTargetAtPosition(x, y);
    if (target && onTargetClick) {
      onTargetClick(target);
    }
  }, [getTargetAtPosition, onTargetClick]);

  // Main render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
    const render = () => {
      const { centerX, centerY, maxRadius, rings, colors } = config;
      
      // Clear with fade effect for trail
      ctx.fillStyle = 'rgba(5, 5, 5, 0.15)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      // Draw grid cross
      ctx.strokeStyle = colors.grid;
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 10]);
      
      // Vertical line
      ctx.beginPath();
      ctx.moveTo(centerX, centerY - maxRadius);
      ctx.lineTo(centerX, centerY + maxRadius);
      ctx.stroke();
      
      // Horizontal line
      ctx.beginPath();
      ctx.moveTo(centerX - maxRadius, centerY);
      ctx.lineTo(centerX + maxRadius, centerY);
      ctx.stroke();
      
      // Diagonal lines
      const diag = maxRadius * 0.707; // cos(45°)
      ctx.beginPath();
      ctx.moveTo(centerX - diag, centerY - diag);
      ctx.lineTo(centerX + diag, centerY + diag);
      ctx.stroke();
      
      ctx.beginPath();
      ctx.moveTo(centerX + diag, centerY - diag);
      ctx.lineTo(centerX - diag, centerY + diag);
      ctx.stroke();
      
      ctx.setLineDash([]);
      
      // Draw distance rings
      rings.forEach((radius, index) => {
        ctx.strokeStyle = colors.grid;
        ctx.lineWidth = index === rings.length - 1 ? 2 : 1;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.stroke();
        
        // Ring labels
        ctx.fillStyle = colors.text;
        ctx.font = '10px "Share Tech Mono", monospace';
        ctx.fillText(config.ringLabels[index], centerX + radius - 35, centerY - 5);
      });
      
      // Draw center point (Your device)
      ctx.fillStyle = colors.center;
      ctx.shadowBlur = 15;
      ctx.shadowColor = colors.center;
      ctx.beginPath();
      ctx.arc(centerX, centerY, 6, 0, Math.PI * 2);
      ctx.fill();
      
      // Center label
      ctx.shadowBlur = 0;
      ctx.fillStyle = colors.center;
      ctx.font = 'bold 9px "Orbitron", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('YOU', centerX, centerY + 20);
      ctx.textAlign = 'left';
      
      // Draw sweep line with gradient trail
      const sweepAngle = angleRef.current;
      const sweepX = centerX + maxRadius * Math.cos(sweepAngle);
      const sweepY = centerY + maxRadius * Math.sin(sweepAngle);
      
      // Draw sweep trail (arc)
      for (let i = config.trailLength; i > 0; i -= 0.05) {
        const trailAngle = sweepAngle - i;
        const alpha = (1 - i / config.trailLength) * 0.3;
        
        ctx.strokeStyle = `rgba(0, 255, 0, ${alpha})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(centerX, centerY, maxRadius - 1, trailAngle, trailAngle + 0.05);
        ctx.stroke();
      }
      
      // Main sweep line
      const gradient = ctx.createLinearGradient(centerX, centerY, sweepX, sweepY);
      gradient.addColorStop(0, 'rgba(0, 255, 0, 0)');
      gradient.addColorStop(0.5, 'rgba(0, 255, 0, 0.3)');
      gradient.addColorStop(1, 'rgba(0, 255, 0, 0.9)');
      
      ctx.strokeStyle = gradient;
      ctx.lineWidth = 3;
      ctx.shadowBlur = 10;
      ctx.shadowColor = colors.sweep;
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.lineTo(sweepX, sweepY);
      ctx.stroke();
      ctx.shadowBlur = 0;
      
      // Draw targets (blips)
      if (targets && targets.length > 0) {
        targets.forEach((target) => {
          const angle = getNetworkAngle(target.ssid, target.bssid);
          const distance = signalToDistance(target.signal);
          const x = centerX + distance * Math.cos(angle);
          const y = centerY + distance * Math.sin(angle);
          
          // Check if sweep just passed this target (within ~30 degrees behind)
          const angleDiff = ((sweepAngle - angle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
          const isRecentlySwept = angleDiff < 0.5 && angleDiff > 0;
          
          // Determine blip appearance
          const isHovered = hoveredTarget && hoveredTarget.id === target.id;
          const isSelected = selectedTarget && selectedTarget.id === target.id;
          const blipColor = target.danger ? colors.blipDanger : colors.blipSafe;
          
          // Calculate glow intensity based on sweep position
          let glowIntensity = isRecentlySwept ? 1 - (angleDiff / 0.5) : 0.3;
          if (isHovered || isSelected) glowIntensity = 1;
          
          // Draw blip glow
          ctx.shadowBlur = 15 + (glowIntensity * 10);
          ctx.shadowColor = blipColor;
          
          // Blip size
          let blipSize = target.danger ? 6 : 5;
          if (isHovered) blipSize += 2;
          if (isSelected) blipSize += 3;
          
          // Draw blip
          ctx.fillStyle = blipColor;
          ctx.globalAlpha = 0.3 + (glowIntensity * 0.7);
          ctx.beginPath();
          ctx.arc(x, y, blipSize, 0, Math.PI * 2);
          ctx.fill();
          
          // Inner bright dot
          ctx.globalAlpha = 1;
          ctx.beginPath();
          ctx.arc(x, y, blipSize * 0.5, 0, Math.PI * 2);
          ctx.fill();
          
          // Draw pulse ring for danger
          if (target.danger) {
            const pulseRadius = blipSize + 5 + Math.sin(Date.now() * 0.01) * 3;
            ctx.strokeStyle = colors.blipDanger;
            ctx.lineWidth = 1;
            ctx.globalAlpha = 0.5 + Math.sin(Date.now() * 0.01) * 0.3;
            ctx.beginPath();
            ctx.arc(x, y, pulseRadius, 0, Math.PI * 2);
            ctx.stroke();
          }
          
          // Draw selection ring
          if (isSelected) {
            ctx.strokeStyle = blipColor;
            ctx.lineWidth = 2;
            ctx.globalAlpha = 0.8;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.arc(x, y, blipSize + 8, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
          }
          
          ctx.globalAlpha = 1;
          ctx.shadowBlur = 0;
          
          // Draw SSID label on hover
          if (isHovered || isSelected) {
            ctx.fillStyle = blipColor;
            ctx.font = 'bold 10px "Share Tech Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText(target.ssid.substring(0, 20), x, y - blipSize - 8);
            ctx.textAlign = 'left';
          }
        });
      }
      
      // Update sweep angle
      angleRef.current += config.sweepSpeed;
      if (angleRef.current >= Math.PI * 2) {
        angleRef.current = 0;
      }
      
      animationRef.current = requestAnimationFrame(render);
    };
    
    render();
    
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [targets, hoveredTarget, selectedTarget]);

  // Event listeners
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('click', handleClick);
    
    return () => {
      canvas.removeEventListener('mousemove', handleMouseMove);
      canvas.removeEventListener('click', handleClick);
    };
  }, [handleMouseMove, handleClick]);

  return (
    <div className="radar-container">
      <canvas 
        ref={canvasRef}
        width={700}
        height={700}
        className="radar-canvas"
      />
      
      {/* Corner decorations */}
      <div className="radar-corner radar-corner-tl"></div>
      <div className="radar-corner radar-corner-tr"></div>
      <div className="radar-corner radar-corner-bl"></div>
      <div className="radar-corner radar-corner-br"></div>
      
      {/* Cardinal directions */}
      <span className="radar-direction radar-n">N</span>
      <span className="radar-direction radar-e">E</span>
      <span className="radar-direction radar-s">S</span>
      <span className="radar-direction radar-w">W</span>
    </div>
  );
};

export default RadarCanvas;
