/**
 * Motafawweq — Voice & Action AI Assistant API Client
 */

import { apiRequest } from './api';

export const assistantService = {
  getCapabilities(lang = 'ar') {
    const q = lang === 'en' ? 'en' : 'ar';
    return apiRequest(`/assistant/capabilities?lang=${q}`, {
      method: 'GET',
      timeoutMs: 12000,
    });
  },

  createLiveSession({ language = 'ar', currentRoute = '' } = {}) {
    return apiRequest('/assistant/live-session', {
      method: 'POST',
      timeoutMs: 25000,
      body: {
        language: language === 'en' ? 'en' : 'ar',
        current_route: currentRoute || undefined,
      },
    });
  },

  createPublicLiveSession({ language = 'ar', currentRoute = '/', registerContext = null } = {}) {
    return apiRequest('/public/assistant/live-session', {
      method: 'POST',
      timeoutMs: 25000,
      tokenOverride: null,
      skipAuthRefresh: true,
      body: {
        language: language === 'en' ? 'en' : 'ar',
        current_route: currentRoute || '/',
        ...(registerContext ? { register_context: registerContext } : {}),
      },
    });
  },

  executeTool({ tool, arguments: toolArgs = {} }) {
    return apiRequest('/assistant/execute-tool', {
      method: 'POST',
      timeoutMs: 30000,
      body: {
        tool,
        arguments: toolArgs,
      },
    });
  },

  sendMessage({
    message,
    language = 'ar',
    currentRoute = '',
    history = [],
    speak = true,
    voiceGender = 'female',
    pendingToken = '',
  }) {
    return apiRequest('/assistant/message', {
      method: 'POST',
      timeoutMs: 50000,
      body: {
        message,
        language: language === 'en' ? 'en' : 'ar',
        current_route: currentRoute || undefined,
        history: history.slice(-10),
        speak: Boolean(speak),
        voice_gender: voiceGender === 'male' ? 'male' : 'female',
        pending_token: pendingToken || undefined,
      },
    });
  },

  sendVoice({
    audioBlob,
    filename = 'voice.webm',
    language = 'ar',
    currentRoute = '',
    history = [],
    speak = true,
    voiceGender = 'female',
    pendingToken = '',
  }) {
    const form = new FormData();
    form.append('audio', audioBlob, filename);
    form.append('language', language === 'en' ? 'en' : 'ar');
    if (currentRoute) form.append('current_route', currentRoute);
    form.append('speak', speak ? '1' : '0');
    form.append('voice_gender', voiceGender === 'male' ? 'male' : 'female');
    if (pendingToken) form.append('pending_token', pendingToken);
    if (Array.isArray(history) && history.length > 0) {
      form.append('history', JSON.stringify(history.slice(-10)));
    }

    return apiRequest('/assistant/voice', {
      method: 'POST',
      body: form,
      timeoutMs: 55000,
    });
  },

  resolveConfirmation({
    token,
    decision,
    language = 'ar',
    speak = true,
    voiceGender = 'female',
  }) {
    return apiRequest('/assistant/confirm', {
      method: 'POST',
      timeoutMs: 45000,
      body: {
        token,
        decision: decision === 'confirm' ? 'confirm' : 'cancel',
        language: language === 'en' ? 'en' : 'ar',
        speak: Boolean(speak),
        voice_gender: voiceGender === 'male' ? 'male' : 'female',
      },
    });
  },

  synthesizeSpeech({ text, language = 'ar', voiceGender = 'female' }) {
    return apiRequest('/assistant/speak', {
      method: 'POST',
      timeoutMs: 22000,
      body: {
        text,
        language: language === 'en' ? 'en' : 'ar',
        voice_gender: voiceGender === 'male' ? 'male' : 'female',
      },
    });
  },
};
