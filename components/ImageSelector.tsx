import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from '../App';

interface ImageSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  onImageCaptured: (base64: string) => void;
  title?: string;
  defaultFacingMode?: 'user' | 'environment';
}

type Step = 'CHOOSING' | 'CAMERA' | 'PREVIEW';

const ImageSelector: React.FC<ImageSelectorProps> = ({ 
  isOpen, 
  onClose, 
  onImageCaptured, 
  title, 
  defaultFacingMode = 'user' 
}) => {
  const { t } = useTranslation();
  const [step, setStep] = useState<Step>('CHOOSING');
  const [isCameraLoading, setIsCameraLoading] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>(defaultFacingMode);
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const checkCameraCapabilities = useCallback(async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = devices.filter(device => device.kind === 'videoinput');
      setHasMultipleCameras(videoDevices.length > 1);
    } catch (err) {
      console.warn("[Camera] Capability check failed:", err);
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, [stream]);

  useEffect(() => {
    if (step === 'CAMERA' && stream && videoRef.current) {
      const video = videoRef.current;
      video.srcObject = stream;
      
      const playVideo = async () => {
        try {
          await video.play();
          setIsCameraLoading(false);
        } catch (err) {
          console.error("[Camera] Play failed:", err);
          setError(t('common.cameraError'));
          setIsCameraLoading(false);
        }
      };

      video.onloadedmetadata = playVideo;
    }
  }, [step, stream, t]);

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      setStep('CHOOSING');
      setCapturedImage(null);
      setError(null);
      setIsCameraLoading(false);
    } else {
      checkCameraCapabilities();
    }
  }, [isOpen, stopCamera, checkCameraCapabilities]);

  const startCamera = async (mode: 'user' | 'environment' = facingMode) => {
    if (!window.isSecureContext) {
      setError(t('common.insecureContext'));
      return;
    }

    setError(null);
    setIsCameraLoading(true);
    stopCamera();

    try {
      const constraints: MediaStreamConstraints = {
        video: { 
          facingMode: mode,
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      };

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("MediaDevices API not available.");
      }

      const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
      setStream(mediaStream);
      setFacingMode(mode);
      setStep('CAMERA');
    } catch (err: any) {
      console.error("[Camera] Access error:", err);
      setIsCameraLoading(false);
      
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setError(t('common.permissionDenied') + " Please reset camera permissions in your browser settings.");
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setError(t('common.noCamera'));
      } else {
        setError(t('common.cameraError'));
      }
    }
  };

  const handleSwitchCamera = () => {
    const nextMode = facingMode === 'user' ? 'environment' : 'user';
    startCamera(nextMode);
  };

  const handleCapture = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      
      const width = video.videoWidth;
      const height = video.videoHeight;
      
      if (width === 0 || height === 0) {
        setError("Optical sync failed. Frame buffer empty.");
        return;
      }

      canvas.width = width;
      canvas.height = height;
      
      const ctx = canvas.getContext('2d');
      if (ctx) {
        if (facingMode === 'user') {
          ctx.translate(canvas.width, 0);
          ctx.scale(-1, 1);
        }
        ctx.drawImage(video, 0, 0, width, height);
        
        const base64 = canvas.toDataURL('image/jpeg', 0.85);
        setCapturedImage(base64);
        setStep('PREVIEW');
        stopCamera();
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        onImageCaptured(reader.result as string);
        onClose();
      };
      reader.readAsDataURL(file);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[500] flex items-end sm:items-center justify-center p-0 sm:p-6">
        <motion.div 
          initial={{ opacity: 0 }} 
          animate={{ opacity: 1 }} 
          exit={{ opacity: 0 }} 
          className="absolute inset-0 bg-slate-900/90 backdrop-blur-md" 
          onClick={onClose} 
        />
        
        <motion.div 
          initial={{ y: "100%" }} 
          animate={{ y: 0 }} 
          exit={{ y: "100%" }} 
          transition={{ type: "spring", damping: 30, stiffness: 300 }}
          className="bg-white dark:bg-slate-900 w-full max-w-xl rounded-t-[40px] sm:rounded-[48px] overflow-hidden shadow-2xl relative z-[510] border border-white/10"
        >
          <div className="p-6 md:p-8">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-black text-slate-900 dark:text-white tracking-tight uppercase">
                {title || t('common.selectSource')}
              </h3>
              <button onClick={onClose} className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 hover:text-indigo-600 transition-colors">
                <i className="fas fa-times"></i>
              </button>
            </div>

            {error && (
              <div className="mb-6 p-4 bg-rose-50 dark:bg-rose-950/30 border border-rose-100 dark:border-rose-900/30 text-rose-600 dark:text-rose-400 rounded-2xl text-xs font-bold flex items-center gap-3">
                <i className="fas fa-exclamation-triangle"></i>
                <div className="flex-1">{error}</div>
              </div>
            )}

            <div className="min-h-[300px] flex flex-col justify-center">
              {step === 'CHOOSING' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <button 
                    onClick={() => startCamera()}
                    className="flex flex-col items-center justify-center gap-4 p-10 bg-indigo-50 dark:bg-indigo-900/20 border-2 border-dashed border-indigo-200 dark:border-indigo-800 rounded-[40px] hover:bg-indigo-100 dark:hover:bg-indigo-900/30 transition-all group"
                  >
                    <div className="w-16 h-16 bg-indigo-600 text-white rounded-2xl flex items-center justify-center text-2xl shadow-lg group-hover:scale-110 transition-transform">
                      <i className="fas fa-camera"></i>
                    </div>
                    <span className="font-black text-indigo-600 dark:text-indigo-400 uppercase text-[10px] tracking-widest">{t('common.takePhoto')}</span>
                  </button>

                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="flex flex-col items-center justify-center gap-4 p-10 bg-slate-50 dark:bg-slate-800/50 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-[40px] hover:bg-slate-100 dark:hover:bg-slate-800 transition-all group"
                  >
                    <div className="w-16 h-16 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-2xl flex items-center justify-center text-2xl shadow-lg group-hover:scale-110 transition-transform">
                      <i className="fas fa-images"></i>
                    </div>
                    <span className="font-black text-slate-600 dark:text-slate-400 uppercase text-[10px] tracking-widest">{t('common.uploadImage')}</span>
                  </button>
                </div>
              )}

              {step === 'CAMERA' && (
                <div className="space-y-6">
                  <div className="aspect-video bg-black rounded-[32px] overflow-hidden relative shadow-inner border border-slate-200 dark:border-slate-800">
                    <video 
                      ref={videoRef} 
                      autoPlay 
                      playsInline 
                      muted 
                      className={`w-full h-full object-cover block relative z-[1] ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`} 
                    />
                    
                    {isCameraLoading && (
                      <div className="absolute inset-0 z-[2] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center">
                        <i className="fas fa-circle-notch fa-spin text-white text-4xl"></i>
                      </div>
                    )}

                    {hasMultipleCameras && (
                      <button 
                        onClick={handleSwitchCamera}
                        className="absolute bottom-4 right-4 z-[3] w-12 h-12 bg-black/40 backdrop-blur-md text-white rounded-2xl flex items-center justify-center hover:bg-black/60 transition-all"
                      >
                        <i className="fas fa-camera-rotate"></i>
                      </button>
                    )}
                  </div>
                  
                  <div className="flex justify-center gap-4">
                    <button onClick={() => { stopCamera(); setStep('CHOOSING'); }} className="px-8 py-4 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-2xl font-black text-[10px] uppercase tracking-widest">
                      {t('common.back')}
                    </button>
                    <button 
                      onClick={handleCapture} 
                      className="px-10 py-4 bg-indigo-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl flex items-center gap-3 active:scale-95 transition-all"
                    >
                      <i className="fas fa-shutter-button"></i>
                      {t('common.capture')}
                    </button>
                  </div>
                </div>
              )}

              {step === 'PREVIEW' && capturedImage && (
                <div className="space-y-6">
                  <div className="aspect-video bg-slate-100 dark:bg-slate-800 rounded-[32px] overflow-hidden border border-slate-200 dark:border-slate-700">
                    <img src={capturedImage} className="w-full h-full object-cover" alt="Preview" />
                  </div>
                  <div className="flex justify-center gap-4">
                    <button onClick={() => startCamera(facingMode)} className="px-8 py-4 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-2xl font-black text-[10px] uppercase tracking-widest">
                      {t('common.retake')}
                    </button>
                    <button onClick={() => { onImageCaptured(capturedImage); onClose(); }} className="px-10 py-4 bg-indigo-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl active:scale-95 transition-all">
                      {t('common.usePhoto')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
          <canvas ref={canvasRef} className="hidden" />
          <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default ImageSelector;