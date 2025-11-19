
import React, { useState, useCallback } from 'react';
import { Loader2, Sparkles, Video as VideoIcon, KeyRound, ExternalLink, AlertCircle } from 'lucide-react';
import { checkApiKey, promptForApiKey, analyzeAudio, generateVeoVideo } from './services/geminiService';
import { AppState, AnalysisResult, GeneratedAsset } from './types';
import FileUpload from './components/FileUpload';
import ReelPlayer from './components/ReelPlayer';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [loadingMsg, setLoadingMsg] = useState<string>("");
  const [assets, setAssets] = useState<GeneratedAsset | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFileProcess = useCallback(async (file: File) => {
    try {
      setErrorMsg(null);
      setAppState(AppState.ANALYZING);
      
      // 1. API Key Check (Veo requires user selection)
      setLoadingMsg("Verificando acceso a Google AI Studio...");
      let hasKey = await checkApiKey();
      if (!hasKey) {
         setLoadingMsg("Por favor selecciona tu API Key...");
         await promptForApiKey();
         // Wait a moment for state to settle (race condition mitigation)
         await new Promise(resolve => setTimeout(resolve, 1000));
         
         // Re-check if key was selected
         hasKey = await checkApiKey();
         if (!hasKey) {
             setAppState(AppState.IDLE);
             setErrorMsg("No se seleccionó ninguna API Key. Es necesaria para generar el video.");
             return;
         }
      }

      // 2. Analyze Audio
      setLoadingMsg("Escuchando tu audio y encontrando el momento viral...");
      const analysis = await analyzeAudio(file);
      console.log("Analysis complete:", analysis);

      // 3. Generate Video Background
      setAppState(AppState.GENERATING_VIDEO);
      setLoadingMsg(`Generando video: "${analysis.visualPrompt}"...`);
      
      let videoUrl: string | null = null;
      try {
        videoUrl = await generateVeoVideo(analysis.visualPrompt);
      } catch (videoErr) {
        console.error("Veo generation failed, continuing with placeholder", videoErr);
        // We allow it to fail and just show placeholder to not block the whole flow
      }

      // 4. Prepare Assets
      const audioUrl = URL.createObjectURL(file);
      setAssets({
        audioUrl,
        videoUrl,
        analysis
      });

      setAppState(AppState.READY);

    } catch (err: any) {
      console.error(err);
      setAppState(AppState.ERROR);
      setErrorMsg(err.message || "Ocurrió un error inesperado.");
    }
  }, []);

  const handleReset = () => {
    setAppState(AppState.IDLE);
    setAssets(null);
    setErrorMsg(null);
  };

  const openBilling = () => {
      window.open('https://ai.google.dev/gemini-api/docs/billing', '_blank');
  }

  return (
    <div className="min-h-screen flex flex-col bg-black text-white relative overflow-hidden selection:bg-blue-500/30">
      {/* Background Grid */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#18181b_1px,transparent_1px),linear-gradient(to_bottom,#18181b_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none z-0" />
      
      {/* Navbar */}
      <nav className="relative z-10 w-full border-b border-zinc-800 bg-black/50 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center shadow-lg shadow-purple-500/20">
               <Sparkles className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-xl tracking-tight">Audio2Reel</span>
          </div>
          <div className="flex items-center gap-4">
             <button onClick={openBilling} className="text-xs text-zinc-400 hover:text-white transition-colors flex items-center gap-1">
                <span>Precios Gemini</span>
                <ExternalLink className="w-3 h-3" />
             </button>
             <div className="h-4 w-px bg-zinc-800" />
             <div className="flex items-center gap-2 text-xs font-mono text-zinc-500">
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                Gemini 2.5 + Veo
             </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center p-6 w-full max-w-7xl mx-auto">
        
        {/* Error Display - Shown if there is an error message */}
        {errorMsg && (
          <div className="w-full max-w-md bg-red-900/20 border border-red-800 rounded-xl p-4 flex items-start gap-3 mb-8 animate-fade-in">
            <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
                <p className="text-red-200 text-sm">{errorMsg}</p>
                {appState === AppState.ERROR && (
                    <button 
                        onClick={handleReset}
                        className="mt-3 text-xs font-medium text-red-400 hover:text-red-300 underline underline-offset-2"
                    >
                        Intentar de nuevo
                    </button>
                )}
            </div>
            {appState !== AppState.ERROR && (
                 <button 
                 onClick={() => setErrorMsg(null)}
                 className="text-zinc-500 hover:text-zinc-300"
                 >
                 ×
                 </button>
            )}
          </div>
        )}

        {/* IDLE State */}
        {appState === AppState.IDLE && (
          <div className="flex flex-col items-center text-center max-w-3xl animate-fade-in">
             <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight mb-6 bg-clip-text text-transparent bg-gradient-to-b from-white to-zinc-400">
                Convierte tu Voz en <br className="hidden md:block" />
                <span className="text-blue-500">Contenido Viral</span>
             </h1>
             <p className="text-lg text-zinc-400 mb-10 max-w-2xl leading-relaxed">
                Sube un audio largo (podcast, entrevista, nota de voz). Nuestra IA extraerá los 30 segundos dorados, generará subtítulos y creará un fondo de video cinematográfico con Veo.
             </p>
             
             <div className="w-full">
               <FileUpload onFileSelected={handleFileProcess} disabled={false} />
             </div>
          </div>
        )}

        {/* Processing States */}
        {(appState === AppState.ANALYZING || appState === AppState.GENERATING_VIDEO) && (
          <div className="flex flex-col items-center justify-center animate-fade-in">
            <div className="relative">
                <div className="w-20 h-20 rounded-full border-4 border-zinc-800 border-t-blue-500 animate-spin" />
                <div className="absolute inset-0 flex items-center justify-center">
                    {appState === AppState.ANALYZING ? (
                        <VideoIcon className="w-8 h-8 text-blue-500" />
                    ) : (
                        <Sparkles className="w-8 h-8 text-purple-500" />
                    )}
                </div>
            </div>
            <h2 className="mt-8 text-2xl font-semibold text-white">{loadingMsg}</h2>
            <p className="mt-2 text-zinc-400 text-sm max-w-md text-center">
                {appState === AppState.GENERATING_VIDEO 
                    ? "La generación de video con Veo puede tardar unos minutos. Estamos creando pixel a pixel tu visión." 
                    : "Estamos procesando el audio para encontrar las mejores partes."}
            </p>
          </div>
        )}

        {/* Ready State */}
        {appState === AppState.READY && assets && (
            <ReelPlayer 
                audioUrl={assets.audioUrl}
                videoUrl={assets.videoUrl}
                analysis={assets.analysis}
                onReset={handleReset}
            />
        )}

      </main>

      <footer className="relative z-10 py-6 text-center text-zinc-600 text-sm">
        <p>Desarrollado con Google Gemini 2.5 Flash y Veo</p>
      </footer>
    </div>
  );
};

export default App;
