
import React, { useEffect, useRef, useState } from 'react';

interface WaveformProps {
  buffer: AudioBuffer | null;
  selection?: { start: number; end: number };
  playhead?: number;
  onSelectionChange?: (start: number, end: number) => void;
  onPlayheadChange?: (time: number) => void;
  className?: string;
  color?: string;
  interactive?: boolean;
}

const Waveform: React.FC<WaveformProps> = ({ 
  buffer, 
  selection, 
  playhead,
  onSelectionChange, 
  onPlayheadChange,
  className = "h-48", 
  color = "#22d3ee",
  interactive = true 
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragType, setDragType] = useState<'start' | 'end' | 'both' | 'playhead' | null>(null);

  useEffect(() => {
    if (!buffer || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const width = rect.width;
    const height = rect.height;
    const data = buffer.getChannelData(0);
    const step = Math.ceil(data.length / width);
    const amp = height / 2;

    ctx.clearRect(0, 0, width, height);
    
    // Draw background
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, width, height);

    // Draw grid
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 0.5;
    for (let i = 0; i < width; i += width / 10) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, height);
      ctx.stroke();
    }

    // Draw Waveform
    ctx.beginPath();
    ctx.moveTo(0, amp);
    for (let i = 0; i < width; i++) {
      let min = 1.0;
      let max = -1.0;
      for (let j = 0; j < step; j++) {
        const datum = data[i * step + j];
        if (datum < min) min = datum;
        if (datum > max) max = datum;
      }
      ctx.lineTo(i, (1 + min) * amp);
      ctx.lineTo(i, (1 + max) * amp);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Draw Selection Overlay
    if (selection) {
      const startX = (selection.start / buffer.duration) * width;
      const endX = (selection.end / buffer.duration) * width;
      
      // Dim non-selected areas
      ctx.fillStyle = 'rgba(15, 23, 42, 0.6)';
      ctx.fillRect(0, 0, startX, height);
      ctx.fillRect(endX, 0, width - endX, height);

      // Highlight selection
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = 1;
      ctx.strokeRect(startX, 0, endX - startX, height);

      // Draw handles
      ctx.fillStyle = '#fff';
      ctx.fillRect(startX - 1, 0, 2, height);
      ctx.fillRect(endX - 1, 0, 2, height);
      
      // Handle indicators
      ctx.beginPath();
      ctx.arc(startX, height / 2, 4, 0, Math.PI * 2);
      ctx.arc(endX, height / 2, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw Playhead (Cursor)
    if (typeof playhead === 'number') {
      const px = (playhead / buffer.duration) * width;
      ctx.strokeStyle = '#facc15'; // Yellow-400 for cursor
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, height);
      ctx.stroke();

      // Small cursor head
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(px - 5, 0);
      ctx.lineTo(px + 5, 0);
      ctx.lineTo(px, 8);
      ctx.closePath();
      ctx.fill();
    }
  }, [buffer, selection, playhead, color]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!interactive || !buffer || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const time = (x / rect.width) * buffer.duration;

    if (selection) {
      const startX = (selection.start / buffer.duration) * rect.width;
      const endX = (selection.end / buffer.duration) * rect.width;
      
      // Check if clicking near handles
      if (Math.abs(x - startX) < 15) {
        setDragType('start');
        setIsDragging(true);
      } else if (Math.abs(x - endX) < 15) {
        setDragType('end');
        setIsDragging(true);
      } else {
        // Just move playhead
        if (onPlayheadChange) onPlayheadChange(time);
        setDragType('playhead');
        setIsDragging(true);
      }
    } else {
      if (onPlayheadChange) onPlayheadChange(time);
      setDragType('playhead');
      setIsDragging(true);
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !buffer || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
    const time = (x / rect.width) * buffer.duration;

    if (dragType === 'start' && onSelectionChange && selection) {
      onSelectionChange(Math.min(time, selection.end - 0.01), selection.end);
    } else if (dragType === 'end' && onSelectionChange && selection) {
      onSelectionChange(selection.start, Math.max(time, selection.start + 0.01));
    } else if (dragType === 'playhead' && onPlayheadChange) {
      onPlayheadChange(time);
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    setDragType(null);
  };

  return (
    <div className={`relative rounded-lg overflow-hidden border border-slate-700 ${className}`}>
      <canvas 
        ref={canvasRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        className="w-full h-full cursor-pointer"
      />
    </div>
  );
};

export default Waveform;
