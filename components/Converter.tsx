
import React, { useState } from 'react';
import { RefreshCw, Download, FileAudio, CheckCircle2, Loader2 } from 'lucide-react';
import { createAudioContext, loadAudioFile, bufferToWav } from '../services/audioService';

const Converter: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [isConverting, setIsConverting] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const ctx = createAudioContext();

  const handleConvert = async () => {
    if (!file) return;
    setIsConverting(true);
    try {
      const buffer = await loadAudioFile(file, ctx);
      const wavBlob = bufferToWav(buffer);
      setResult(URL.createObjectURL(wavBlob));
    } catch (err) {
      console.error(err);
    } finally {
      setIsConverting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 animate-fadeIn max-w-2xl mx-auto py-12">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold mb-2">MP3 to WAV Converter</h2>
        <p className="text-slate-400">Convert your audio files to high-quality uncompressed WAV format.</p>
      </div>

      <div className="bg-slate-800/40 border-2 border-dashed border-slate-700 rounded-3xl p-12 flex flex-col items-center gap-6">
        {!file ? (
          <>
            <div className="p-6 bg-slate-900 rounded-full border border-slate-700">
              <FileAudio className="w-12 h-12 text-slate-600" />
            </div>
            <label className="px-8 py-3 bg-cyan-600 hover:bg-cyan-500 rounded-xl font-bold cursor-pointer transition-all">
              Choose File
              <input type="file" className="hidden" accept="audio/mpeg" onChange={e => setFile(e.target.files?.[0] || null)} />
            </label>
            <p className="text-xs text-slate-500">Supports .mp3 files up to 50MB</p>
          </>
        ) : (
          <div className="w-full space-y-6">
            <div className="flex items-center gap-4 bg-slate-900 p-4 rounded-xl border border-slate-700">
              <FileAudio className="w-8 h-8 text-cyan-400" />
              <div className="flex-1 overflow-hidden">
                <p className="text-sm font-semibold truncate">{file.name}</p>
                <p className="text-xs text-slate-500">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
              </div>
              <button onClick={() => { setFile(null); setResult(null); }} className="text-xs text-slate-400 hover:text-white underline">Change</button>
            </div>

            {!result ? (
              <button 
                onClick={handleConvert}
                disabled={isConverting}
                className="w-full py-4 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-xl shadow-cyan-900/20"
              >
                {isConverting ? <Loader2 className="w-5 h-5 animate-spin" /> : <RefreshCw className="w-5 h-5" />}
                {isConverting ? 'Converting...' : 'Convert to WAV'}
              </button>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-center gap-2 text-emerald-400 font-medium">
                  <CheckCircle2 className="w-5 h-5" /> Conversion Complete!
                </div>
                <a 
                  href={result} 
                  download={file.name.replace(/\.[^/.]+$/, "") + ".wav"}
                  className="w-full py-4 bg-emerald-600 hover:bg-emerald-500 rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-xl shadow-emerald-900/20 text-white"
                >
                  <Download className="w-5 h-5" /> Download WAV
                </a>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Converter;
