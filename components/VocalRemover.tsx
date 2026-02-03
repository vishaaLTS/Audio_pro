
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Mic, Music, Download, Play, Pause, Sliders, Loader2, Sparkles, Filter, Info } from 'lucide-react';
import Waveform from './Waveform';
import { processVocalRemover, createAudioContext, bufferToWav } from '../services/audioService';

interface VocalRemoverProps {
  buffer: AudioBuffer;
  onReset: () => void;
  fileName: string;
}

const VocalRemover: React.FC<VocalRemoverProps> = ({ buffer, onReset, fileName }) => {
  const [isProcessing, setIsProcessing] = useState(true);
  const [separated, setSeparated] = useState<{ vocal: AudioBuffer; music: AudioBuffer } | null>(null);
  const [vocalVol, setVocalVol] = useState(100);
  const [musicVol, setMusicVol] = useState(100);
  const [strength, setStrength] = useState(0.8); // Separation strength / Accuracy
  const [intensity, setIntensity] = useState(1.1); // Vocal Presence
  const [isPlaying, setIsPlaying] = useState(false);
  const [nodes, setNodes] = useState<{ vocal: AudioBufferSourceNode; music: AudioBufferSourceNode; vGain: GainNode; mGain: GainNode } | null>(null);

  const ctxRef = useRef<AudioContext | null>(null);

  const getCtx = () => {
    if (!ctxRef.current) ctxRef.current = createAudioContext();
    return ctxRef.current;
  };

  const runSeparation = useCallback(async () => {
    setIsProcessing(true);
    // Debounce processing slightly for UI smoothness
    await new Promise(r => setTimeout(r, 600));
    const result = processVocalRemover(buffer, getCtx(), intensity, strength);
    setSeparated(result);
    setIsProcessing(false);
  }, [buffer, strength, intensity]);

  useEffect(() => {
    runSeparation();
  }, [buffer]);

  const handlePlayToggle = () => {
    const ctx = getCtx();
    if (isPlaying) {
      nodes?.vocal.stop();
      nodes?.music.stop();
      setIsPlaying(false);
      setNodes(null);
    } else if (separated) {
      const vSource = ctx.createBufferSource();
      const mSource = ctx.createBufferSource();
      const vGain = ctx.createGain();
      const mGain = ctx.createGain();

      vSource.buffer = separated.vocal;
      mSource.buffer = separated.music;

      vGain.gain.value = vocalVol / 100;
      mGain.gain.value = musicVol / 100;

      vSource.connect(vGain).connect(ctx.destination);
      mSource.connect(mGain).connect(ctx.destination);

      vSource.start();
      mSource.start();

      vSource.onended = () => setIsPlaying(false);

      setNodes({ vocal: vSource, music: mSource, vGain, mGain });
      setIsPlaying(true);
    }
  };

  useEffect(() => {
    if (nodes && ctxRef.current) {
      nodes.vGain.gain.setTargetAtTime(vocalVol / 100, ctxRef.current.currentTime, 0.05);
      nodes.mGain.gain.setTargetAtTime(musicVol / 100, ctxRef.current.currentTime, 0.05);
    }
  }, [vocalVol, musicVol]);

  const downloadPart = (type: 'vocal' | 'music') => {
    if (!separated) return;
    const buf = type === 'vocal' ? separated.vocal : separated.music;
    const wavBlob = bufferToWav(buf);
    const url = URL.createObjectURL(wavBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${type}_pured_${fileName.replace(/\.[^/.]+$/, "")}.wav`;
    a.click();
  };

  return (
    <div className="flex flex-col gap-6 animate-fadeIn pb-32">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-black flex items-center gap-3 bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-indigo-400">
            <Sparkles className="w-8 h-8 text-cyan-400" /> Center Channel Separation
          </h2>
          <p className="text-slate-500 mt-1 text-sm flex items-center gap-2">
             <Filter className="w-4 h-4" /> Non-linear phase rejection algorithm active
          </p>
        </div>
        <button onClick={onReset} className="px-5 py-2.5 text-slate-300 hover:text-white bg-slate-900 border border-slate-700 rounded-2xl hover:border-slate-500 transition-all text-sm font-bold shadow-xl">
          Change File
        </button>
      </div>

      {/* Accuracy & Isolation Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-900/40 p-6 rounded-[2rem] border border-slate-800 backdrop-blur-sm">
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <label className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
              Instrument Rejection <Info className="w-3 h-3 opacity-50" />
            </label>
            <span className="text-xs font-mono text-cyan-400">{(strength * 100).toFixed(0)}%</span>
          </div>
          <input 
            type="range" 
            min="0.5" 
            max="1" 
            step="0.01" 
            value={strength} 
            onChange={(e) => setStrength(parseFloat(e.target.value))}
            onMouseUp={runSeparation}
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
          />
          <div className="flex justify-between text-[10px] text-slate-600 font-bold">
            <span>NATURAL</span>
            <span>PURE VOX</span>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <label className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
              Vocal Presence <Info className="w-3 h-3 opacity-50" />
            </label>
            <span className="text-xs font-mono text-indigo-400">{(intensity * 10).toFixed(1)}x</span>
          </div>
          <input 
            type="range" 
            min="0.8" 
            max="1.5" 
            step="0.01" 
            value={intensity} 
            onChange={(e) => setIntensity(parseFloat(e.target.value))}
            onMouseUp={runSeparation}
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
          />
          <div className="flex justify-between text-[10px] text-slate-600 font-bold">
            <span>SOFT</span>
            <span>BOOSTED</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 relative">
        {isProcessing && (
          <div className="absolute inset-0 z-20 bg-slate-950/70 backdrop-blur-md rounded-[2.5rem] flex flex-col items-center justify-center border border-slate-800 shadow-inner">
            <div className="relative">
               <div className="absolute -inset-4 bg-cyan-500/20 blur-xl animate-pulse rounded-full"></div>
               <Loader2 className="w-12 h-12 text-cyan-400 animate-spin relative" />
            </div>
            <p className="text-xs font-black tracking-[0.3em] text-slate-400 uppercase mt-8">Analyzing Stereo Correlation...</p>
          </div>
        )}

        {/* Instrumental Track */}
        <div className="bg-slate-900/60 p-8 rounded-[2.5rem] border border-slate-800 hover:border-slate-700 transition-all group">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-5">
              <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 group-hover:border-cyan-500/20 transition-colors">
                <Music className="w-6 h-6 text-cyan-400" />
              </div>
              <div>
                <span className="block font-black text-xl text-slate-100 tracking-tight">Music Only</span>
                <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Side Channel Focus</span>
              </div>
            </div>
            <button 
              onClick={() => downloadPart('music')}
              className="p-3 bg-slate-950 hover:bg-cyan-600 text-slate-500 hover:text-white rounded-2xl border border-slate-800 transition-all shadow-lg"
              title="Download Music"
            >
              <Download className="w-5 h-5" />
            </button>
          </div>
          <Waveform buffer={separated?.music || null} color="#06b6d4" className="h-44" interactive={false} />
          <div className="mt-8 flex items-center gap-6">
             <Sliders className="w-4 h-4 text-slate-600" />
             <input 
              type="range" 
              className="flex-1 accent-cyan-500 h-1 bg-slate-800 rounded-lg appearance-none" 
              value={musicVol} 
              onChange={(e) => setMusicVol(parseInt(e.target.value))} 
            />
            <span className="text-xs font-mono text-slate-500 w-10 text-right">{musicVol}%</span>
          </div>
        </div>

        {/* Vocal Track */}
        <div className="bg-slate-900/60 p-8 rounded-[2.5rem] border border-slate-800 hover:border-slate-700 transition-all group">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-5">
              <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 group-hover:border-indigo-500/20 transition-colors">
                <Mic className="w-6 h-6 text-indigo-400" />
              </div>
              <div>
                <span className="block font-black text-xl text-slate-100 tracking-tight">Vocals Only</span>
                <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Center Channel Extract</span>
              </div>
            </div>
            <button 
              onClick={() => downloadPart('vocal')}
              className="p-3 bg-slate-950 hover:bg-indigo-600 text-slate-500 hover:text-white rounded-2xl border border-slate-800 transition-all shadow-lg"
              title="Download Vocals"
            >
              <Download className="w-5 h-5" />
            </button>
          </div>
          <Waveform buffer={separated?.vocal || null} color="#6366f1" className="h-44" interactive={false} />
          <div className="mt-8 flex items-center gap-6">
            <Sliders className="w-4 h-4 text-slate-600" />
            <input 
              type="range" 
              className="flex-1 accent-indigo-500 h-1 bg-slate-800 rounded-lg appearance-none" 
              value={vocalVol} 
              onChange={(e) => setVocalVol(parseInt(e.target.value))} 
            />
            <span className="text-xs font-mono text-slate-500 w-10 text-right">{vocalVol}%</span>
          </div>
        </div>
      </div>

      {/* Playback Control Dock */}
      <div className="fixed bottom-10 left-1/2 -translate-x-1/2 z-40 flex items-center gap-6 bg-slate-950/80 backdrop-blur-2xl px-12 py-6 rounded-full border border-slate-800 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.6)] ring-1 ring-white/5 group hover:ring-cyan-500/20 transition-all">
        <button 
          onClick={handlePlayToggle}
          className={`group/btn relative p-6 rounded-full transition-all shadow-2xl active:scale-90 ${isPlaying ? 'bg-rose-600' : 'bg-cyan-500 hover:bg-cyan-400'}`}
        >
          <div className="absolute inset-0 bg-white/20 rounded-full scale-0 group-hover/btn:scale-110 transition-transform"></div>
          {isPlaying ? <Pause className="w-8 h-8 text-white fill-white relative" /> : <Play className="w-8 h-8 text-white fill-white ml-1 relative" />}
        </button>
        
        <div className="hidden sm:block border-l border-slate-800 pl-8 space-y-1">
          <p className="text-[10px] text-slate-500 uppercase tracking-[0.25em] font-black">Spatial Mastering</p>
          <p className="text-sm font-bold text-slate-100 max-w-[200px] truncate">{fileName}</p>
        </div>
      </div>
    </div>
  );
};

export default VocalRemover;
