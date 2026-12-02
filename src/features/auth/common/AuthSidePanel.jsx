import React from 'react';
import { useLanguage } from '../../../context/LanguageContext';

export const AuthSidePanel = ({ activeChar, charKey }) => {
  const { isRtl } = useLanguage();

  return (
    <div
      className="auth-split-side"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '40px 28px',
        textAlign: 'center',
      }}
    >
      <div
        key={charKey + '-head'}
        style={{
          position: 'relative',
          zIndex: 10,
          maxWidth: '300px',
          margin: '0 auto',
        }}
      >
        <div className="auth-role-badge" style={{ marginBottom: '14px' }}>
          <span>{activeChar.badge}</span>
        </div>
        <h2
          style={{
            fontSize: '24px',
            fontWeight: '900',
            color: 'var(--text-primary)',
            margin: '0 0 10px',
            lineHeight: 1.3,
            fontFamily: isRtl ? 'var(--font-arabic)' : 'var(--font-heading)',
          }}
        >
          {activeChar.title}
        </h2>
        <p
          style={{
            fontSize: '13.5px',
            color: 'var(--text-secondary)',
            lineHeight: 1.7,
            margin: 0,
          }}
        >
          {activeChar.quote}
        </p>
      </div>
    </div>
  );
};
