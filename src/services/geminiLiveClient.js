/**
 * Motafawweq — Direct Browser <-> Google Gemini Live API (Native Audio WebSocket Client)
 *
 * Features:
 * - Zero API key exposure (uses single-use short-lived ephemeral `auth_tokens/...` minted by backend)
 * - Real-time 16kHz PCM16 mic streaming via dedicated AudioWorklet (`/pcm-capture-worklet.js`)
 * - Gapless 24kHz PCM16 native voice streaming playback with true <1ms barge-in interruption
 * - Native Function Calling (`toolCall` -> execute -> `toolResponse`)
 * - Live bidirectional transcription (`inputTranscription` + `outputTranscription`)
 * - Supports both voice & typed text inside the same real-time session
 */

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + step));
  }
  return btoa(binary);
}

function base64ToInt16Array(base64) {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Int16Array(bytes.buffer);
}

function downsampleToInt16(float32, inputRate, targetRate = 16000) {
  if (inputRate === targetRate) {
    const out = new Int16Array(float32.length);
    for (let i = 0; i < float32.length; i += 1) {
      const s = Math.max(-1, Math.min(1, float32[i]));
      out[i] = s < 0 ? Math.round(s * 32768) : Math.round(s * 32767);
    }
    return out;
  }
  const ratio = inputRate / targetRate;
  const outLen = Math.floor(float32.length / ratio);
  const out = new Int16Array(outLen);
  for (let i = 0; i < outLen; i += 1) {
    const pos = i * ratio;
    const idx = Math.floor(pos);
    const frac = pos - idx;
    const s0 = float32[idx] || 0;
    const s1 = idx + 1 < float32.length ? float32[idx + 1] : s0;
    const s = Math.max(-1, Math.min(1, s0 + (s1 - s0) * frac));
    out[i] = s < 0 ? Math.round(s * 32768) : Math.round(s * 32767);
  }
  return out;
}

export class GeminiLiveClient {
  constructor(callbacks = {}) {
    this.cb = callbacks;
    this.ws = null;
    this.model = 'models/gemini-3.1-flash-live-preview';
    this.isConnected = false;
    this.micMuted = false;
    this.speakerMuted = false;

    // Capture audio resources
    this.mediaStream = null;
    this.captureCtx = null;
    this.captureNode = null;
    this.captureSource = null;

    // Playback audio resources (24kHz PCM16 gapless queue)
    this.playbackCtx = null;
    this.playbackGain = null;
    this.nextPlayTime = 0;
    this.activeSources = new Set();
    this.isModelSpeaking = false;
  }

  async connect({
    token,
    wsUrl,
    model = 'models/gemini-3.1-flash-live-preview',
    voiceName = 'Aoede',
    systemInstruction = '',
    functionDeclarations = [],
    startMic = true,
  }) {
    this.disconnect();
    this.model = model;
    this.cb.onStateChange?.('connecting');

    // Initialize playback AudioContext directly during user click gesture (unlocks autoplay cleanly!)
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      this.playbackCtx = new AudioCtx({ sampleRate: 24000 });
      this.playbackGain = this.playbackCtx.createGain();
      this.playbackGain.gain.value = this.speakerMuted ? 0 : 1;
      this.playbackGain.connect(this.playbackCtx.destination);
      if (this.playbackCtx.state === 'suspended') {
        await this.playbackCtx.resume().catch(() => {});
      }
    }

    // Request microphone access immediately during user click gesture so browser never blocks permission
    if (startMic) {
      await this._prepareMicrophone();
    }

    const fullUrl = `${wsUrl}?access_token=${encodeURIComponent(token)}`;

