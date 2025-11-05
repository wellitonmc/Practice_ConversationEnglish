
import React, { useState, useRef, useCallback, useEffect } from 'react';
import { GoogleGenAI, LiveSession, LiveServerMessage, Modality, Blob } from '@google/genai';
import { SessionStatus, TranscriptionMessage, Scenario } from './types';
import { decode, encode, decodeAudioData } from './utils/audioUtils';
import { ScenarioSelector } from './components/ScenarioSelector';
import { ConversationView } from './components/ConversationView';
import { StatusIndicator } from './components/StatusIndicator';
import { MicIcon, StopIcon } from './components/Icons';
import { SCENARIOS } from './constants';

const INPUT_SAMPLE_RATE = 16000;
const OUTPUT_SAMPLE_RATE = 24000;

const App: React.FC = () => {
  const [sessionStatus, setSessionStatus] = useState<SessionStatus>(SessionStatus.DISCONNECTED);
  const [transcriptionHistory, setTranscriptionHistory] = useState<TranscriptionMessage[]>([]);
  const [selectedScenario, setSelectedScenario] = useState<Scenario>(SCENARIOS[0]);
  const [error, setError] = useState<string | null>(null);

  const sessionPromiseRef = useRef<Promise<LiveSession> | null>(null);
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const microphoneStreamRef = useRef<MediaStream | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  
  const sources = useRef(new Set<AudioBufferSourceNode>()).current;
  const nextStartTime = useRef(0);

  const currentInputTranscriptionRef = useRef('');
  const currentOutputTranscriptionRef = useRef('');

  const stopSession = useCallback(async () => {
    setSessionStatus(SessionStatus.DISCONNECTED);
    if (sessionPromiseRef.current) {
        try {
            const session = await sessionPromiseRef.current;
            session.close();
        } catch (e) {
            console.error("Error closing session:", e);
        }
        sessionPromiseRef.current = null;
    }
    
    if (microphoneStreamRef.current) {
        microphoneStreamRef.current.getTracks().forEach(track => track.stop());
        microphoneStreamRef.current = null;
    }

    if (scriptProcessorRef.current) {
        scriptProcessorRef.current.disconnect();
        scriptProcessorRef.current = null;
    }

    if (inputAudioContextRef.current && inputAudioContextRef.current.state !== 'closed') {
        inputAudioContextRef.current.close();
    }
    if (outputAudioContextRef.current && outputAudioContextRef.current.state !== 'closed') {
        outputAudioContextRef.current.close();
    }
    sources.forEach(source => source.stop());
    sources.clear();
    nextStartTime.current = 0;
  }, [sources]);
  
  const handleTurnComplete = useCallback(() => {
      if (currentInputTranscriptionRef.current || currentOutputTranscriptionRef.current) {
        setTranscriptionHistory(prev => {
          const newHistory: TranscriptionMessage[] = [];
          if(currentInputTranscriptionRef.current) {
            newHistory.push({ speaker: 'user', text: currentInputTranscriptionRef.current, isFinal: true });
          }
          if(currentOutputTranscriptionRef.current) {
            newHistory.push({ speaker: 'ai', text: currentOutputTranscriptionRef.current, isFinal: true });
          }
          currentInputTranscriptionRef.current = '';
          currentOutputTranscriptionRef.current = '';
          return [...prev.filter(m => !m.isFinal), ...newHistory];
        });
      }
  }, []);

  const startSession = useCallback(async () => {
    setError(null);
    setTranscriptionHistory([]);
    setSessionStatus(SessionStatus.CONNECTING);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      microphoneStreamRef.current = stream;

      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
      
      // Fix for TypeScript error about webkitAudioContext
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      inputAudioContextRef.current = new AudioContext({ sampleRate: INPUT_SAMPLE_RATE });
      outputAudioContextRef.current = new AudioContext({ sampleRate: OUTPUT_SAMPLE_RATE });
      
      const systemInstruction = `You are a friendly and patient native English-speaking tutor. Your student is a basic to intermediate level speaker from Brazil whose native language is Portuguese. Your goal is to help them practice natural, everyday English conversation.
      1. Speak clearly and at a slightly slower pace.
      2. Use common, everyday vocabulary.
      3. If the student makes a mistake, gently correct them after they finish their thought. Provide a brief, simple explanation. For example: 'That was close! We usually say "I am interested *in* learning," not "interested *on*." The preposition "in" is used with "interested."'
      4. Keep the conversation flowing naturally. Ask follow-up questions.
      5. The conversation topic is: ${selectedScenario.title}. ${selectedScenario.prompt}
      6. Be encouraging and positive.`;

      sessionPromiseRef.current = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } } },
          systemInstruction: systemInstruction,
          inputAudioTranscription: {},
          outputAudioTranscription: {},
        },
        callbacks: {
          onopen: () => {
            setSessionStatus(SessionStatus.CONNECTED);
            const source = inputAudioContextRef.current!.createMediaStreamSource(stream);
            scriptProcessorRef.current = inputAudioContextRef.current!.createScriptProcessor(4096, 1, 1);
            
            scriptProcessorRef.current.onaudioprocess = (audioProcessingEvent) => {
              const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
              const pcmBlob: Blob = {
                data: encode(new Uint8Array(new Int16Array(inputData.map(x => x * 32768)).buffer)),
                mimeType: 'audio/pcm;rate=16000',
              };
              sessionPromiseRef.current?.then((session) => {
                session.sendRealtimeInput({ media: pcmBlob });
              });
            };
            source.connect(scriptProcessorRef.current);
            scriptProcessorRef.current.connect(inputAudioContextRef.current!.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
             // Handle transcriptions
            if (message.serverContent?.inputTranscription) {
              const text = message.serverContent.inputTranscription.text;
              currentInputTranscriptionRef.current += text;
              setTranscriptionHistory(prev => {
                const last = prev[prev.length -1];
                if(last?.speaker === 'user' && !last.isFinal) {
                  const updated = {...last, text: currentInputTranscriptionRef.current};
                  return [...prev.slice(0, -1), updated];
                }
                return [...prev, {speaker: 'user', text: currentInputTranscriptionRef.current, isFinal: false}];
              });
            }

            if (message.serverContent?.outputTranscription) {
              const text = message.serverContent.outputTranscription.text;
              currentOutputTranscriptionRef.current += text;
               setTranscriptionHistory(prev => {
                const last = prev[prev.length -1];
                if(last?.speaker === 'ai' && !last.isFinal) {
                  const updated = {...last, text: currentOutputTranscriptionRef.current};
                  return [...prev.slice(0, -1), updated];
                }
                return [...prev, {speaker: 'ai', text: currentOutputTranscriptionRef.current, isFinal: false}];
              });
            }

            if(message.serverContent?.turnComplete) {
              handleTurnComplete();
            }

            // Handle audio
            const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (base64Audio) {
              nextStartTime.current = Math.max(nextStartTime.current, outputAudioContextRef.current!.currentTime);
              const audioBuffer = await decodeAudioData(decode(base64Audio), outputAudioContextRef.current!, OUTPUT_SAMPLE_RATE, 1);
              const source = outputAudioContextRef.current!.createBufferSource();
              source.buffer = audioBuffer;
              source.connect(outputAudioContextRef.current!.destination);
              source.addEventListener('ended', () => sources.delete(source));
              source.start(nextStartTime.current);
              nextStartTime.current += audioBuffer.duration;
              sources.add(source);
            }
             const interrupted = message.serverContent?.interrupted;
              if (interrupted) {
                for (const source of sources.values()) {
                  source.stop();
                  sources.delete(source);
                }
                nextStartTime.current = 0;
              }
          },
          onerror: (e: ErrorEvent) => {
            console.error('Session error:', e);
            setError(`An error occurred: ${e.message}. Please try again.`);
            setSessionStatus(SessionStatus.ERROR);
            stopSession();
          },
          onclose: () => {
             stopSession();
          },
        },
      });
    } catch (err) {
      console.error('Failed to start session:', err);
      setError('Could not access microphone. Please grant permission and try again.');
      setSessionStatus(SessionStatus.ERROR);
    }
  }, [selectedScenario, stopSession, handleTurnComplete, sources]);
  
  // Cleanup on unmount
  useEffect(() => {
      return () => {
          stopSession();
      };
  }, [stopSession]);
  
  const isSessionActive = sessionStatus === SessionStatus.CONNECTING || sessionStatus === SessionStatus.CONNECTED;

  return (
    <div className="bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 min-h-screen flex flex-col antialiased">
      <header className="p-4 border-b border-gray-200 dark:border-gray-800 shadow-sm">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <h1 className="text-xl font-bold tracking-tight text-blue-600 dark:text-blue-400">Fluentify AI</h1>
          <a href="https://ai.google.dev/gemini-api/docs/models/gemini" target="_blank" rel="noopener noreferrer" 
             className="text-sm font-medium text-gray-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
            Powered by Gemini
          </a>
        </div>
      </header>

      <main className="flex-grow flex flex-col items-center w-full p-4">
        {!isSessionActive ? (
          <ScenarioSelector onSelectScenario={setSelectedScenario} disabled={isSessionActive} />
        ) : (
          <div className="w-full max-w-3xl flex-grow flex flex-col bg-white dark:bg-gray-900 rounded-lg shadow-lg border border-gray-200 dark:border-gray-800 overflow-hidden">
            <div className="p-4 border-b border-gray-200 dark:border-gray-800">
                <h2 className="text-lg font-semibold text-center">{selectedScenario.title}</h2>
            </div>
            <ConversationView messages={transcriptionHistory} />
          </div>
        )}
      </main>

      <footer className="sticky bottom-0 left-0 right-0 bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm border-t border-gray-200 dark:border-gray-800 p-4">
        <div className="max-w-3xl mx-auto flex flex-col items-center gap-4">
          <StatusIndicator status={sessionStatus} />
          {error && <p className="text-red-500 text-sm text-center">{error}</p>}
          <button
            onClick={isSessionActive ? stopSession : startSession}
            className={`
              w-16 h-16 rounded-full flex items-center justify-center text-white
              transition-all duration-200 ease-in-out shadow-lg
              hover:scale-105 focus:outline-none focus:ring-4
              ${isSessionActive 
                ? 'bg-red-500 hover:bg-red-600 focus:ring-red-300 dark:focus:ring-red-800' 
                : 'bg-blue-500 hover:bg-blue-600 focus:ring-blue-300 dark:focus:ring-blue-800'
              }
            `}
            aria-label={isSessionActive ? "Stop session" : "Start session"}
          >
            {isSessionActive ? <StopIcon className="w-8 h-8"/> : <MicIcon className="w-8 h-8"/>}
          </button>
        </div>
      </footer>
    </div>
  );
};

export default App;
