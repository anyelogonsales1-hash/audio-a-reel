import React, { useEffect, useRef, useState } from 'react';
import { AnalysisResult } from '../types';
import { Play, Pause, Volume2, VolumeX, Download, RefreshCw } from 'lucide-react';

interface ReelPlayerProps {
  audioUrl: string; // Blob URL of original audio
  videoUrl: string | null; // Veo URL
  analysis: AnalysisResult;
  onReset: () => void;
}

const ReelPlayer: React.FC<ReelPlayerProps> = ({ audioUrl, videoUrl, analysis, onReset }) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0); // Relative to clip start
  const [currentSubtitle, setCurrentSubtitle] = useState<string>("");
  const [isMuted, setIsMuted] = useState(false);
  
  const CLIP_DURATION = analysis.endTime - analysis.startTime;

  // Sync loop
  useEffect(() => {
    let animationFrameId: number;

    const updateLoop = () => {
      if (audioRef.current) {
        const rawTime = audioRef.current.currentTime;
        // Calculate time relative to the start of the clip
        const relativeTime = rawTime - analysis.startTime;
        setCurrentTime(relativeTime);

        // Check if we passed the clip end
        if (rawTime >= analysis.endTime) {
          audioRef.current.currentTime = analysis.startTime;
          if (videoRef.current) videoRef.current.currentTime = 0;
        }

        // Find active subtitle
        // Subtitles are in absolute time
        const activeSub = analysis.subtitles.find(
          sub => rawTime >= sub.start && rawTime <= sub.end
        );
        setCurrentSubtitle(activeSub ? activeSub.text : "");
      }
      animationFrameId = requestAnimationFrame(updateLoop);
    };

    if (isPlaying) {
      updateLoop();
    } else {
        // Reset or pause state logic if needed
    }

    return () => cancelAnimationFrame(animationFrameId);
  }, [isPlaying, analysis.startTime, analysis.endTime, analysis.subtitles]);

  // Initial setup
  useEffect(() => {
    if (audioRef.current) {
        audioRef.current.currentTime = analysis.startTime;
    }
  }, [analysis.startTime]);

  const togglePlay = () => {
    if (!audioRef.current || !videoRef.current) return;

    if (isPlaying) {
      audioRef.current.pause();
      videoRef.current.pause();
    } else {
      // Ensure we are within bounds
      if (audioRef.current.currentTime < analysis.startTime || audioRef.current.currentTime >= analysis.endTime) {
          audioRef.current.currentTime = analysis.startTime;
          videoRef.current.currentTime = 0;
      }
      audioRef.current.play();
      videoRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const toggleMute = () => {
      // We only mute audio, video is already background without sound usually (or Veo generates soundless often)
      // But Veo creates MP4, so we mute the video element to rely on our audio file
      if (audioRef.current) {
          audioRef.current.muted = !isMuted;
          setIsMuted(!isMuted);
      }
  };

  return (
    <div className="flex flex-col items-center w-full animate-fade-in">
      {/* Phone Container */}
      <div className="relative w-[320px] h-[568px] md:w-[360px] md:h-[640px] bg-black rounded-[3rem] border-8 border-zinc-800 overflow-hidden shadow-2xl">
        
        {/* Background Video */}
        {videoUrl ? (
            <video
            ref={videoRef}
            src={videoUrl}
            className="absolute inset-0 w-full h-full object-cover"
            loop
            muted // Always mute background video to use our specific audio segment
            playsInline
            />
        ) : (
            <div className="absolute inset-0 w-full h-full bg-gradient-to-br from-indigo-900 to-purple-900 flex items-center justify-center">
                <p className="text-white/50">Video no disponible</p>
            </div>
        )}

        {/* Overlay Gradient for readability */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/60 pointer-events-none" />

        {/* Audio Element (Hidden) */}
        <audio ref={audioRef} src={audioUrl} preload="auto" />

        {/* Subtitles Layer */}
        <div className="absolute inset-0 flex flex-col items-center justify-center px-6 pointer-events-none">
            <div className="text-center transform transition-all duration-200">
                <span 
                    className="inline-block px-3 py-1 bg-black/40 backdrop-blur-sm rounded-lg text-white font-bold text-2xl md:text-3xl shadow-lg leading-tight tracking-wide"
                    style={{ textShadow: '0 2px 4px rgba(0,0,0,0.5)' }}
                >
                    {currentSubtitle}
                </span>
            </div>
        </div>

        {/* UI Controls (Overlay) */}
        <div className="absolute bottom-0 left-0 right-0 p-6 flex flex-col gap-4 bg-gradient-to-t from-black/90 to-transparent">
            
            {/* Progress Bar */}
            <div className="w-full h-1 bg-white/20 rounded-full overflow-hidden">
                <div 
                    className="h-full bg-blue-500 transition-all duration-100 ease-linear"
                    style={{ width: `${(currentTime / CLIP_DURATION) * 100}%` }}
                />
            </div>

            <div className="flex items-center justify-between text-white">
                <button onClick={togglePlay} className="p-3 hover:bg-white/20 rounded-full transition-colors backdrop-blur-sm">
                    {isPlaying ? <Pause className="w-6 h-6 fill-white" /> : <Play className="w-6 h-6 fill-white" />}
                </button>

                <button onClick={toggleMute} className="p-3 hover:bg-white/20 rounded-full transition-colors backdrop-blur-sm">
                    {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                </button>
            </div>
        </div>

        {/* Explanation Tag */}
        <div className="absolute top-6 left-4 right-4">
            <div className="bg-black/30 backdrop-blur-md border border-white/10 p-3 rounded-xl">
                <p className="text-[10px] text-white/80 uppercase tracking-widest font-bold mb-1">
                    Viral Insight
                </p>
                <p className="text-xs text-white leading-snug line-clamp-2">
                    {analysis.explanation}
                </p>
            </div>
        </div>

      </div>

      {/* External Controls */}
      <div className="mt-8 flex gap-4">
          <button 
            onClick={onReset}
            className="flex items-center gap-2 px-6 py-3 bg-zinc-800 hover:bg-zinc-700 text-white rounded-full transition-all font-medium"
          >
            <RefreshCw className="w-4 h-4" />
            Crear otro
          </button>
          
          <button 
            className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-full shadow-lg shadow-blue-600/20 transition-all font-medium"
            onClick={() => alert("En una app real, esto descargaría el video compuesto usando FFMPEG en el servidor o cliente. Aquí solo previsualizamos.")}
          >
            <Download className="w-4 h-4" />
            Descargar Reel
          </button>
      </div>
    </div>
  );
};

export default ReelPlayer;