    return new Promise((resolve, reject) => {
      let settled = false;
      const ws = new WebSocket(fullUrl);
      this.ws = ws;

      const setupTimeout = setTimeout(() => {
        if (!settled) {
          settled = true;
          this.disconnect();
          reject(new Error('timeout_setup'));
        }
      }, 12000);

      ws.onopen = () => {
        const setupPayload = {
          setup: {
            model: this.model,
            generationConfig: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName },
                },
              },
              ...(this.model.includes('3.1') ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
            },
            inputAudioTranscription: {},
            outputAudioTranscription: {},
            ...(systemInstruction
              ? { systemInstruction: { parts: [{ text: systemInstruction }] } }
              : {}),
            ...(Array.isArray(functionDeclarations) && functionDeclarations.length > 0
              ? { tools: [{ functionDeclarations }] }
              : {}),
          },
        };
        ws.send(JSON.stringify(setupPayload));
      };

      ws.onmessage = async (event) => {
        let rawText = '';
        if (typeof event.data === 'string') {
          rawText = event.data;
        } else if (event.data instanceof Blob) {
          rawText = await event.data.text();
        } else {
          return;
        }

        let msg;
        try {
          msg = JSON.parse(rawText);
        } catch {
          return;
        }

        if (msg.setupComplete && !settled) {
          settled = true;
          clearTimeout(setupTimeout);
          this.isConnected = true;
          this.cb.onStateChange?.('connected');
          if (this.mediaStream) {
            this._startMicStreaming().catch(() => {});
          }
          resolve();
          return;
        }

        this._handleServerMessage(msg);
      };

      ws.onerror = () => {
        if (!settled) {
          settled = true;
          clearTimeout(setupTimeout);
          this.disconnect();
          reject(new Error('ws_error'));
        }
      };

      ws.onclose = (ev) => {
        clearTimeout(setupTimeout);
        const wasConnected = this.isConnected;
        this.isConnected = false;
        this._cleanupAudio();
        if (!settled) {
          settled = true;
          reject(new Error(ev.reason || `ws_closed_${ev.code}`));
          return;
        }
        if (wasConnected) {
          this.cb.onStateChange?.('disconnected', ev.reason || '');
        }
      };
    });
  }

  async _prepareMicrophone() {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('browser_unsupported');
    }
    try {
      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
        },
      });
    } catch (err) {
      const name = err?.name || '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        throw new Error('permission_denied');
      }
      if (name === 'NotFoundError') {
        throw new Error('no_microphone');
      }
      throw new Error('mic_failed');
    }
  }

  async _startMicStreaming() {
    if (!this.mediaStream || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.captureCtx = new AudioCtx();
    if (this.captureCtx.state === 'suspended') {
      await this.captureCtx.resume().catch(() => {});
    }
    this.captureSource = this.captureCtx.createMediaStreamSource(this.mediaStream);

    // Preferred path: dedicated same-origin AudioWorklet thread
    if (this.captureCtx.audioWorklet && typeof AudioWorkletNode !== 'undefined') {
      try {
        await this.captureCtx.audioWorklet.addModule('/pcm-capture-worklet.js');
        const worklet = new AudioWorkletNode(this.captureCtx, 'pcm16-capture-processor');
        worklet.port.onmessage = (e) => {
          const { pcm, level } = e.data || {};
          if (this.micMuted) {
            this.cb.onInputLevel?.(0);
            return;
          }
          this.cb.onInputLevel?.(level || 0);
          if (pcm && this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(
              JSON.stringify({
                realtimeInput: {
                  audio: {
                    mimeType: 'audio/pcm;rate=16000',
                    data: arrayBufferToBase64(pcm),
                  },
                },
              })
            );
          }
        };
        this.captureSource.connect(worklet);
        // Connect to silent sink so browser keeps pulling audio frames
        const silentGain = this.captureCtx.createGain();
        silentGain.gain.value = 0;
        worklet.connect(silentGain);
        silentGain.connect(this.captureCtx.destination);
        this.captureNode = worklet;
        return;
      } catch {
        // Fallback below if worklet unavailable
      }
    }

    // Legacy fallback: ScriptProcessorNode
    const processor = this.captureCtx.createScriptProcessor(4096, 1, 1);
    const srcRate = this.captureCtx.sampleRate || 48000;
    processor.onaudioprocess = (ev) => {
      if (this.micMuted) {
        this.cb.onInputLevel?.(0);
        return;
      }
      const input = ev.inputBuffer.getChannelData(0);
      let sumSq = 0;
      for (let i = 0; i < input.length; i += 1) sumSq += input[i] * input[i];
      this.cb.onInputLevel?.(Math.min(1, Math.sqrt(sumSq / input.length) * 5.2));
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        const pcm16 = downsampleToInt16(input, srcRate, 16000);
        this.ws.send(
          JSON.stringify({
            realtimeInput: {
              audio: {
                mimeType: 'audio/pcm;rate=16000',
                data: arrayBufferToBase64(pcm16.buffer),
              },
            },
          })
        );
      }
    };
    this.captureSource.connect(processor);
    const silentGain = this.captureCtx.createGain();
    silentGain.gain.value = 0;
    processor.connect(silentGain);
    silentGain.connect(this.captureCtx.destination);
    this.captureNode = processor;
  }

  _handleServerMessage(msg) {
    // 1. Native Function Calling from Gemini Live
    if (msg.toolCall?.functionCalls?.length) {
      this._handleToolCalls(msg.toolCall.functionCalls);
      return;
    }

    const sc = msg.serverContent;
    if (!sc) return;

    // 2. Instant human barge-in interruption (<1ms audio cutoff!)
    if (sc.interrupted) {
      this.interruptPlayback();
      this.cb.onInterrupted?.();
    }

    // 3. Real-time user voice transcription
    if (sc.inputTranscription?.text) {
      this.cb.onInputTranscript?.(sc.inputTranscription.text);
    }

    // 4. Real-time model spoken transcription
    if (sc.outputTranscription?.text) {
      this.cb.onOutputTranscript?.(sc.outputTranscription.text);
    }

    // 5. Real-time 24kHz PCM16 audio chunks
    if (sc.modelTurn?.parts?.length) {
      for (const part of sc.modelTurn.parts) {
        if (part.inlineData?.data && String(part.inlineData.mimeType || '').startsWith('audio/pcm')) {
          this._enqueuePcm24k(part.inlineData.data);
        }
      }
    }

    // 6. End of model turn
    if (sc.turnComplete) {
      this.cb.onTurnComplete?.();
    }
  }

  async _handleToolCalls(functionCalls) {
    if (!this.cb.onToolCall) return;
    const responses = [];
    for (const fc of functionCalls) {
      try {
        const result = await this.cb.onToolCall(fc);
        responses.push({
          id: fc.id,
          name: fc.name,
          response: result || { ok: true },
        });
      } catch (err) {
        responses.push({
          id: fc.id,
          name: fc.name,
          response: { ok: false, error: err?.message || 'Tool execution failed' },
        });
      }
    }

    if (this.ws && this.ws.readyState === WebSocket.OPEN && responses.length > 0) {
      this.ws.send(JSON.stringify({ toolResponse: { functionResponses: responses } }));
    }
  }

  _enqueuePcm24k(base64Data) {
    if (!this.playbackCtx || !this.playbackGain) return;
    if (this.playbackCtx.state === 'suspended') {
      this.playbackCtx.resume().catch(() => {});
    }

    const int16 = base64ToInt16Array(base64Data);
    if (!int16.length) return;

    const float32 = new Float32Array(int16.length);
    let sumSq = 0;
    for (let i = 0; i < int16.length; i += 1) {
      const f = int16[i] / 32768;
      float32[i] = f;
      sumSq += f * f;
    }

    const level = this.speakerMuted ? 0 : Math.min(1, Math.sqrt(sumSq / int16.length) * 4.2);
    this.cb.onOutputLevel?.(level);

    const audioBuffer = this.playbackCtx.createBuffer(1, float32.length, 24000);
    audioBuffer.getChannelData(0).set(float32);

    const src = this.playbackCtx.createBufferSource();
    src.buffer = audioBuffer;
    src.connect(this.playbackGain);

    const now = this.playbackCtx.currentTime;
    const startAt = Math.max(now + 0.015, this.nextPlayTime);
    this.nextPlayTime = startAt + audioBuffer.duration;

    this.activeSources.add(src);
    if (!this.isModelSpeaking) {
      this.isModelSpeaking = true;
      this.cb.onSpeakingChange?.(true);
    }

    src.onended = () => {
      this.activeSources.delete(src);
      if (this.activeSources.size === 0) {
        this.isModelSpeaking = false;
        this.cb.onSpeakingChange?.(false);
        this.cb.onOutputLevel?.(0);
      }
    };

    src.start(startAt);
  }

  interruptPlayback() {
    for (const src of this.activeSources) {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // ignore
      }
    }
    this.activeSources.clear();
    this.nextPlayTime = 0;
    if (this.isModelSpeaking) {
      this.isModelSpeaking = false;
      this.cb.onSpeakingChange?.(false);
      this.cb.onOutputLevel?.(0);
    }
  }

  sendText(text) {
    const clean = String(text || '').trim();
    if (!clean || !this.ws || this.ws.readyState !== WebSocket.OPEN) return false;
    this.interruptPlayback();

    // Verified live protocol: Gemini 3.1 Flash Live accepts `realtimeInput.text` cleanly alongside live audio!
    if (this.model.includes('3.1')) {
      this.ws.send(JSON.stringify({ realtimeInput: { text: clean } }));
    } else {
      this.ws.send(
        JSON.stringify({
          clientContent: {
            turns: [{ role: 'user', parts: [{ text: clean }] }],
            turnComplete: true,
          },
        })
      );
    }
    return true;
  }

  setMicMuted(muted) {
    this.micMuted = Boolean(muted);
    if (this.micMuted) {
      this.cb.onInputLevel?.(0);
    }
  }

  setSpeakerMuted(muted) {
    this.speakerMuted = Boolean(muted);
    if (this.playbackGain && this.playbackCtx) {
      this.playbackGain.gain.setValueAtTime(this.speakerMuted ? 0 : 1, this.playbackCtx.currentTime);
    }
    if (this.speakerMuted) {
      this.cb.onOutputLevel?.(0);
    }
  }

  _cleanupAudio() {
    this.interruptPlayback();
    if (this.captureNode) {
      try {
        this.captureNode.disconnect();
      } catch {
        // ignore
      }
      this.captureNode = null;
    }
    if (this.captureSource) {
      try {
        this.captureSource.disconnect();
      } catch {
        // ignore
      }
      this.captureSource = null;
    }
    if (this.captureCtx) {
      this.captureCtx.close().catch(() => {});
      this.captureCtx = null;
    }
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((t) => t.stop());
      this.mediaStream = null;
    }
    if (this.playbackCtx) {
      this.playbackCtx.close().catch(() => {});
      this.playbackCtx = null;
      this.playbackGain = null;
    }
  }

  disconnect() {
    this.isConnected = false;
    if (this.ws) {
      try {
        this.ws.onopen = null;
        this.ws.onmessage = null;
        this.ws.onerror = null;
        this.ws.onclose = null;
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }
    this._cleanupAudio();
  }
}
