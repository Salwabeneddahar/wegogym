// visionEngineService: browser-only helper to stream frames/audio with Gemini live API.
// startSession connects to Google GenAI live audio preview model, converts feedback to text/audio.
// sendFrame pushes JPEG frames; stopSession cleans audio sources and connection state.
import { VisionFeedback, ExerciseDefinition, CoachingLevel } from '../types';

let nextStartTime = 0;
const sources = new Set<AudioBufferSourceNode>();

// Defer creation of AudioContext until startSession so we don't call browser APIs at module load
let outputAudioContext: AudioContext | null = null;

function decode(base64: string) {
  const binaryString = typeof atob === 'function' ? atob(base64) : Buffer.from(base64, 'base64').toString('binary');
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);
  return bytes;
}

// Convert int16 PCM array into WebAudio buffer with provided sample rate/channels.
async function decodeAudioData(data: Uint8Array, ctx: AudioContext, sampleRate: number, numChannels: number): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
  }
  return buffer;
}

export const visionEngineService = {
  sessionPromise: null as Promise<any> | null,

  // Start live coaching session: connects to Gemini, sets up audio playback, and routes model text to VisionFeedback.
  startSession: async (exercise: ExerciseDefinition, level: CoachingLevel, onFeedback: (f: VisionFeedback) => void) => {
    let ai: any;
    let ModalityImport: any = null;
    try {
      const mod = await import('@google/genai');
      const GoogleGenAI = mod.GoogleGenAI || mod.default?.GoogleGenAI;
      ModalityImport = mod.Modality || mod.default?.Modality;
      const apiKey = (typeof process !== 'undefined' && process.env && process.env.API_KEY) || (typeof window !== 'undefined' && (window as any).GENAI_API_KEY) || '';
      ai = new GoogleGenAI({ apiKey });
    } catch (err) {
      console.warn('visionEngineService: @google/genai not available, running in fallback mode', err);
      visionEngineService.sessionPromise = Promise.resolve({ sendRealtimeInput: () => {}, close: () => {} });
      onFeedback({ type: 'good', message: 'Coach unavailable — offline mode.' });
      return visionEngineService.sessionPromise;
    }
    
    if (!outputAudioContext && typeof window !== 'undefined') {
      outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    }

    visionEngineService.sessionPromise = ai.live.connect({
      model: 'gemini-2.5-flash-native-audio-preview-12-2025',
      config: {
        responseModalities: [ModalityImport?.AUDIO || 'audio'],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } } },
        systemInstruction: `You are WegoGym AI Coach. User is performing ${exercise.id.replace(/_/g, ' ')} at ${level} level. 
        Focus ONLY on: ${exercise.targetMuscles.join(', ')}. 
        Common mistakes: ${exercise.commonMistakes.join(', ')}.
        Output SHORT feedback. If form is perfect, say "Excellent". 
        If small adjustment needed, say "Lower slightly". If dangerous, say "Stop".`
      },
      callbacks: {
        onopen: () => console.log("Vision Engine Connected"),
        onmessage: async (message) => {
          const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
          if (base64Audio) {
            nextStartTime = Math.max(nextStartTime, outputAudioContext.currentTime);
            const audioBuffer = await decodeAudioData(decode(base64Audio), outputAudioContext, 24000, 1);
            const source = outputAudioContext.createBufferSource();
            source.buffer = audioBuffer;
            source.connect(outputAudioContext.destination);
            source.start(nextStartTime);
            nextStartTime += audioBuffer.duration;
            sources.add(source);
            source.onended = () => sources.delete(source);
          }

          const text = message.serverContent?.modelTurn?.parts.find(p => p.text)?.text || "";
          if (text.toLowerCase().includes("stop") || text.toLowerCase().includes("dangerous")) {
            onFeedback({ type: 'stop', message: text || "Stop and check position." });
          } else if (text.toLowerCase().includes("adjust") || text.toLowerCase().includes("lower") || text.toLowerCase().includes("straight")) {
            onFeedback({ type: 'adjust', message: text || "Minor adjustment needed." });
          } else if (text) {
            onFeedback({ type: 'good', message: text || "Form looks perfect!" });
          }
        },
        onerror: (e) => console.error("Session Error", e),
        onclose: () => console.log("Session Closed")
      }
    });

    return await visionEngineService.sessionPromise;
  },

  sendFrame: (base64Data: string) => {
    // Push a JPEG frame (base64) to the live session; no-op if session not ready.
    if (visionEngineService.sessionPromise) {
      visionEngineService.sessionPromise.then(session => {
        session.sendRealtimeInput({ media: { data: base64Data, mimeType: 'image/jpeg' } });
      });
    }
  },

  stopSession: () => {
    // Close the live session and stop any queued audio sources.
    if (visionEngineService.sessionPromise) {
      visionEngineService.sessionPromise.then(session => session.close());
      visionEngineService.sessionPromise = null;
    }
    sources.forEach(s => s.stop());
    sources.clear();
    nextStartTime = 0;
  }
};