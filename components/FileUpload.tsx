import React, { useState } from 'react';
import { Upload, Music, AlertCircle } from 'lucide-react';

interface FileUploadProps {
  onFileSelected: (file: File) => void;
  disabled: boolean;
}

const FileUpload: React.FC<FileUploadProps> = ({ onFileSelected, disabled }) => {
  const [dragActive, setDragActive] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = (file: File) => {
    // Basic validation
    if (!file.type.startsWith('audio/')) {
      alert("Por favor sube un archivo de audio válido.");
      return;
    }
    setFileName(file.name);
    onFileSelected(file);
  };

  return (
    <div className="w-full max-w-xl mx-auto">
      <div
        className={`relative flex flex-col items-center justify-center w-full h-64 border-2 border-dashed rounded-2xl transition-all duration-300 ease-in-out ${
          dragActive
            ? "border-blue-500 bg-blue-500/10"
            : disabled
            ? "border-zinc-700 bg-zinc-900/50 cursor-not-allowed opacity-50"
            : "border-zinc-700 hover:border-zinc-500 bg-zinc-900/50 hover:bg-zinc-900"
        }`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <input
          type="file"
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
          onChange={handleChange}
          accept="audio/*"
          disabled={disabled}
        />

        <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center pointer-events-none">
          {fileName ? (
             <div className="flex flex-col items-center text-green-400 animate-fade-in">
                <Music className="w-12 h-12 mb-3" />
                <p className="text-lg font-medium text-zinc-200">{fileName}</p>
                <p className="text-sm text-zinc-400 mt-1">Listo para procesar</p>
             </div>
          ) : (
            <>
              <Upload className={`w-12 h-12 mb-3 ${dragActive ? 'text-blue-400' : 'text-zinc-500'}`} />
              <p className="mb-2 text-lg font-semibold text-zinc-300">
                <span className="font-bold text-blue-400">Clic para subir</span> o arrastra aquí
              </p>
              <p className="text-sm text-zinc-500">MP3, WAV, M4A (Max 20MB recomendado)</p>
            </>
          )}
        </div>
      </div>
      
      <div className="mt-4 p-4 bg-zinc-900/50 rounded-lg border border-zinc-800 flex items-start gap-3">
         <AlertCircle className="w-5 h-5 text-zinc-400 flex-shrink-0 mt-0.5" />
         <p className="text-xs text-zinc-400 leading-relaxed">
            <strong>Nota:</strong> El audio será analizado por Gemini 2.5 para encontrar el mejor momento. Luego, Veo generará un video de fondo único basado en el contenido. Este proceso puede tardar unos minutos.
         </p>
      </div>
    </div>
  );
};

export default FileUpload;