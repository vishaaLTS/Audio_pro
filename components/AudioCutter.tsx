
import React, { useState, useEffect, useRef } from 'react';
import { Scissors, Download, Trash2, Undo, Redo, Play, Pause } from 'lucide-react';
import Waveform from './Waveform';
import { cutAudioBuffer, bufferToWav, createAudioContext } from '../services/audioService';

interface AudioCutterProps {
  buffer: AudioBuffer;
  onReset: () => void;
  fileName: string;
}

const AudioCutter: React.FC<AudioCutterProps> = ({ buffer, onReset, fileName }) => {
  const [selection, setSelection] = useState({ start: 0, end: buffer.duration });
  const [playhead, setPlayhead] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioNode, setAudioNode] = useState<AudioBufferSourceNode | null>(null);
  
  const ctxRef = useRef<AudioContext | null>(null);
  const startTimeRef = useRef<number>(0);
  const animationFrameRef = useRef<number | null>(null);

  const getCtx = () => {
    if (!ctxRef.current) {
      ctxRef.current = createAudioContext();
    }
    return ctxRef.current;
  };

  const updatePlayheadPosition = () => {
    if (!isPlaying || !ctxRef.current) return;
    const elapsed = ctxRef.current.currentTime - startTimeRef.current;
    const currentPos = playhead + elapsed;
    
    if (currentPos >= selection.end) {
      handleStop();
    } else {
      // We don't want to set state constantly for visual updates if it causes lag, 
      // but for simple playhead tracking it's usually okay.
      // Alternatively, we could just update a ref and have Waveform use that.
      setPlayhead(currentPos);
      animationFrameRef.current = requestAnimationFrame(updatePlayheadPosition);
    }
  };

  const handleStop = () => {
    if (audioNode) {
      audioNode.stop();
      setAudioNode(null);
    }
    setIsPlaying(false);
    if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
  };

  const handlePlay = () => {
    const ctx = getCtx();
    if (isPlaying) {
      handleStop();
    } else {
      // If playhead is outside selection, reset it to start of selection
      let startFrom = playhead;
      if (startFrom < selection.start || startFrom >= selection.end) {
        startFrom = selection.start;
        setPlayhead(startFrom);
      }

      const node = ctx.createBufferSource();
      node.buffer = buffer;
      node.connect(ctx.destination);
      
      const remainingDuration = selection.end - startFrom;
      
      startTimeRef.current = ctx.currentTime;
      node.start(0, startFrom, remainingDuration);
      
      node.onended = () => {
        setIsPlaying(false);
        if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      };

      setAudioNode(node);
      setIsPlaying(true);
      animationFrameRef.current = requestAnimationFrame(updatePlayheadPosition);
    }
  };

  const handleDownload = () => {
    const cutBuffer = cutAudioBuffer(buffer, selection.start, selection.end, getCtx());
    const wavBlob = bufferToWav(cutBuffer);
    const url = URL.createObjectURL(wavBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cut_${fileName.replace(/\.[^/.]+$/, "")}.wav`;
    a.click();
  };

  const formatTime = (time: number) => {
    const mins = Math.floor(time / 60);
    const secs = (time % 60).toFixed(1);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(4, '0')}`;
  };

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (audioNode) audioNode.stop();
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, [audioNode]);

  return (
    <div className="flex flex-col gap-6 animate-fadeIn">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <Scissors className="w-5 h-5 text-cyan-400" /> Audio Cutter
        </h2>
        <button onClick={onReset} className="text-slate-400 hover:text-white flex items-center gap-2">
          <Trash2 className="w-4 h-4" /> Reset
        </button>
      </div>

      <div className="bg-slate-800/50 p-6 rounded-xl border border-slate-700">
        <div className="mb-4 flex justify-between text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span className="bg-slate-900 px-2 py-0.5 rounded border border-slate-700">{fileName}</span>
            <span className="text-yellow-400 font-mono">Cursor: {formatTime(playhead)}</span>
          </div>
          <span>Total: {formatTime(buffer.duration)}</span>
        </div>
        
        <Waveform 
          buffer={buffer} 
          selection={selection} 
          playhead={playhead}
          onSelectionChange={(start, end) => {
            setSelection({ start, end });
            // Keep playhead within selection if possible, or move it to selection start
            if (playhead < start || playhead > end) {
              setPlayhead(start);
            }
          }}
          onPlayheadChange={(time) => {
            if (!isPlaying) setPlayhead(time);
          }}
        />

        <div className="flex flex-wrap items-center justify-between gap-4 mt-8">
          <div className="flex items-center gap-6">
            <div className="flex flex-col gap-1">
              <label className="text-xs text-slate-500 font-medium">START</label>
              <input 
                type="number" 
                step="0.1"
                min="0"
                max={selection.end}
                value={selection.start.toFixed(1)}
                onChange={(e) => {
                  const val = parseFloat(e.target.value) || 0;
                  setSelection({ ...selection, start: val });
                }}
                className="bg-slate-900 border border-slate-700 rounded px-2 py-1 w-24 text-cyan-400 focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs text-slate-500 font-medium">END</label>
              <input 
                type="number" 
                step="0.1"
                min={selection.start}
                max={buffer.duration}
                value={selection.end.toFixed(1)}
                onChange={(e) => {
                  const val = parseFloat(e.target.value) || buffer.duration;
                  setSelection({ ...selection, end: val });
                }}
                className="bg-slate-900 border border-slate-700 rounded px-2 py-1 w-24 text-cyan-400 focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs text-slate-500 font-medium">SELECTION</label>
              <span className="text-slate-300 font-mono py-1">{(selection.end - selection.start).toFixed(1)}s</span>
            </div>
          </div>

          <div className="flex gap-2">
            <button 
              onClick={handlePlay}
              className={`p-3 rounded-full transition-all ${isPlaying ? 'bg-red-500/20 text-red-400' : 'bg-slate-700 text-white hover:bg-slate-600'}`}
              title={isPlaying ? "Stop" : "Play from cursor"}
            >
              {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
            </button>
            <button 
              onClick={() => setPlayhead(selection.start)}
              className="p-3 bg-slate-700 hover:bg-slate-600 rounded-full transition-colors text-slate-300"
              title="Reset cursor to selection start"
            >
              <Undo className="w-5 h-5" />
            </button>
          </div>

          <button 
            onClick={handleDownload}
            className="px-6 py-3 bg-cyan-600 hover:bg-cyan-500 rounded-lg font-semibold flex items-center gap-2 transition-all shadow-lg shadow-cyan-900/20"
          >
            <Scissors className="w-4 h-4" /> Download Result
          </button>
        </div>
        
        <p className="mt-4 text-xs text-slate-500 text-center italic">
          Tip: Click on the waveform to set the playback cursor (yellow line). Drag the white handles to adjust the selection.
        </p>
      </div>
    </div>
  );
};

export default AudioCutter;
