import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  AudioLines,
  Bot,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  RotateCcw,
  Send,
  Square,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { useGroups } from '../../context/GroupsContext';
import { assistantService } from '../../services/assistantService';
import { useVoiceEngine } from '../../hooks/useVoiceEngine';
import './VoiceAssistantWidget.css';

const VOICE_PREF_KEY = 'motafawweq_va_prefs_v1';

function loadPrefs() {
  try {
    const raw = localStorage.getItem(VOICE_PREF_KEY);
    if (!raw) return { autoSpeak: true, voiceGender: 'female' };
    const parsed = JSON.parse(raw);
    return {
      autoSpeak: parsed.autoSpeak !== false,
      voiceGender: parsed.voiceGender === 'male' ? 'male' : 'female',
    };
  } catch {
    return { autoSpeak: true, voiceGender: 'female' };
  }
}

function savePrefs(prefs) {
  try {
    localStorage.setItem(VOICE_PREF_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}

const BAR_WEIGHTS = [0.42, 0.72, 1, 0.85, 0.96, 0.68, 0.45];

export function VoiceAssistantWidget({ isExamFocusMode = false }) {
  const location = useLocation();
  const { isAuthenticated, currentRole } = useAuth();
  const isPortalRoute = /^\/(student|teacher|center|parent|admin)(\/|$)/.test(location.pathname);
  const shouldRender = isAuthenticated && isPortalRoute && !isExamFocusMode;

  if (!shouldRender) return null;
  return <VoiceAssistantInner key={currentRole || 'user'} />;
}

function VoiceAssistantInner() {
  const location = useLocation();
  const navigate = useNavigate();
  const { currentRole } = useAuth();
  const { lang, setLang } = useLanguage();
  const { setTheme, toggleTheme } = useTheme();
  const { refreshGroups } = useGroups();
  const isAr = lang !== 'en';

  const initialPrefs = useMemo(() => loadPrefs(), []);
  const [isOpen, setIsOpen] = useState(false);
  const [viewMode, setViewMode] = useState('chat'); // 'chat' | 'call'
  const [autoSpeak, setAutoSpeak] = useState(initialPrefs.autoSpeak);
  const [voiceGender, setVoiceGender] = useState(initialPrefs.voiceGender);

  const [capabilities, setCapabilities] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [pendingConfirmation, setPendingConfirmation] = useState(null);
  const [callActive, setCallActive] = useState(false);
  const [copiedCode, setCopiedCode] = useState('');

  const feedRef = useRef(null);
  const inputRef = useRef(null);
  const callActiveRef = useRef(false);
  const messagesRef = useRef([]);
  const pendingRef = useRef(null);

  const {
    isRecording,
    isSpeaking,
    audioLevel,
    micError,
    clearMicError,
    startRecording,
    stopRecording,
    playSpeech,
    stopSpeaking,
  } = useVoiceEngine();

  useEffect(() => {
    callActiveRef.current = callActive;
  }, [callActive]);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    pendingRef.current = pendingConfirmation;
  }, [pendingConfirmation]);

  useEffect(() => {
    savePrefs({ autoSpeak, voiceGender });
  }, [autoSpeak, voiceGender]);

  // Global keyboard shortcut: Alt+M toggles assistant; Escape closes it
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.altKey && (e.key === 'm' || e.key === 'M' || e.key === 'ة')) {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      } else if (e.key === 'Escape' && isOpen) {
        setCallActive(false);
        stopRecording(true);
        stopSpeaking();
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, stopRecording, stopSpeaking]);

  // Load role-tailored capabilities & welcome message on first open or language change
  useEffect(() => {
    if (!isOpen) return undefined;
    let active = true;
    assistantService
      .getCapabilities(lang)
      .then((res) => {
        if (!active) return;
        const cap = res?.data || null;
        setCapabilities(cap);
        setMessages((prev) => {
          if (prev.length > 0) return prev;
          if (!cap?.greeting) return prev;
          return [
            {
              id: 'welcome',
              role: 'assistant',
              content: cap.greeting,
              suggestions: cap.starters || [],
              actions: [],
            },
          ];
        });
      })
      .catch(() => {
        if (!active) return;
        setMessages((prev) => {
          if (prev.length > 0) return prev;
          return [
            {
              id: 'welcome',
              role: 'assistant',
              content: isAr
                ? 'أهلاً بك! أنا مساعد متفوّق الذكي. اتكلم معايا بالصوت أو اكتبلي أي أمر في المنصة وهنفذهولك فوراً.'
                : 'Welcome! I am the Motafawweq Smart Assistant. Speak or type any platform command and I will handle it right away.',
              suggestions: [],
              actions: [],
            },
          ];
        });
      });

    return () => {
      active = false;
    };
  }, [isOpen, lang, currentRole, isAr]);

  // Auto-scroll chat feed
  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [messages, isBusy, pendingConfirmation, viewMode]);

  const applyUiEffects = useCallback(
    (effects) => {
      if (!Array.isArray(effects) || !effects.length) return;
      for (const eff of effects) {
        if (!eff || typeof eff !== 'object') continue;
        if (eff.type === 'navigate' && typeof eff.path === 'string' && eff.path.startsWith('/')) {
          navigate(eff.path);
        } else if (eff.type === 'theme') {
          if (eff.mode === 'dark' || eff.mode === 'light') {
            setTheme(eff.mode);
          } else {
            toggleTheme();
          }
        } else if (eff.type === 'language' && (eff.lang === 'ar' || eff.lang === 'en')) {
          setLang(eff.lang);
        } else if (eff.type === 'refresh') {
          if (eff.scope === 'teacher_groups' && typeof refreshGroups === 'function') {
            refreshGroups();
          }
          window.dispatchEvent(
            new CustomEvent('motafawweq:assistant-refresh', {
              detail: { scope: eff.scope || 'all' },
            })
          );
        }
      }
    },
    [navigate, setTheme, toggleTheme, setLang, refreshGroups]
  );

  const buildHistoryPayload = useCallback(() => {
    return messagesRef.current
      .filter((m) => m.id !== 'welcome' && m.content)
      .slice(-10)
      .map((m) => ({ role: m.role, content: m.content }));
  }, []);

  const triggerCallListenCycleRef = useRef(null);

  const handleAssistantPayload = useCallback(
    (data, { fromCallMode = false } = {}) => {
      if (!data) return;
      const assistantMsg = {
        id: `asst-${Date.now()}`,
        role: 'assistant',
        content: data.reply || '',
        spokenReply: data.spoken_reply || data.reply || '',
        actions: Array.isArray(data.actions) ? data.actions : [],
        suggestions: Array.isArray(data.suggestions) ? data.suggestions : [],
        audio: data.audio || null,
      };

      setMessages((prev) => [...prev, assistantMsg]);
      setPendingConfirmation(data.pending_confirmation || null);
      applyUiEffects(data.ui_effects);

      const shouldSpeakNow = fromCallMode || autoSpeak;
      if (shouldSpeakNow && (assistantMsg.spokenReply || assistantMsg.audio)) {
        playSpeech({
          audio: assistantMsg.audio,
          fallbackText: assistantMsg.spokenReply,
          language: lang,
          onEnded: () => {
            if (callActiveRef.current) {
              setTimeout(() => {
                if (callActiveRef.current) {
                  triggerCallListenCycleRef.current?.();
                }
              }, 350);
            }
          },
        });
      } else if (fromCallMode && callActiveRef.current) {
        setTimeout(() => {
          if (callActiveRef.current) {
            triggerCallListenCycleRef.current?.();
          }
        }, 450);
      }
    },
    [applyUiEffects, autoSpeak, lang, playSpeech]
  );

  const submitTextTurn = useCallback(
    async (rawText, { viaVoice = false, fromCallMode = false } = {}) => {
      const text = (rawText || '').trim();
      if (!text || isBusy) return;

      setErrorText('');
      clearMicError();
      stopSpeaking();
      setInputText('');

      const historySnapshot = buildHistoryPayload();
      const userMsg = {
        id: `usr-${Date.now()}`,
        role: 'user',
        content: text,
        viaVoice,
      };
      setMessages((prev) => [...prev, userMsg]);
      setIsBusy(true);

      try {
        const res = await assistantService.sendMessage({
          message: text,
          language: lang,
          currentRoute: location.pathname,
          history: historySnapshot,
          speak: fromCallMode || autoSpeak,
          voiceGender,
          pendingToken: pendingRef.current?.token || '',
        });
        handleAssistantPayload(res?.data, { fromCallMode });
      } catch (err) {
        setErrorText(
          err?.message ||
            (isAr
              ? 'تعذر الاتصال بالمساعد الذكي حالياً، حاول مرة أخرى.'
              : 'Could not reach the assistant right now. Please try again.')
        );
      } finally {
        setIsBusy(false);
      }
    },
    [
      isBusy,
      clearMicError,
      stopSpeaking,
      buildHistoryPayload,
      lang,
      location.pathname,
      autoSpeak,
      voiceGender,
      handleAssistantPayload,
      isAr,
    ]
  );

  const submitVoiceClip = useCallback(
    async (audioBlob, filename, { fromCallMode = false } = {}) => {
      setErrorText('');
      setIsBusy(true);
      const historySnapshot = buildHistoryPayload();

      try {
        const res = await assistantService.sendVoice({
          audioBlob,
          filename,
          language: lang,
          currentRoute: location.pathname,
          history: historySnapshot,
          speak: fromCallMode || autoSpeak,
          voiceGender,
          pendingToken: pendingRef.current?.token || '',
        });
        const data = res?.data;
        if (data?.transcript) {
          setMessages((prev) => [
            ...prev,
            {
              id: `usr-v-${Date.now()}`,
              role: 'user',
              content: data.transcript,
              viaVoice: true,
            },
          ]);
        }
        handleAssistantPayload(data, { fromCallMode });
      } catch (err) {
        setErrorText(
          err?.message ||
            (isAr
              ? 'تعذر معالجة الصوت، تأكد من تشغيل خدمة الذكاء الاصطناعي وحاول تاني.'
              : 'Failed to process voice clip. Please try again.')
        );
        if (fromCallMode) {
          setCallActive(false);
        }
      } finally {
        setIsBusy(false);
      }
    },
    [buildHistoryPayload, lang, location.pathname, autoSpeak, voiceGender, handleAssistantPayload, isAr]
  );

  const startCallListenCycle = useCallback(async () => {
    if (!callActiveRef.current) return;
    const ok = await startRecording({
      autoStopOnSilence: true,
      silenceMs: 1450,
      maxDurationMs: 16000,
      onComplete: (blob, filename) => {
        submitVoiceClip(blob, filename, { fromCallMode: true });
      },
      onNoSpeech: () => {
        if (callActiveRef.current) {
          setTimeout(() => {
            if (callActiveRef.current) {
              triggerCallListenCycleRef.current?.();
            }
          }, 500);
        }
      },
    });
    if (!ok) {
      setCallActive(false);
    }
  }, [startRecording, submitVoiceClip]);

  useEffect(() => {
    triggerCallListenCycleRef.current = startCallListenCycle;
  }, [startCallListenCycle]);

  const handleToggleCallMode = useCallback(() => {
    if (viewMode === 'call') {
      setCallActive(false);
      stopRecording(true);
      stopSpeaking();
      setViewMode('chat');
      return;
    }
    setErrorText('');
    clearMicError();
    setViewMode('call');
    setCallActive(true);
    callActiveRef.current = true;
    startCallListenCycle();
  }, [viewMode, stopRecording, stopSpeaking, clearMicError, startCallListenCycle]);

  const handleCallOrbPress = useCallback(() => {
    if (isBusy) return;
    if (isSpeaking) {
      // Barge-in: interrupt assistant and listen right away
      stopSpeaking();
      setCallActive(true);
      callActiveRef.current = true;
      startCallListenCycle();
      return;
    }
    if (isRecording) {
      stopRecording(false);
      return;
    }
    setCallActive(true);
    callActiveRef.current = true;
    startCallListenCycle();
  }, [isBusy, isSpeaking, isRecording, stopSpeaking, stopRecording, startCallListenCycle]);

  const handleChatMicToggle = useCallback(async () => {
    if (isBusy) return;
    if (isRecording) {
      stopRecording(false);
      return;
    }
    setErrorText('');
    clearMicError();
    await startRecording({
      autoStopOnSilence: false,
      maxDurationMs: 25000,
      onComplete: (blob, filename) => {
        submitVoiceClip(blob, filename, { fromCallMode: false });
      },
      onNoSpeech: () => {
        setErrorText(isAr ? 'مسمعتش صوت واضح، جرب تتكلم قريب من المايك.' : 'No clear audio detected.');
      },
    });
  }, [isBusy, isRecording, stopRecording, clearMicError, startRecording, submitVoiceClip, isAr]);

  const handleConfirmationDecision = useCallback(
    async (decision) => {
      if (!pendingConfirmation?.token || isBusy) return;
      setErrorText('');
      stopSpeaking();
      setIsBusy(true);

      const token = pendingConfirmation.token;
      setPendingConfirmation(null);

      try {
        const res = await assistantService.resolveConfirmation({
          token,
          decision,
          language: lang,
          speak: viewMode === 'call' || autoSpeak,
          voiceGender,
        });
        handleAssistantPayload(res?.data, { fromCallMode: viewMode === 'call' });
      } catch (err) {
        setErrorText(
          err?.message || (isAr ? 'تعذر إتمام التأكيد.' : 'Could not complete confirmation.')
        );
      } finally {
        setIsBusy(false);
      }
    },
    [pendingConfirmation, isBusy, stopSpeaking, lang, viewMode, autoSpeak, voiceGender, handleAssistantPayload, isAr]
  );

  const handleReplayMessage = useCallback(
    async (msg) => {
      if (isSpeaking) {
        stopSpeaking();
        return;
      }
      if (msg.audio) {
        playSpeech({ audio: msg.audio, fallbackText: msg.spokenReply || msg.content, language: lang });
        return;
      }
      try {
        const res = await assistantService.synthesizeSpeech({
          text: msg.spokenReply || msg.content,
          language: lang,
          voiceGender,
        });
        playSpeech({
          audio: res?.data?.audio || null,
          fallbackText: msg.spokenReply || msg.content,
          language: lang,
        });
      } catch {
        playSpeech({ audio: null, fallbackText: msg.spokenReply || msg.content, language: lang });
      }
    },
    [isSpeaking, stopSpeaking, playSpeech, lang, voiceGender]
  );

  const handleResetChat = useCallback(() => {
    setCallActive(false);
    stopRecording(true);
    stopSpeaking();
    setPendingConfirmation(null);
    setErrorText('');
    clearMicError();
    setMessages(
      capabilities?.greeting
        ? [
            {
              id: 'welcome',
              role: 'assistant',
              content: capabilities.greeting,
              suggestions: capabilities.starters || [],
              actions: [],
            },
          ]
        : []
    );
  }, [stopRecording, stopSpeaking, clearMicError, capabilities]);

  const handleCopyCode = useCallback((code) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    setTimeout(() => setCopiedCode((prev) => (prev === code ? '' : prev)), 1800);
  }, []);

  const micErrorMessage = useMemo(() => {
    if (!micError) return '';
    if (micError === 'permission_denied') {
      return isAr
        ? 'يرجى السماح بالوصول للميكروفون من إعدادات المتصفح للتحدث مع المساعد.'
        : 'Please allow microphone access in your browser settings.';
    }
    if (micError === 'no_microphone') {
      return isAr ? 'لم يتم العثور على ميكروفون متصل بجهازك.' : 'No microphone was found on your device.';
    }
    if (micError === 'browser_unsupported') {
      return isAr ? 'المتصفح الحالي لا يدعم تسجيل الصوت.' : 'This browser does not support voice recording.';
    }
    return isAr ? 'تعذر فتح الميكروفون، حاول مرة أخرى.' : 'Could not access the microphone.';
  }, [micError, isAr]);

  const liveStatus = useMemo(() => {
    if (isRecording) return { cls: 'is-listening', label: isAr ? 'بيسمعك دلوقتي...' : 'Listening...' };
    if (isBusy) return { cls: 'is-thinking', label: isAr ? 'بيفهم وينفذ...' : 'Thinking & executing...' };
    if (isSpeaking) return { cls: 'is-speaking', label: isAr ? 'بيرد عليك بالصوت...' : 'Speaking...' };
    return { cls: '', label: isAr ? 'متاح وجاهز لأوامرك' : 'Ready for voice & actions' };
  }, [isRecording, isBusy, isSpeaking, isAr]);

  const lastAssistantMsg = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i].role === 'assistant') return messages[i];
    }
    return null;
  }, [messages]);

  const lastUserMsg = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i].role === 'user') return messages[i];
    }
    return null;
  }, [messages]);

  return (
    <>
      {!isOpen && (
        <button
          type="button"
          className="va-launcher"
          onClick={() => setIsOpen(true)}
          aria-label={isAr ? 'فتح مساعد متفوّق الصوتي (Alt+M)' : 'Open Motafawweq Voice Assistant (Alt+M)'}
          title={isAr ? 'مساعد متفوّق الصوتي (Alt+M)' : 'Motafawweq Voice Assistant (Alt+M)'}
        >
          <span className="va-launcher-icon" aria-hidden="true">
            <AudioLines size={17} />
          </span>
          <span className="va-launcher-label">
            {isAr ? 'المساعد الصوتي' : 'Voice Assistant'}
          </span>
          <span className="va-launcher-dot" aria-hidden="true" />
        </button>
      )}

      {isOpen && (
        <section
          className="va-panel"
          role="dialog"
          aria-label={isAr ? 'مساعد متفوّق الصوتي الذكي' : 'Motafawweq Smart Voice Assistant'}
        >
          {/* Header */}
          <header className="va-header">
            <div className="va-identity">
              <div className="va-avatar" aria-hidden="true">
                <Bot size={20} />
              </div>
              <div className="va-title-wrap">
                <h2 className="va-title">
                  {isAr ? 'مساعد متفوّق الذكي' : 'Motafawweq Assistant'}
                </h2>
                <div className="va-status-line">
                  <span className={`va-status-dot ${liveStatus.cls}`} aria-hidden="true" />
                  <span>{liveStatus.label}</span>
                </div>
              </div>
            </div>

            <div className="va-header-actions">
              <button
                type="button"
                className={`va-icon-btn ${autoSpeak ? 'is-active' : ''}`}
                onClick={() => {
                  if (autoSpeak) stopSpeaking();
                  setAutoSpeak((v) => !v);
                }}
                aria-label={autoSpeak ? (isAr ? 'كتم الرد الصوتي' : 'Mute voice replies') : (isAr ? 'تفعيل الرد الصوتي' : 'Enable voice replies')}
                title={autoSpeak ? (isAr ? 'الرد الصوتي مفعّل' : 'Voice replies ON') : (isAr ? 'الرد الصوتي مكتوم' : 'Voice replies OFF')}
              >
                {autoSpeak ? <Volume2 size={17} /> : <VolumeX size={17} />}
              </button>

              <button
                type="button"
                className="va-icon-btn"
                onClick={handleResetChat}
                aria-label={isAr ? 'بدء محادثة جديدة' : 'New conversation'}
                title={isAr ? 'محادثة جديدة' : 'New chat'}
              >
                <RotateCcw size={16} />
              </button>

              <button
                type="button"
                className="va-icon-btn"
                onClick={() => {
                  setCallActive(false);
                  stopRecording(true);
                  stopSpeaking();
                  setIsOpen(false);
                }}
                aria-label={isAr ? 'إغلاق المساعد' : 'Close assistant'}
              >
                <X size={18} />
              </button>
            </div>
          </header>

          {/* Voice Preset & Call Mode Subbar */}
          <div className="va-subbar">
            <div className="va-voice-pills" role="group" aria-label={isAr ? 'اختيار الصوت' : 'Voice choice'}>
              <button
                type="button"
                className={`va-voice-pill ${voiceGender === 'female' ? 'is-active' : ''}`}
                onClick={() => setVoiceGender('female')}
              >
                {isAr ? 'سلمى' : 'Salma'}
              </button>
              <button
                type="button"
                className={`va-voice-pill ${voiceGender === 'male' ? 'is-active' : ''}`}
                onClick={() => setVoiceGender('male')}
              >
                {isAr ? 'شاكر' : 'Shakir'}
              </button>
            </div>

            <button
              type="button"
              className={`va-mode-switch ${viewMode === 'call' ? 'is-call' : ''}`}
              onClick={handleToggleCallMode}
            >
              {viewMode === 'call' ? (
                <>
                  <MessageSquare size={14} />
                  <span>{isAr ? 'عرض المحادثة' : 'Chat View'}</span>
                </>
              ) : (
                <>
                  <PhoneCall size={14} />
                  <span>{isAr ? 'وضع المكالمة الصوتية' : 'Live Voice Call'}</span>
                </>
              )}
            </button>
          </div>

          {/* Live Voice Call Mode */}
          {viewMode === 'call' ? (
            <div className="va-call-stage">
              <div className="va-orb-wrap">
                <div
                  className="va-orb-ring is-outer"
                  style={{
                    transform: `scale(${1 + (isRecording ? audioLevel * 0.34 : isSpeaking ? 0.14 : 0)})`,
                  }}
                />
                <div
                  className="va-orb-ring"
                  style={{
                    transform: `scale(${1 + (isRecording ? audioLevel * 0.22 : isSpeaking ? 0.08 : 0)})`,
                  }}
                />
                <button
                  type="button"
                  className={`va-orb-btn ${isRecording ? 'is-listening' : isSpeaking ? 'is-speaking' : ''}`}
                  onClick={handleCallOrbPress}
                  aria-label={isRecording ? (isAr ? 'إرسال الكلام الآن' : 'Send now') : (isAr ? 'اضغط للتحدث' : 'Tap to speak')}
                >
                  {isBusy ? (
                    <Loader2 size={30} className="spin" />
                  ) : isRecording || isSpeaking ? (
                    <div className="va-eq-bars" aria-hidden="true">
                      {BAR_WEIGHTS.map((w, idx) => {
                        const amp = isRecording
                          ? Math.max(0.22, Math.min(1, audioLevel * w * 1.4))
                          : 0.38 + ((idx % 3) * 0.2);
                        return (
                          <span
                            key={idx}
                            className="va-eq-bar"
                            style={{ height: `${Math.round(amp * 28)}px` }}
                          />
                        );
                      })}
                    </div>
                  ) : (
                    <Mic size={30} />
                  )}
                </button>
              </div>

              <div className="va-call-caption">
                <p className="va-call-state-label">
                  {isRecording
                    ? isAr
                      ? 'اتكلم دلوقتي... سامعك'
                      : 'Speak now... listening'
                    : isBusy
                      ? isAr
                        ? 'جاري فهم أمرك وتنفيذه...'
                        : 'Executing your request...'
                      : isSpeaking
                        ? isAr
                          ? 'اضغط الدائرة للمقاطعة والتحدث'
                          : 'Tap orb to interrupt and speak'
                        : isAr
                          ? 'اضغط المايك واطلب أي حاجة'
                          : 'Tap the orb to speak'}
                </p>

                {lastUserMsg?.content && (
                  <p className="va-call-transcript" style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                    «{lastUserMsg.content}»
                  </p>
                )}

                {lastAssistantMsg?.content && (
                  <p className="va-call-transcript">{lastAssistantMsg.content}</p>
                )}
              </div>

              {/* Latest action result card inside call view */}
              {lastAssistantMsg?.actions?.length > 0 && (
                <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {lastAssistantMsg.actions.map((act, idx) => (
                    <div key={idx} className={`va-action-card ${act.ok ? 'is-ok' : 'is-fail'}`}>
                      <div className="va-action-head">
                        {act.ok ? (
                          <CheckCircle2 size={16} className="va-action-icon" />
                        ) : (
                          <XCircle size={16} className="va-action-icon" />
                        )}
                        <span>{isAr ? act.title_ar : act.title_en}</span>
                      </div>
                      {act.action_url && (
                        <div className="va-action-footer">
                          <button
                            type="button"
                            className="va-action-link"
                            onClick={() => navigate(act.action_url)}
                          >
                            <span>{isAr ? 'فتح الصفحة' : 'Open Page'}</span>
                            <ArrowUpRight size={13} />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Pending confirmation gate inside call view */}
              {pendingConfirmation && (
                <div className="va-confirm-card" style={{ width: '100%' }}>
                  <div className="va-confirm-head">
                    <AlertTriangle size={16} />
                    <span>{isAr ? 'تأكيد إجراء مهم' : 'Confirm Action'}</span>
                  </div>
                  <p className="va-confirm-summary">
                    {isAr ? pendingConfirmation.summary_ar : pendingConfirmation.summary_en}
                  </p>
                  <div className="va-confirm-actions">
                    <button
                      type="button"
                      className="va-confirm-btn is-approve"
                      disabled={isBusy}
                      onClick={() => handleConfirmationDecision('confirm')}
                    >
                      <Check size={15} />
                      <span>{isAr ? 'نعم، نفّذ' : 'Confirm'}</span>
                    </button>
                    <button
                      type="button"
                      className="va-confirm-btn is-cancel"
                      disabled={isBusy}
                      onClick={() => handleConfirmationDecision('cancel')}
                    >
                      <span>{isAr ? 'إلغاء' : 'Cancel'}</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="va-call-controls">
                <button
                  type="button"
                  className="va-call-pill-btn"
                  onClick={() => {
                    if (isRecording) {
                      stopRecording(false);
                    } else if (callActive) {
                      setCallActive(false);
                      stopSpeaking();
                    } else {
                      setCallActive(true);
                      callActiveRef.current = true;
                      startCallListenCycle();
                    }
                  }}
                >
                  {isRecording ? (
                    <>
                      <Send size={14} />
                      <span>{isAr ? 'إرسال الآن' : 'Send Now'}</span>
                    </>
                  ) : callActive ? (
                    <>
                      <MicOff size={14} />
                      <span>{isAr ? 'إيقاف مؤقت' : 'Pause'}</span>
                    </>
                  ) : (
                    <>
                      <Mic size={14} />
                      <span>{isAr ? 'استئناف المكالمة' : 'Resume'}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  className="va-call-pill-btn is-danger"
                  onClick={handleToggleCallMode}
                >
                  <PhoneOff size={14} />
                  <span>{isAr ? 'إنهاء المكالمة' : 'End Call'}</span>
                </button>
              </div>
            </div>
          ) : (
            /* Chat & Action Feed */
            <div className="va-messages" ref={feedRef}>
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`va-msg-row ${msg.role === 'user' ? 'is-user' : 'is-assistant'}`}
                >
                  <div className="va-bubble">{msg.content}</div>

                  {msg.role === 'user' && msg.viaVoice && (
                    <span className="va-bubble-meta">
                      <Mic size={11} />
                      <span>{isAr ? 'أمر صوتي' : 'Voice command'}</span>
                    </span>
                  )}

                  {msg.role === 'assistant' && msg.content && (
                    <button
                      type="button"
                      className="va-replay-btn"
                      onClick={() => handleReplayMessage(msg)}
                    >
                      <Volume2 size={12} />
                      <span>{isAr ? 'استماع للرد' : 'Listen'}</span>
                    </button>
                  )}

                  {/* Executed Action Result Cards */}
                  {Array.isArray(msg.actions) && msg.actions.length > 0 && (
                    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '7px' }}>
                      {msg.actions.map((act, idx) => {
                        const joinCode = act.data?.join_code || act.data?.joinCode;
                        return (
                          <div key={idx} className={`va-action-card ${act.ok ? 'is-ok' : 'is-fail'}`}>
                            <div className="va-action-head">
                              {act.ok ? (
                                <CheckCircle2 size={16} className="va-action-icon" />
                              ) : (
                                <XCircle size={16} className="va-action-icon" />
                              )}
                              <span>{isAr ? act.title_ar : act.title_en}</span>
                            </div>

                            <div className="va-action-footer">
                              {joinCode && (
                                <button
                                  type="button"
                                  className="va-action-link"
                                  onClick={() => handleCopyCode(String(joinCode))}
                                  title={isAr ? 'نسخ كود المجموعة' : 'Copy join code'}
                                >
                                  <span className="va-code-badge" style={{ border: 'none', padding: 0, background: 'transparent' }}>
                                    {joinCode}
                                  </span>
                                  {copiedCode === String(joinCode) ? <Check size={13} /> : <Copy size={13} />}
                                </button>
                              )}

                              {act.action_url && (
                                <button
                                  type="button"
                                  className="va-action-link"
                                  onClick={() => navigate(act.action_url)}
                                >
                                  <span>{isAr ? 'عرض في المنصة' : 'Open in App'}</span>
                                  <ArrowUpRight size={13} />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Starter / Follow-up Quick Command Chips */}
                  {Array.isArray(msg.suggestions) && msg.suggestions.length > 0 && msg.id === messages[messages.length - 1]?.id && (
                    <div className="va-chips">
                      {msg.suggestions.map((chip, idx) => (
                        <button
                          key={idx}
                          type="button"
                          className="va-chip"
                          disabled={isBusy}
                          onClick={() => submitTextTurn(chip)}
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              {/* Server-gated Confirmation Card for Destructive / Financial Actions */}
              {pendingConfirmation && (
                <div className="va-confirm-card">
                  <div className="va-confirm-head">
                    <AlertTriangle size={16} />
                    <span>{isAr ? 'مطلوب تأكيدك قبل التنفيذ' : 'Confirmation Required'}</span>
                  </div>
                  <p className="va-confirm-summary">
                    {isAr ? pendingConfirmation.summary_ar : pendingConfirmation.summary_en}
                  </p>
                  <p className="va-confirm-hint">
                    {isAr
                      ? 'يمكنك الضغط على الزر أو الرد بصوتك بـ «نعم» أو «إلغاء».'
                      : 'Click below or reply by voice with "yes" or "cancel".'}
                  </p>
                  <div className="va-confirm-actions">
                    <button
                      type="button"
                      className="va-confirm-btn is-approve"
                      disabled={isBusy}
                      onClick={() => handleConfirmationDecision('confirm')}
                    >
                      <Check size={15} />
                      <span>{isAr ? 'تأكيد التنفيذ' : 'Confirm'}</span>
                    </button>
                    <button
                      type="button"
                      className="va-confirm-btn is-cancel"
                      disabled={isBusy}
                      onClick={() => handleConfirmationDecision('cancel')}
                    >
                      <span>{isAr ? 'إلغاء' : 'Cancel'}</span>
                    </button>
                  </div>
                </div>
              )}

              {isBusy && (
                <div className="va-thinking">
                  <Loader2 size={15} className="spin" />
                  <span>{isAr ? 'جاري الفهم وتنفيذ طلبك...' : 'Processing your request...'}</span>
                </div>
              )}
            </div>
          )}

          {/* Error Strip */}
          {(errorText || micErrorMessage) && (
            <div className="va-error-bar" role="alert">
              <span>{errorText || micErrorMessage}</span>
              <button
                type="button"
                className="va-icon-btn"
                style={{ width: 24, height: 24 }}
                onClick={() => {
                  setErrorText('');
                  clearMicError();
                }}
                aria-label={isAr ? 'إخفاء التنبيه' : 'Dismiss error'}
              >
                <X size={14} />
              </button>
            </div>
          )}

          {/* Composer Footer (shown in Chat mode) */}
          {viewMode === 'chat' && (
            <form
              className="va-composer"
              onSubmit={(e) => {
                e.preventDefault();
                submitTextTurn(inputText);
              }}
            >
              {isRecording && (
                <div className="va-recording-strip">
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                    <span className="va-status-dot is-listening" />
                    <span>{isAr ? 'جاري التسجيل... اضغط إرسال عند الانتهاء' : 'Recording... tap stop to send'}</span>
                  </div>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <div className="va-eq-bars" style={{ height: 18 }}>
                      {BAR_WEIGHTS.slice(0, 5).map((w, idx) => (
                        <span
                          key={idx}
                          className="va-eq-bar"
                          style={{ height: `${Math.max(4, Math.round(audioLevel * w * 18))}px` }}
                        />
                      ))}
                    </div>
                    <button
                      type="button"
                      className="va-icon-btn"
                      style={{ width: 28, height: 28, color: 'var(--color-danger)' }}
                      onClick={() => stopRecording(true)}
                      title={isAr ? 'إلغاء التسجيل' : 'Cancel recording'}
                      aria-label={isAr ? 'إلغاء التسجيل' : 'Cancel recording'}
                    >
                      <X size={15} />
                    </button>
                  </div>
                </div>
              )}

              <div className="va-input-row">
                <button
                  type="button"
                  className={`va-mic-btn ${isRecording ? 'is-recording' : ''}`}
                  disabled={isBusy}
                  onClick={handleChatMicToggle}
                  aria-label={isRecording ? (isAr ? 'إيقاف وإرسال الصوت' : 'Stop and send voice') : (isAr ? 'التحدث بالمايكروفون' : 'Speak with microphone')}
                  title={isRecording ? (isAr ? 'إرسال التسجيل' : 'Send voice') : (isAr ? 'اضغط واتكلم' : 'Click to speak')}
                >
                  {isRecording ? <Square size={16} /> : <Mic size={18} />}
                </button>

                <input
                  ref={inputRef}
                  type="text"
                  className="va-input"
                  value={inputText}
                  disabled={isBusy || isRecording}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder={
                    isAr
                      ? 'قول أو اكتب أمرك... مثل: أنشئ لي مقرر أحياء'
                      : 'Speak or type a command... e.g. Create a Biology course'
                  }
                />

                <button
                  type="submit"
                  className="va-send-btn"
                  disabled={isBusy || isRecording || !inputText.trim()}
                  aria-label={isAr ? 'إرسال' : 'Send'}
                >
                  <Send size={17} />
                </button>
              </div>
            </form>
          )}
        </section>
      )}
    </>
  );
}
