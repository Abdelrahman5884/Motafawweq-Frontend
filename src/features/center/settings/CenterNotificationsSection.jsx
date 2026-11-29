import React, { useEffect, useState } from 'react';
import { Bell, Lock, CheckCircle2, AlertCircle, Volume2, VolumeX, Play } from 'lucide-react';
import { useCenterNotifications } from '../../../hooks/useCenterNotifications';
import { CENTER_NOTIFICATION_CATEGORIES } from '../../../constants/centerNotificationsMeta';
import { SCard, SButton, SSkeleton } from '../../../components/student/ui';

const PREFERENCE_CATEGORIES = CENTER_NOTIFICATION_CATEGORIES.filter((cat) => cat.key !== 'all');

export const CenterNotificationsSection = ({ lang = 'ar' }) => {
  const isAr = lang === 'ar';
  const {
    preferences,
    preferencesLoaded,
    soundEnabled,
    toggleSound,
    playTestSound,
    loadPreferences,
    updatePreferences,
  } = useCenterNotifications();

  const [savingKey, setSavingKey] = useState(null);
  const [statusNote, setStatusNote] = useState(null);

  useEffect(() => {
    if (!preferencesLoaded) {
      loadPreferences();
    }
  }, [preferencesLoaded, loadPreferences]);

  const handleToggle = async (categoryKey) => {
    if (categoryKey === 'system' || savingKey === categoryKey) return;
    const nextValue = !preferences[categoryKey];
    setSavingKey(categoryKey);
    setStatusNote(null);

    try {
      await updatePreferences({ [categoryKey]: nextValue });
      setStatusNote({
        type: 'success',
        text: isAr ? 'تم حفظ تفضيل الإشعارات بنجاح.' : 'Notification preference saved.',
      });
    } catch {
      setStatusNote({
        type: 'error',
        text: isAr ? 'تعذر حفظ التعديل، يرجى المحاولة مجدداً.' : 'Could not save preference. Please retry.',
      });
    } finally {
      setSavingKey(null);
    }
  };

  if (!preferencesLoaded) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <SSkeleton height={90} radius={14} />
        <SSkeleton height={300} radius={14} />
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {statusNote && (
        <div
          role={statusNote.type === 'error' ? 'alert' : 'status'}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '11px 16px',
            borderRadius: 'var(--radius-md)',
            backgroundColor:
              statusNote.type === 'success' ? 'var(--success-light)' : 'var(--error-light)',
            color:
              statusNote.type === 'success' ? 'var(--success)' : 'var(--danger, #DC2626)',
            fontSize: '13px',
            fontWeight: '700',
          }}
        >
          {statusNote.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{statusNote.text}</span>
        </div>
      )}

      {/* Notification Sound Card */}
      <SCard padding={18}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '14px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '11px',
                backgroundColor: soundEnabled ? 'var(--primary-surface)' : 'var(--bg-subtle)',
                color: soundEnabled ? 'var(--primary)' : 'var(--text-muted)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              {soundEnabled ? <Volume2 size={19} /> : <VolumeX size={19} />}
            </div>
            <div>
              <h3
                style={{
                  margin: 0,
                  fontSize: '15px',
                  fontWeight: '800',
                  color: 'var(--text-primary)',
                  fontFamily: 'var(--font-arabic)',
                }}
              >
                {isAr ? 'صوت التنبيهات اللحظية للسنتر' : 'Realtime Center Alert Sound'}
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                {isAr
                  ? 'نغمة هادئة للإشعارات العادية ونغمة ثلاثية فورية للتنبيهات العاجلة (المدفوعات، الغياب، المعلمين، وأولياء الأمور).'
                  : 'Soft chime for standard alerts and a distinct 3-tone chime for urgent center alerts.'}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <SButton
              variant="ghost"
              size="sm"
              icon={<Play size={13} />}
              onClick={() => playTestSound('normal')}
            >
              {isAr ? 'تجربة العادي' : 'Test Normal'}
            </SButton>

            <SButton
              variant="ghost"
              size="sm"
              icon={<Play size={13} />}
              onClick={() => playTestSound('urgent')}
            >
              {isAr ? 'تجربة العاجل' : 'Test Urgent'}
            </SButton>

            <button
              type="button"
              role="switch"
              aria-checked={soundEnabled}
              aria-label={isAr ? 'تفعيل صوت الإشعارات' : 'Enable notification sound'}
              onClick={() => toggleSound()}
              style={{
                position: 'relative',
                width: '44px',
                height: '24px',
                borderRadius: '999px',
                border: 'none',
                backgroundColor: soundEnabled ? 'var(--primary)' : 'var(--border-medium)',
                cursor: 'pointer',
                flexShrink: 0,
                transition: 'background-color 0.18s ease',
                padding: 0,
              }}
            >
              <span
                style={{
                  position: 'absolute',
                  top: '3px',
                  left: soundEnabled ? '23px' : '3px',
                  width: '18px',
                  height: '18px',
                  borderRadius: '50%',
                  backgroundColor: '#FFFFFF',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                  transition: 'left 0.18s ease',
                }}
              />
            </button>
          </div>
        </div>
      </SCard>

      {/* Category Preferences Card */}
      <SCard padding={20}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '11px',
              backgroundColor: 'var(--primary-surface)',
              color: 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Bell size={19} />
          </div>
          <div>
            <h3
              style={{
                margin: 0,
                fontSize: '15.5px',
                fontWeight: '800',
                color: 'var(--text-primary)',
                fontFamily: 'var(--font-arabic)',
              }}
            >
              {isAr ? 'تخصيص تنبيهات إدارة السنتر' : 'Customize Center Notifications'}
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: 'var(--text-secondary)' }}>
              {isAr
                ? 'تحكم في الأقسام التي ترغب باستلام إشعاراتها المباشرة — تُحفظ التعديلات تلقائياً.'
                : 'Choose which notification categories your center receives live — changes save instantly.'}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {PREFERENCE_CATEGORIES.map((cat) => {
            const CatIcon = cat.icon;
            const isLocked = !cat.mutable;
            const enabled = isLocked ? true : Boolean(preferences[cat.key]);
            const isBusy = savingKey === cat.key;

            return (
              <div
                key={cat.key}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '14px',
                  padding: '13px 15px',
                  borderRadius: '12px',
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: 'var(--bg-subtle)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', minWidth: 0 }}>
                  <div
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '10px',
                      backgroundColor: cat.softBg,
                      color: cat.color,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <CatIcon size={17} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <span
                        style={{
                          fontSize: '13.5px',
                          fontWeight: '800',
                          color: 'var(--text-primary)',
                        }}
                      >
                        {isAr ? cat.labelAr : cat.labelEn}
                      </span>
                      {isLocked && (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '3px',
                            fontSize: '10.5px',
                            fontWeight: '800',
                            padding: '2px 7px',
                            borderRadius: '999px',
                            backgroundColor: 'rgba(220, 38, 38, 0.10)',
                            color: '#DC2626',
                          }}
                        >
                          <Lock size={10} />
                          {isAr ? 'مفعّل دائماً للأمان' : 'Always On'}
                        </span>
                      )}
                    </div>
                    <p
                      style={{
                        margin: '3px 0 0',
                        fontSize: '12px',
                        lineHeight: 1.55,
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {isAr ? cat.descAr : cat.descEn}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  aria-label={isAr ? cat.labelAr : cat.labelEn}
                  disabled={isLocked || isBusy}
                  onClick={() => handleToggle(cat.key)}
                  style={{
                    position: 'relative',
                    width: '44px',
                    height: '24px',
                    borderRadius: '999px',
                    border: 'none',
                    backgroundColor: enabled ? 'var(--primary)' : 'var(--border-medium)',
                    opacity: isLocked ? 0.65 : isBusy ? 0.5 : 1,
                    cursor: isLocked || isBusy ? 'not-allowed' : 'pointer',
                    flexShrink: 0,
                    transition: 'background-color 0.18s ease',
                    padding: 0,
                  }}
                >
                  <span
                    style={{
                      position: 'absolute',
                      top: '3px',
                      left: enabled ? '23px' : '3px',
                      width: '18px',
                      height: '18px',
                      borderRadius: '50%',
                      backgroundColor: '#FFFFFF',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                      transition: 'left 0.18s ease',
                    }}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </SCard>
    </div>
  );
};

export default CenterNotificationsSection;
