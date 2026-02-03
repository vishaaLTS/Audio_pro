
import React, { useState } from 'react';
import { 
  Scissors, 
  Mic, 
  RefreshCw, 
  Plus, 
  Settings, 
  Github, 
  Info,
  Menu,
  X,
  Music,
  FileAudio
} from 'lucide-react';
import { ToolType } from './types';
import VocalRemover from './components/VocalRemover';
import AudioCutter from './components/AudioCutter';
import AudioJoiner from './components/AudioJoiner';
import Converter from './components/Converter';
import { loadAudioFile, createAudioContext } from './services/audioService';

const App: React.FC = () => {
  const [activeTool, setActiveTool] = useState<ToolType>(ToolType.REMOVER);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [loadedBuffer, setLoadedBuffer] = useState<AudioBuffer | null>(null);
  const [fileName, setFileName] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const ctx = createAudioContext();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    setIsLoading(true);
    const file = e.target.files[0];
    try {
      const buffer = await loadAudioFile(file, ctx);
      setLoadedBuffer(buffer);
      setFileName(file.name);
    } catch (err) {
      console.error(err);
      alert("Failed to load audio. Please use a standard MP3/WAV/AAC file.");
    } finally {
      setIsLoading(false);
    }
  };

  const menuItems = [
    { id: ToolType.REMOVER, icon: Mic, label: 'Remover' },
    { id: ToolType.CUTTER, icon: Scissors, label: 'Cutter' },
    { id: ToolType.JOINER, icon: Plus, label: 'Joiner' },
    { id: ToolType.CONVERTER, icon: RefreshCw, label: 'Converter' },
  ];

  const resetAudio = () => {
    setLoadedBuffer(null);
    setFileName('');
  };

  return (
    <div className="flex h-screen bg-slate-950 text-slate-200 overflow-hidden">
      {/* Sidebar */}
      <aside className={`${sidebarOpen ? 'w-64' : 'w-20'} bg-slate-900 border-r border-slate-800 transition-all duration-300 flex flex-col`}>
        <div className="p-6 flex items-center gap-3">
          <div className="w-8 h-8 bg-cyan-500 rounded-lg flex items-center justify-center">
            <Music className="w-5 h-5 text-white" />
          </div>
          {sidebarOpen && <span className="font-bold text-xl tracking-tight">AudioStudio</span>}
        </div>

        <nav className="flex-1 px-4 py-6 flex flex-col gap-2">
          {menuItems.map(item => (
            <button
              key={item.id}
              onClick={() => { setActiveTool(item.id); if (item.id !== ToolType.REMOVER && item.id !== ToolType.CONVERTER) resetAudio(); }}
              className={`flex items-center gap-4 p-3 rounded-xl transition-all ${
                activeTool === item.id 
                  ? 'bg-cyan-600/10 text-cyan-400 border border-cyan-500/20' 
                  : 'text-slate-500 hover:bg-slate-800 hover:text-slate-300'
              }`}
            >
              <item.icon className="w-6 h-6 shrink-0" />
              {sidebarOpen && <span className="font-medium">{item.label}</span>}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-800">
           {sidebarOpen && (
             <div className="flex items-center justify-around text-slate-500">
               <Settings className="w-5 h-5 hover:text-white cursor-pointer" />
               <Github className="w-5 h-5 hover:text-white cursor-pointer" />
               <Info className="w-5 h-5 hover:text-white cursor-pointer" />
             </div>
           )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col relative overflow-y-auto">
        <header className="sticky top-0 z-10 p-4 border-b border-slate-800 bg-slate-950/80 backdrop-blur flex items-center justify-between">
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 hover:bg-slate-800 rounded-lg">
            {sidebarOpen ? <Menu className="w-6 h-6" /> : <X className="w-6 h-6" />}
          </button>
          <div className="flex gap-4">
             {/* Simple Lang Switcher Mock */}
             <button className="text-xs font-bold border border-slate-700 px-2 py-1 rounded hover:border-slate-500 transition-colors">EN</button>
          </div>
        </header>

        <div className="flex-1 container mx-auto px-6 py-12 max-w-6xl">
          {!loadedBuffer && activeTool !== ToolType.JOINER && activeTool !== ToolType.CONVERTER ? (
            <div className="flex flex-col items-center justify-center min-h-[60vh] text-center gap-8">
              <div className="space-y-4 max-w-2xl">
                <h1 className="text-5xl font-extrabold tracking-tight">
                  {activeTool === ToolType.REMOVER ? 'Vocal Remover and Isolation' : 'Precision Audio Cutter'}
                </h1>
                <p className="text-xl text-slate-400 font-light">
                  Separate voice from music or cut audio with high-precision visual tools. Powered by browser-native DSP algorithms.
                </p>
              </div>

              <div className="relative group">
                <div className="absolute -inset-1 bg-gradient-to-r from-cyan-600 to-purple-600 rounded-2xl blur opacity-25 group-hover:opacity-100 transition duration-1000 group-hover:duration-200"></div>
                <label className="relative flex flex-col items-center justify-center w-80 h-48 border-2 border-dashed border-slate-700 rounded-2xl bg-slate-900 hover:bg-slate-800 transition-all cursor-pointer group">
                  <div className="flex flex-col items-center justify-center pt-5 pb-6">
                    <div className="p-4 bg-slate-800 rounded-full mb-4 group-hover:scale-110 transition-transform">
                      {isLoading ? <RefreshCw className="w-8 h-8 text-cyan-500 animate-spin" /> : <FileAudio className="w-8 h-8 text-cyan-500" />}
                    </div>
                    <p className="mb-2 text-sm text-slate-200 font-semibold">Click to upload or drag and drop</p>
                    <p className="text-xs text-slate-500">MP3, WAV, AAC, or FLAC</p>
                  </div>
                  <input type="file" className="hidden" accept="audio/*" onChange={handleFileChange} />
                </label>
              </div>
            </div>
          ) : (
            <div className="w-full">
              {activeTool === ToolType.REMOVER && loadedBuffer && <VocalRemover buffer={loadedBuffer} fileName={fileName} onReset={resetAudio} />}
              {activeTool === ToolType.CUTTER && loadedBuffer && <AudioCutter buffer={loadedBuffer} fileName={fileName} onReset={resetAudio} />}
              {activeTool === ToolType.JOINER && <AudioJoiner />}
              {activeTool === ToolType.CONVERTER && <Converter />}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default App;
