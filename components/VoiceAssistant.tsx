import React, { useState, useEffect, useRef } from 'react';
import { User, SupportedLanguage, AppView } from '../types';
import { apiService } from '../services/apiService';
import { voiceAssistantService } from '../services/voiceAssistantService';
import { motion } from 'framer-motion';

interface VoiceAssistantProps {
  user: User;
  onUpdateUser: (u: User) => void;
  onNavigate: (view: AppView) => void;
}

const LANGUAGES: { code: SupportedLanguage; label: string; flag: string }[] = [
  { code: 'en-US', label: 'English', flag: '🇺🇸' },
  { code: 'zh-CN', label: '中文', flag: '🇨🇳' },
  { code: 'ru-RU', label: 'Русский', flag: '🇷🇺' },
];

const VoiceAssistant: React.FC<VoiceAssistantProps> = ({ user, onUpdateUser, onNavigate }) => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [aiResponse, setAiResponse] = useState('');
  const [status, setStatus] = useState<'idle' | 'listening' | 'thinking' | 'speaking'>('idle');
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant'; text: string }[]>([]);
  const [selectedLang, setSelectedLang] = useState<SupportedLanguage>(user.preferredLanguage || 'en-US');
  const recognitionRef = useRef<any>(null);
  const isListeningRef = useRef<boolean>(false);
  const autoResumeRef = useRef<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const hasAccess = user.subscriptionPlan === 'Premium';

  // UTILITY: Speech Synthesis handled locally
  const speakLocally = (text: string, lang: string = 'en-US') => {
    const synth = window.speechSynthesis;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    synth.speak(utterance);
  };

  const speakResponse = (response: string, lang: string = 'en-US') => {
    try {
      const synth = window.speechSynthesis;
      if (!synth) {
        setStatus('idle');
        setErrorMsg('Speech synthesis not supported in this browser.');
        return;
      }
      synth.cancel();
      const utterance = new SpeechSynthesisUtterance(response);
      utterance.lang = lang;
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      utterance.onend = () => {
        setStatus('idle');
        if (autoResumeRef.current) startListening();
      };
      synth.speak(utterance);
    } catch (e) {
      console.warn('speakResponse error', e);
      setStatus('idle');
    }
  };

  useEffect(() => {
    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      console.error('Speech Recognition API not supported in this browser.');
      return;
    }

    const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = selectedLang || 'en-US';

    let silenceTimeout: ReturnType<typeof setTimeout> | null = null;
    let finalTranscript = '';

    recognition.onstart = () => {
      setStatus('listening');
    };

    recognition.onresult = (event: any) => {
      let interimTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const t = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += t + ' ';
        } else {
          interimTranscript += t;
        }
      }
      setTranscript((finalTranscript + interimTranscript).trim());

      if (silenceTimeout) clearTimeout(silenceTimeout);
      silenceTimeout = setTimeout(() => {
        try { recognition.stop(); } catch (e) {}
        const textToSend = (finalTranscript || interimTranscript).trim();
        finalTranscript = '';
        setTranscript(textToSend);
        setIsListening(false);
        isListeningRef.current = false;
        autoResumeRef.current = true;
        if (textToSend) handleAIResponse(textToSend);
      }, 1200);
    };

    recognition.onerror = (event: any) => {
      console.error('Speech recognition error:', event);
      setStatus('idle');
      if (autoResumeRef.current) startListening();
    };

    recognition.onend = () => {
      if (isListeningRef.current) {
        try { recognition.start(); } catch (e) {}
      }
    };

    recognitionRef.current = recognition;

    return () => {
      if (silenceTimeout) clearTimeout(silenceTimeout);
      try {
        recognition.stop();
      } catch (e) {}
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedLang]);

  useEffect(() => {
    if (status === 'listening') {
      isListeningRef.current = true;
    } else {
      isListeningRef.current = false;
    }
  }, [status]);

  const startListening = () => {
    setErrorMsg(null);
    if (recognitionRef.current) {
      try {
        recognitionRef.current.lang = selectedLang || 'en-US';
        recognitionRef.current.start();
        setIsListening(true);
        isListeningRef.current = true;
        setStatus('listening');
        setTranscript('');
        setAiResponse('');
      } catch (e) {
        console.warn('startListening failed', e);
        setErrorMsg('Unable to start microphone. Check permissions and try again.');
      }
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
      setIsListening(false);
      isListeningRef.current = false;
      autoResumeRef.current = false;
      setStatus('idle');
    }
  };

  // Persist preferred voice language whenever user changes it
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const updated = await apiService.updateProfile(user.id, { preferredLanguage: selectedLang });
        if (mounted && updated) onUpdateUser(updated);
      } catch {}
    })();
    return () => { mounted = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedLang]);

  const resetConversation = () => {
    stopListening();
    setTranscript('');
    setAiResponse('');
    setMessages([]);
    setErrorMsg(null);
  };

  const handleAIResponse = async (text: string) => {
    setStatus('thinking');
    setAiResponse('');
    setMessages(prev => [...prev, { role: 'user', text }]);
    try {
      const resp = await apiService.aiInterpretVoice(text, user, selectedLang || 'en-US', messages);
      const reply = (resp && (resp.message || resp.text || resp)) || 'Sorry, I could not understand that.';
      setAiResponse(reply);
      setMessages(prev => [...prev, { role: 'assistant', text: reply }]);
      setStatus('speaking');
      speakResponse(reply, selectedLang as string);

      // Support action dispatch (habits, community, hydration)
      if (resp && resp.action) {
        try {
          await voiceAssistantService.dispatchAction(resp, user, onUpdateUser, onNavigate);
        } catch (e) {
          console.warn('action dispatch failed', e);
        }
      }
    } catch (error) {
      console.error('AI interpret error:', error);
      setErrorMsg('Voice AI is unavailable right now. Please try again.');
      setStatus('idle');
    }
  };

  return (
    <div className="max-w-4xl mx-auto flex flex-col items-center justify-center min-h-[60vh] space-y-16 page-transition">
      <div className="text-center space-y-8">
        <h2 className="text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight">Voice Link Pro</h2>
        <div className="flex bg-white/60 dark:bg-slate-800/60 p-1.5 rounded-full border border-slate-200 dark:border-slate-700 shadow-sm backdrop-blur-md mx-auto w-fit">
          {LANGUAGES.map((l) => (
            <button
              key={l.code}
              onClick={() => setSelectedLang(l.code)}
              className={`px-8 py-2.5 rounded-full text-[11px] font-extrabold uppercase tracking-widest transition-all ${
                selectedLang === l.code ? 'bg-indigo-600 text-white shadow-xl' : 'text-slate-400 hover:text-slate-600 dark:text-slate-500'
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>

      {!hasAccess ? (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel p-16 rounded-[60px] border border-slate-100 dark:border-slate-800 text-center max-w-lg relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-40 h-40 bg-indigo-500/5 rounded-full -mr-20 -mt-20 blur-3xl"></div>
          <div className="w-24 h-24 bg-amber-100 dark:bg-amber-900/30 text-amber-600 rounded-[32px] flex items-center justify-center text-4xl mb-8 mx-auto">
            <i className="fas fa-crown"></i>
          </div>
          <h3 className="text-3xl font-black text-slate-900 dark:text-white tracking-tighter mb-4 uppercase">Premium Access Required</h3>
          <p className="text-slate-500 dark:text-slate-400 font-medium mb-10 leading-relaxed">Advanced natural language processing and voice interaction are exclusive to our Premium performance tier.</p>
          <button 
            onClick={() => onNavigate(AppView.SUBSCRIBE)}
            className="px-12 py-5 bg-indigo-600 text-white rounded-[28px] font-black uppercase tracking-widest text-xs shadow-2xl shadow-indigo-500/20 hover:bg-indigo-700 transition-all"
          >
            Unlock Premium Link
          </button>
        </motion.div>
      ) : (
        <div className="relative flex flex-col items-center">
          <div className={`relative w-80 h-80 rounded-full flex items-center justify-center transition-all duration-1000`}>
            <div className={`absolute inset-0 rounded-full bg-indigo-500/5 blur-[80px] transition-opacity duration-1000 ${isListening || status === 'thinking' ? 'opacity-100' : 'opacity-0'}`}></div>
            
            <button 
              onClick={startListening}
              disabled={status === 'thinking'}
              className={`relative z-10 w-56 h-56 rounded-full flex flex-col items-center justify-center transition-all duration-700 shadow-2xl ${
                isListening ? 'bg-indigo-600 text-white scale-95' : 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 hover:scale-105'
              }`}
            >
              <div className="text-4xl mb-4">
                {status === 'thinking' ? <i className="fas fa-atom fa-spin"></i> : <i className="fas fa-waveform-lines"></i>}
              </div>
              <span className="text-[10px] font-extrabold uppercase tracking-[0.3em]">
                {status === 'thinking' ? 'Thinking' : isListening ? 'Syncing' : 'Command'}
              </span>
            </button>
          </div>

          <div className="mt-16 w-full max-w-xl text-center space-y-8">
            <div className="flex justify-center gap-3">
              <button
                onClick={stopListening}
                className="px-4 py-2 rounded-full border border-slate-300 dark:border-slate-700 text-xs font-bold uppercase tracking-widest text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                Stop
              </button>
              <button
                onClick={startListening}
                className="px-4 py-2 rounded-full border border-indigo-500 text-indigo-600 dark:text-indigo-300 text-xs font-bold uppercase tracking-widest hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition"
              >
                Resume
              </button>
              <button
                onClick={resetConversation}
                className="px-4 py-2 rounded-full border border-rose-400 text-rose-500 dark:text-rose-300 text-xs font-bold uppercase tracking-widest hover:bg-rose-50 dark:hover:bg-rose-900/30 transition"
              >
                Reset
              </button>
            </div>

            <div className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 dark:text-slate-600">
              {status === 'listening' && 'Listening...'}
              {status === 'thinking' && 'Thinking...'}
              {status === 'speaking' && 'Speaking...'}
              {status === 'idle' && 'Idle'}
            </div>

            <div className="min-h-[100px] flex flex-col justify-center">
              {transcript && (
                <p className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight animate-in fade-in slide-in-from-bottom-4">"{transcript}"</p>
              )}
              {aiResponse && !isListening && (
                <p className="text-xl font-semibold text-slate-500 dark:text-slate-400 italic animate-in fade-in slide-in-from-top-4">{aiResponse}</p>
              )}
              {!transcript && !aiResponse && !isListening && (
                <div className="space-y-4 opacity-40">
                  <p className="text-slate-500 dark:text-slate-600 font-semibold uppercase text-[10px] tracking-widest">Awaiting Bio-Commands</p>
                  <div className="flex gap-4 justify-center">
                    <span className="px-3 py-1 bg-slate-100 dark:bg-slate-800 rounded-lg text-[9px] font-black italic text-slate-600 dark:text-slate-400">"Share my daily win"</span>
                    <span className="px-3 py-1 bg-slate-100 dark:bg-slate-800 rounded-lg text-[9px] font-black italic text-slate-600 dark:text-slate-400">"Read today's motivation"</span>
                  </div>
                </div>
              )}
              {errorMsg && (
                <p className="text-rose-500 text-sm font-semibold mt-4">{errorMsg}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VoiceAssistant;

interface Window {
  webkitSpeechRecognition: any;
  SpeechRecognition: any;
}