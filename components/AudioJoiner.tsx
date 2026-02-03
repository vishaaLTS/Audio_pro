
import React, { useState } from 'react';
import { Plus, Trash2, Download, Save, Play, Pause, List } from 'lucide-react';
import Waveform from './Waveform';
import { joinAudioBuffers, bufferToWav, createAudioContext, loadAudioFile } from '../services/audioService';

const AudioJoiner: React.FC = () => {
  const [tracks, setTracks] = useState<{ id: string; buffer: AudioBuffer; name: string }[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioNode, setAudioNode] = useState<AudioBufferSourceNode | null>(null);
  const ctx = createAudioContext();

  const handleAddFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    const file = e.target.files[0];
    const buffer = await loadAudioFile(file, ctx);
    setTracks([...tracks, { id: crypto.randomUUID(), buffer, name: file.name }]);
  };

  const removeTrack = (id: string) => {
    setTracks(tracks.filter(t => t.id !== id));
  };

  const handlePlayPreview = async () => {
    if (isPlaying) {
      audioNode?.stop();
      setIsPlaying(false);
    } else if (tracks.length > 0) {
      const joined = joinAudioBuffers(tracks.map(t => t.buffer), ctx);
      const source = ctx.createBufferSource();
      source.buffer = joined;
      source.connect(ctx.destination);
      source.start();
      source.onended = () => setIsPlaying(false);
      setAudioNode(source);
      setIsPlaying(true);
    }
  };

  const handleSave = () => {
    if (tracks.length === 0) return;
    const joined = joinAudioBuffers(tracks.map(t => t.buffer), ctx);
    const wavBlob = bufferToWav(joined);
    const url = URL.createObjectURL(wavBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `merged_audio_${new Date().getTime()}.wav`;
    a.click();
  };

  return (
    <div className="flex flex-col gap-6 animate-fadeIn">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <Plus className="w-5 h-5 text-emerald-400" /> Audio Joiner
        </h2>
        <div className="flex gap-2">
          <label className="cursor-pointer px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-slate-200 transition-colors flex items-center gap-2">
            <Plus className="w-4 h-4" /> Add Track
            <input type="file" className="hidden" accept="audio/*" onChange={handleAddFile} />
          </label>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        {tracks.length === 0 ? (
          <div className="border-2 border-dashed border-slate-700 rounded-2xl p-12 text-center text-slate-500">
            <List className="w-12 h-12 mx-auto mb-4 opacity-20" />
            <p>Add two or more tracks to join them together</p>
          </div>
        ) : (
          tracks.map((track, idx) => (
            <div key={track.id} className="bg-slate-800/40 border border-slate-700 rounded-xl p-4 flex flex-col gap-3 group">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-slate-300">
                  {idx + 1}. {track.name}
                </span>
                <button onClick={() => removeTrack(track.id)} className="p-1 hover:text-red-400 text-slate-500 transition-colors">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <Waveform buffer={track.buffer} className="h-16" interactive={false} color="#10b981" />
            </div>
          ))
        )}
      </div>

      {tracks.length > 0 && (
        <div className="mt-8 flex justify-center gap-4">
          <button 
            onClick={handlePlayPreview}
            className="px-8 py-3 bg-slate-800 hover:bg-slate-700 rounded-full font-semibold border border-slate-700 flex items-center gap-2 transition-all"
          >
            {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />} Preview Sequence
          </button>
          <button 
            onClick={handleSave}
            className="px-8 py-3 bg-emerald-600 hover:bg-emerald-500 rounded-full font-semibold flex items-center gap-2 transition-all shadow-lg shadow-emerald-900/20"
          >
            <Save className="w-5 h-5" /> Save Result
          </button>
        </div>
      )}
    </div>
  );
};

export default AudioJoiner;
