import React, { useId } from 'react';
import './MotafawweqCharacter.css';

/**
 * Motafawweq Platform Companion Character ("متفوّق")
 *
 * A bespoke, expressive geometric mascot echoing Motafawweq's brand palette
 * (#06254E navy, #0E6BA8 azure, #5CB6DB sky, #F59E0B gold tassel) and iconic
 * graduation cap. Reacts smoothly in real time to conversation moods and
 * live audio amplitude (`audioLevel` 0..1) for natural lip-sync and gestures.
 *
 * @param {{
 *   mood?: 'idle' | 'waving' | 'speaking' | 'listening' | 'thinking' | 'guiding' | 'celebrating' | 'muted',
 *   audioLevel?: number,
 *   size?: 'xs' | 'dock' | 'stage',
 *   isRtl?: boolean,
 *   className?: string,
 * }} props
 */
export function MotafawweqCharacter({
  mood = 'idle',
  audioLevel = 0,
  size = 'stage',
  isRtl = true,
  className = '',
}) {
  const uid = useId().replace(/:/g, '');
  const lvl = Math.max(0, Math.min(1, Number(audioLevel) || 0));

  const isSpeaking = mood === 'speaking';
  const isListening = mood === 'listening';
  const isWaving = mood === 'waving';
  const isThinking = mood === 'thinking';
  const isGuiding = mood === 'guiding';
  const isCelebrating = mood === 'celebrating';
  const isMuted = mood === 'muted';

  // Real-time lip-sync geometry driven by audioLevel (0..1)
  const mouthOpen = isSpeaking ? 2.4 + lvl * 7.2 : 0;
  const mouthWidth = isSpeaking ? 8.5 + lvl * 4.2 : 10;
  const headNodY = isSpeaking ? -lvl * 1.8 : 0;
  const headTiltDeg = isListening
    ? isRtl
      ? 5.5
      : -5.5
    : isThinking
      ? isRtl
        ? -4
        : 4
      : isSpeaking
        ? (lvl - 0.35) * 4.2
        : 0;

  const armTalkSwing = isSpeaking ? lvl * 11 : 0;
  const earGlowOpacity = isListening ? 0.55 + lvl * 0.45 : isSpeaking ? 0.45 + lvl * 0.45 : 0.22;

  return (
    <span
      className={`mf-char mf-char--${size} mf-mood--${mood} ${isRtl ? 'is-rtl' : 'is-ltr'} ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 120 124"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="mf-char-svg"
      >
        <defs>
          <linearGradient id={`${uid}-cap`} x1="22" y1="8" x2="98" y2="38" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6CD0F5" />
            <stop offset="52%" stopColor="#0E6BA8" />
            <stop offset="100%" stopColor="#06254E" />
          </linearGradient>
          <linearGradient id={`${uid}-shell`} x1="26" y1="28" x2="94" y2="96" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="68%" stopColor="#EBF5FC" />
            <stop offset="100%" stopColor="#CFE6F7" />
          </linearGradient>
          <linearGradient id={`${uid}-visor`} x1="32" y1="42" x2="88" y2="86" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0B3363" />
            <stop offset="100%" stopColor="#041935" />
          </linearGradient>
          <linearGradient id={`${uid}-body`} x1="38" y1="88" x2="82" y2="118" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1278BA" />
            <stop offset="100%" stopColor="#06254E" />
          </linearGradient>
          <linearGradient id={`${uid}-arm`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#5CB6DB" />
            <stop offset="100%" stopColor="#0E6BA8" />
          </linearGradient>
        </defs>

        {/* Soft physical ground shadow synced with floating bob */}
        <ellipse cx="60" cy="117" rx="26" ry="4.5" fill="#06254E" opacity="0.16" className="mf-char-shadow" />

        {/* Subtle acoustic rings when actively listening */}
        {isListening && (
          <g className="mf-char-listen-arcs" opacity={0.45 + lvl * 0.55}>
            <path
              d="M16 58 C11 63 11 71 16 76"
              stroke="#0E6BA8"
              strokeWidth="2.8"
              strokeLinecap="round"
              style={{ transform: `translateX(${-lvl * 3}px)` }}
            />
            <path
              d="M104 58 C109 63 109 71 104 76"
              stroke="#0E6BA8"
              strokeWidth="2.8"
              strokeLinecap="round"
              style={{ transform: `translateX(${lvl * 3}px)` }}
            />
          </g>
        )}

        {/* Celebration geometric sparkles */}
        {isCelebrating && (
          <g className="mf-char-sparkles">
            <path
              d="M18 28 L20.2 22.8 L22.4 28 L27.6 30.2 L22.4 32.4 L20.2 37.6 L18 32.4 L12.8 30.2 Z"
              fill="#F59E0B"
            />
            <path
              d="M100 22 L101.6 18 L103.2 22 L107.2 23.6 L103.2 25.2 L101.6 29.2 L100 25.2 L96 23.6 Z"
              fill="#5CB6DB"
            />
          </g>
        )}

        {/* Main floating body group */}
        <g className="mf-char-float">
          {/* Left Arm */}
          <g
            className="mf-char-arm-left"
            style={{
              transformOrigin: '37px 94px',
              transform: isCelebrating
                ? 'rotate(42deg) translateY(-4px)'
                : isGuiding && isRtl
                  ? 'rotate(34deg) translateY(-2px)'
                  : isSpeaking
                    ? `rotate(${6 + armTalkSwing * 0.7}deg)`
                    : undefined,
            }}
          >
            <rect x="22" y="88" width="14" height="20" rx="7" fill={`url(#${uid}-arm)`} />
            <circle cx="29" cy="103" r="4.5" fill="#EBF5FC" opacity="0.5" />
          </g>

          {/* Right Arm (waves warmly on welcome / gestures while speaking) */}
          <g
            className={`mf-char-arm-right ${isWaving ? 'is-waving' : ''}`}
            style={{
              transformOrigin: '83px 94px',
              transform: isWaving
                ? undefined
                : isCelebrating
                  ? 'rotate(-42deg) translateY(-4px)'
                  : isGuiding && !isRtl
                    ? 'rotate(-34deg) translateY(-2px)'
                    : isSpeaking
                      ? `rotate(${-6 - armTalkSwing}deg)`
                      : undefined,
            }}
          >
            <rect x="84" y="88" width="14" height="20" rx="7" fill={`url(#${uid}-arm)`} />
            <circle cx="91" cy="103" r="4.5" fill="#EBF5FC" opacity="0.5" />
          </g>

          {/* Compact Torso + Motafawweq M-Chevron Emblem */}
          <path
            d="M39 87 C39 84 42 82 46 82 H74 C78 82 81 84 81 87 L79 107 C78.5 111.5 74.5 114 70 114 H50 C45.5 114 41.5 111.5 41 107 Z"
            fill={`url(#${uid}-body)`}
          />
          {/* Subtle M emblem on chest echoing logo.png */}
          <path
            d="M50 104 V94 L60 101 L70 94 V104"
            stroke="#5CB6DB"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="60" cy="92.5" r="2.2" fill="#FFFFFF" />

          {/* Head Assembly (tilts & nods smoothly) */}
          <g
            className="mf-char-head"
            style={{
              transformOrigin: '60px 66px',
              transform: `translateY(${headNodY.toFixed(2)}px) rotate(${headTiltDeg.toFixed(2)}deg)`,
            }}
          >
            {/* Side Ear-Pods */}
            <rect x="20" y="54" width="9" height="22" rx="4.5" fill="#0E6BA8" />
            <rect x="91" y="54" width="9" height="22" rx="4.5" fill="#0E6BA8" />
            <rect x="22.5" y="59" width="3.5" height="12" rx="1.75" fill="#7DD3FC" opacity={earGlowOpacity} />
            <rect x="94" y="59" width="3.5" height="12" rx="1.75" fill="#7DD3FC" opacity={earGlowOpacity} />

            {/* Sculpted Head Shell */}
            <rect
              x="26"
              y="32"
              width="68"
              height="56"
              rx="24"
              fill={`url(#${uid}-shell)`}
              stroke="#B7D9F2"
              strokeWidth="1.6"
            />

            {/* Deep Navy Expressive Face Screen */}
            <rect x="33" y="40" width="54" height="41" rx="16" fill={`url(#${uid}-visor)`} />
            {/* Subtle top glass sheen */}
            <path
              d="M44 43 H76 C79 43 81 45 81 47 C72 45 48 45 39 47 C39 45 41 43 44 43 Z"
              fill="#5CB6DB"
              opacity="0.16"
            />

            {/* Cheek glow */}
            <ellipse
              cx="42"
              cy="67"
              rx="4.2"
              ry="2.2"
              fill="#5CB6DB"
              opacity={isWaving || isCelebrating || isSpeaking ? 0.34 : 0.16}
            />
            <ellipse
              cx="78"
              cy="67"
              rx="4.2"
              ry="2.2"
              fill="#5CB6DB"
              opacity={isWaving || isCelebrating || isSpeaking ? 0.34 : 0.16}
            />

            {/* Eyes */}
            {isWaving || isCelebrating ? (
              /* Joyful curved crescent smile eyes */
              <g stroke="#7DD3FC" strokeWidth="3.4" strokeLinecap="round">
                <path d="M43 58 Q48.5 51.5 54 58" />
                <path d="M66 58 Q71.5 51.5 77 58" />
              </g>
            ) : isMuted ? (
              /* Calm resting eyes when paused/muted */
              <g stroke="#7DD3FC" strokeWidth="2.8" strokeLinecap="round" opacity="0.78">
                <path d="M44 58 H53" />
                <path d="M67 58 H76" />
              </g>
            ) : (
              /* Expressive luminous eyes with natural blink */
              <g className="mf-char-eyes">
                {/* Left Eye */}
                <g
                  style={{
                    transform: isThinking ? 'translate(2px, -2px)' : isListening ? 'scale(1.08)' : undefined,
                    transformOrigin: '48.5px 56.5px',
                  }}
                >
                  <rect x="43.5" y="50.5" width="10" height="12.5" rx="5" fill="#7DD3FC" />
                  <circle cx="50.5" cy="54" r="2.2" fill="#FFFFFF" />
                </g>
                {/* Right Eye */}
                <g
                  style={{
                    transform: isThinking ? 'translate(2px, -2px)' : isListening ? 'scale(1.08)' : undefined,
                    transformOrigin: '71.5px 56.5px',
                  }}
                >
                  <rect x="66.5" y="50.5" width="10" height="12.5" rx="5" fill="#7DD3FC" />
                  <circle cx="73.5" cy="54" r="2.2" fill="#FFFFFF" />
                </g>
              </g>
            )}

            {/* Mouth (Real-Time Audio-Reactive Lip-Sync!) */}
            {isSpeaking ? (
              <g>
                <ellipse
                  cx="60"
                  cy="70.5"
                  rx={mouthWidth / 1.55}
                  ry={Math.max(2.2, mouthOpen / 1.45)}
                  fill="#7DD3FC"
                />
                {mouthOpen > 4.2 && (
                  <ellipse
                    cx="60"
                    cy={71.8 + mouthOpen * 0.12}
                    rx={mouthWidth / 2.6}
                    ry={Math.max(1.2, mouthOpen / 3.2)}
                    fill="#FFFFFF"
                    opacity="0.72"
                  />
                )}
              </g>
            ) : isThinking ? (
              <circle cx="60" cy="70.5" r="2.6" fill="#7DD3FC" opacity="0.9" />
            ) : isListening ? (
              <path
                d="M54 70 Q60 73.8 66 70"
                stroke="#7DD3FC"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            ) : (
              <path
                d="M52.5 68.5 Q60 75 67.5 68.5"
                stroke="#7DD3FC"
                strokeWidth="3"
                strokeLinecap="round"
              />
            )}

            {/* Signature Motafawweq Graduation Mortarboard Cap */}
            <g className="mf-char-cap">
              {/* Cap Skull Base */}
              <path
                d="M40 34 C44 26 76 26 80 34 L77 38 C68 34.5 52 34.5 43 38 Z"
                fill="#06254E"
              />
              {/* Diamond Mortarboard Top */}
              <path
                d="M60 10 L98 24.5 L60 36.5 L22 24.5 Z"
                fill={`url(#${uid}-cap)`}
                stroke="#7DD3FC"
                strokeWidth="1"
                strokeLinejoin="round"
              />
              {/* Top Button */}
              <ellipse cx="60" cy="23.5" rx="3.4" ry="2" fill="#F59E0B" />
              {/* Swinging Golden Tassel */}
              <g className="mf-char-tassel" style={{ transformOrigin: '92px 26px' }}>
                <path
                  d="M62 23.5 Q80 23 92 26.5 V42"
                  stroke="#F59E0B"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  fill="none"
                />
                <circle cx="92" cy="44" r="3" fill="#F59E0B" />
              </g>
            </g>

            {/* Thinking Orbit Dot */}
            {isThinking && (
              <circle cx="60" cy="7" r="3" fill="#5CB6DB" className="mf-char-think-dot" />
            )}
          </g>
        </g>
      </svg>
    </span>
  );
}
