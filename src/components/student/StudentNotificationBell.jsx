import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  Settings,
  Trash2,
  ArrowLeft,
  ArrowRight,
  Inbox,
  RefreshCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useStudentNotifications } from '../../hooks/useStudentNotifications';
import {
  getNotificationVisual,
  formatRelativeTime,
  cleanNotificationText,
} from '../../constants/studentNotificationsMeta';

export const StudentNotificationBell = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { lang, isRtl } = useLanguage();
  const isAr = lang === 'ar';

  const {
    isEnabled,
    isLiveConnected,
    unreadCount,
    recentItems,
    loadingRecent,
    recentError,
    soundEnabled,
    toggleSound,
    loadRecent,
    markRead,
    markAllRead,
    deleteNotification,
  } = useStudentNotifications();

  const [openPath, setOpenPath] = useState(null);
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'unread'
  const [busyMarkAll, setBusyMarkAll] = useState(false);
  const containerRef = useRef(null);

  // Automatically closes on route change via pure render derivation (React 19 safe)
  const effectiveOpen = openPath === location.pathname;

  const closePopover = useCallback(() => {
    setOpenPath(null);
  }, []);

  const handleToggle = useCallback(() => {
    setOpenPath((prev) => {
      const nextOpen = prev !== location.pathname;
      if (nextOpen) {
        loadRecent({ unreadOnly: filterMode === 'unread', perPage: 12 });
      }
      return nextOpen ? location.pathname : null;
    });
  }, [location.pathname, loadRecent, filterMode]);

  const handleSwitchFilter = useCallback(
    (mode) => {
      setFilterMode(mode);
      loadRecent({ unreadOnly: mode === 'unread', perPage: 12 });
    },
    [loadRecent]
  );

  // Outside click & Escape keyboard dismissal
  useEffect(() => {
    if (!effectiveOpen) return undefined;

    const handlePointerDown = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpenPath(null);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpenPath(null);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [effectiveOpen]);

  if (!isEnabled) return null;

  const badgeText = unreadCount > 99 ? '99+' : String(unreadCount);

  const handleItemClick = async (item) => {
    if (!item.isRead) {
      markRead(item.id);
    }
    closePopover();
    if (item.actionUrl && item.actionUrl.startsWith('/')) {
      navigate(item.actionUrl);
    } else {
      navigate('/student/notifications');
    }
  };

  const handleMarkAllClick = async () => {
    if (busyMarkAll || unreadCount === 0) return;
    setBusyMarkAll(true);
    try {
      await markAllRead();
      if (filterMode === 'unread') {
        loadRecent({ unreadOnly: true, perPage: 12 });
      }
    } finally {
      setBusyMarkAll(false);
    }
  };

  const handleDeleteItem = (e, uuid) => {
    e.stopPropagation();
    deleteNotification(uuid);
  };

  const visibleItems =
    filterMode === 'unread' ? recentItems.filter((item) => !item.isRead) : recentItems;

  return (
    <div ref={containerRef} style={{ position: 'relative', display: 'inline-flex' }}>
      <button
        type="button"
        onClick={handleToggle}
        aria-label={
          isAr
            ? `الإشعارات${unreadCount > 0 ? ` (${unreadCount} غير مقروء)` : ''}`
            : `Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`
        }
        aria-expanded={effectiveOpen}
        aria-haspopup="dialog"
        title={isAr ? 'الإشعارات' : 'Notifications'}
        style={{
          position: 'relative',
          width: '36px',
          height: '36px',
          borderRadius: 'var(--radius-md)',
          border: effectiveOpen
            ? '1.5px solid var(--primary)'
            : '1px solid var(--border-subtle)',
          backgroundColor: effectiveOpen ? 'var(--primary-surface)' : 'var(--bg-surface)',
          color: effectiveOpen
            ? 'var(--primary)'
            : unreadCount > 0
            ? 'var(--text-primary)'
            : 'var(--text-secondary)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          transition: 'all 0.16s ease',
        }}
      >
        <Bell size={16} strokeWidth={unreadCount > 0 ? 2.2 : 1.9} />
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            style={{
              position: 'absolute',
              top: '-5px',
              [isRtl ? 'left' : 'right']: '-5px',
              minWidth: '18px',
              height: '18px',
              padding: '0 4px',
              borderRadius: '999px',
              backgroundColor: '#DC2626',
              color: '#FFFFFF',
              fontSize: '10px',
              fontWeight: '800',
              lineHeight: '18px',
              textAlign: 'center',
              boxShadow: '0 0 0 2px var(--bg-surface)',
              letterSpacing: '-0.2px',
            }}
          >
            {badgeText}
          </span>
        )}
      </button>

      {effectiveOpen && (
        <div
          role="dialog"
          className="notif-bell-popover"
          aria-label={isAr ? 'مركز الإشعارات' : 'Notifications Center'}
          style={{
            position: 'absolute',
            top: 'calc(100% + 10px)',
            [isRtl ? 'left' : 'right']: 0,
            width: '390px',
            maxWidth: 'calc(100vw - 24px)',
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-medium)',
            borderRadius: '16px',
            boxShadow: '0 18px 48px rgba(15, 23, 42, 0.22)',
            zIndex: 1200,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {/* Header */}
          <div
            style={{
              padding: '14px 16px 12px',
              borderBottom: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span
                  style={{
                    fontSize: '15px',
                    fontWeight: '800',
                    color: 'var(--text-primary)',
                    fontFamily: 'var(--font-arabic)',
                  }}
                >
                  {isAr ? 'الإشعارات' : 'Notifications'}
                </span>
                {isLiveConnected && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      fontSize: '10px',
                      fontWeight: '800',
                      padding: '2px 7px',
                      borderRadius: '999px',
                      backgroundColor: 'rgba(16, 185, 129, 0.14)',
                      color: '#059669',
                    }}
                  >
                    <span
                      style={{
                        width: '6px',
                        height: '6px',
                        borderRadius: '50%',
                        backgroundColor: '#10B981',
                      }}
                    />
                    {isAr ? 'مباشر' : 'Live'}
                  </span>
                )}
                {unreadCount > 0 && (
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: '800',
                      padding: '2px 8px',
                      borderRadius: '999px',
                      backgroundColor: 'var(--primary-surface)',
                      color: 'var(--primary)',
                    }}
                  >
                    {isAr ? `${unreadCount} جديد` : `${unreadCount} new`}
                  </span>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllClick}
                    disabled={busyMarkAll}
                    title={isAr ? 'تحديد الكل كمقروء' : 'Mark all as read'}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '5px 9px',
                      borderRadius: '8px',
                      border: '1px solid var(--border-subtle)',
                      backgroundColor: 'var(--bg-subtle)',
                      color: 'var(--primary)',
                      fontSize: '11.5px',
                      fontWeight: '700',
                      cursor: busyMarkAll ? 'wait' : 'pointer',
                      fontFamily: 'var(--font-arabic)',
                    }}
                  >
                    <CheckCheck size={14} />
                    <span>{isAr ? 'قراءة الكل' : 'Read all'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => toggleSound()}
                  title={
                    soundEnabled
                      ? isAr
                        ? 'كتم صوت الإشعارات'
                        : 'Mute notification sound'
                      : isAr
                      ? 'تفعيل صوت الإشعارات'
                      : 'Enable notification sound'
                  }
                  aria-label={
                    soundEnabled
                      ? isAr
                        ? 'كتم صوت الإشعارات'
                        : 'Mute notification sound'
                      : isAr
                      ? 'تفعيل صوت الإشعارات'
                      : 'Enable notification sound'
                  }
                  style={{
                    width: '30px',
                    height: '30px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-subtle)',
                    backgroundColor: soundEnabled ? 'var(--primary-surface)' : 'transparent',
                    color: soundEnabled ? 'var(--primary)' : 'var(--text-muted)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                  }}
                >
                  {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    closePopover();
                    navigate('/student/settings?tab=notifications');
                  }}
                  title={isAr ? 'إعدادات الإشعارات' : 'Notification preferences'}
                  aria-label={isAr ? 'إعدادات الإشعارات' : 'Notification preferences'}
                  style={{
                    width: '30px',
                    height: '30px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-subtle)',
                    backgroundColor: 'transparent',
                    color: 'var(--text-secondary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <Settings size={14} />
                </button>
              </div>
            </div>

            {/* Filter Toggle (All / Unread) */}
            <div
              style={{
                display: 'inline-flex',
                backgroundColor: 'var(--bg-subtle)',
                padding: '3px',
                borderRadius: '10px',
                alignSelf: 'flex-start',
                gap: '3px',
              }}
            >
              {[
                { key: 'all', label: isAr ? 'الكل' : 'All' },
                { key: 'unread', label: isAr ? 'غير مقروء' : 'Unread' },
              ].map((tab) => {
                const active = filterMode === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => handleSwitchFilter(tab.key)}
                    style={{
                      padding: '4px 12px',
                      borderRadius: '7px',
                      border: 'none',
                      backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
                      color: active ? 'var(--primary)' : 'var(--text-secondary)',
                      fontSize: '12px',
                      fontWeight: active ? '700' : '600',
                      cursor: 'pointer',
                      boxShadow: active ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                      fontFamily: 'var(--font-arabic)',
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Body */}
          <div
            style={{
              maxHeight: '410px',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {loadingRecent && visibleItems.length === 0 ? (
              <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    style={{
                      height: '64px',
                      borderRadius: '12px',
                      backgroundColor: 'var(--bg-subtle)',
                      opacity: 0.75,
                    }}
                  />
                ))}
              </div>
            ) : recentError ? (
              <div
                style={{
                  padding: '28px 20px',
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '10px',
                }}
              >
                <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                  {isAr ? 'تعذر تحميل الإشعارات مؤقتاً.' : 'Could not load notifications right now.'}
                </span>
                <button
                  type="button"
                  onClick={() => loadRecent({ unreadOnly: filterMode === 'unread', perPage: 12 })}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '6px 12px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-medium)',
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--primary)',
                    fontSize: '12px',
                    fontWeight: '700',
                    cursor: 'pointer',
                  }}
                >
                  <RefreshCw size={13} />
                  <span>{isAr ? 'إعادة المحاولة' : 'Retry'}</span>
                </button>
              </div>
            ) : visibleItems.length === 0 ? (
              <div
                style={{
                  padding: '38px 20px',
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <div
                  style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '12px',
                    backgroundColor: 'var(--bg-subtle)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--text-muted)',
                  }}
                >
                  <Inbox size={20} />
                </div>
                <div style={{ fontSize: '13.5px', fontWeight: '700', color: 'var(--text-primary)' }}>
                  {filterMode === 'unread'
                    ? isAr
                      ? 'لا توجد إشعارات غير مقروءة'
                      : 'All caught up!'
                    : isAr
                    ? 'لا توجد إشعارات بعد'
                    : 'No notifications yet'}
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  {isAr
                    ? 'ستصلك هنا تنبيهات حصصك، امتحاناتك، واجباتك، ودورياتك فور حدوثها.'
                    : 'Alerts for lessons, exams, homeworks, and leagues will appear here.'}
                </div>
              </div>
            ) : (
              visibleItems.map((item) => {
                const visual = getNotificationVisual(item);
                const IconComp = visual.Icon;
                const title = cleanNotificationText(isAr ? item.titleAr : item.titleEn || item.titleAr);
                const body = cleanNotificationText(isAr ? item.bodyAr : item.bodyEn || item.bodyAr);
                const isUrgent = item.priority === 'urgent';

                return (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => handleItemClick(item)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleItemClick(item);
                      }
                    }}
                    style={{
                      padding: '12px 14px',
                      borderBottom: '1px solid var(--border-subtle)',
                      backgroundColor: item.isRead
                        ? 'transparent'
                        : 'var(--primary-surface)',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '11px',
                      cursor: 'pointer',
                      transition: 'background-color 0.14s ease',
                      position: 'relative',
                    }}
                  >
                    {/* Icon Tile */}
                    <div
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '10px',
                        backgroundColor: visual.softBg,
                        color: visual.color,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        marginTop: '2px',
                      }}
                    >
                      <IconComp size={17} />
                    </div>

                    {/* Content */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '6px',
                          marginBottom: '3px',
                        }}
                      >
                        <span
                          style={{
                            fontSize: '13px',
                            fontWeight: item.isRead ? '600' : '800',
                            color: 'var(--text-primary)',
                            lineHeight: 1.35,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {title}
                        </span>
                        {!item.isRead && (
                          <span
                            aria-hidden="true"
                            style={{
                              width: '8px',
                              height: '8px',
                              borderRadius: '50%',
                              backgroundColor: isUrgent ? '#DC2626' : 'var(--primary)',
                              flexShrink: 0,
                            }}
                          />
                        )}
                      </div>

                      <p
                        style={{
                          margin: 0,
                          fontSize: '12px',
                          color: 'var(--text-secondary)',
                          lineHeight: 1.45,
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                        }}
                      >
                        {body}
                      </p>

                      <div
                        style={{
                          marginTop: '6px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '8px',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                          {isUrgent && (
                            <span
                              style={{
                                fontSize: '10px',
                                fontWeight: '800',
                                padding: '1px 6px',
                                borderRadius: '999px',
                                backgroundColor: 'rgba(220, 38, 38, 0.14)',
                                color: '#DC2626',
                              }}
                            >
                              {isAr ? 'عاجل' : 'Urgent'}
                            </span>
                          )}
                          <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '600' }}>
                            {formatRelativeTime(item.createdAt, lang)}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => handleDeleteItem(e, item.id)}
                          title={isAr ? 'حذف الإشعار' : 'Delete notification'}
                          aria-label={isAr ? 'حذف الإشعار' : 'Delete notification'}
                          style={{
                            border: 'none',
                            background: 'transparent',
                            color: 'var(--text-muted)',
                            padding: '3px',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div
            style={{
              padding: '10px 14px',
              borderTop: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-subtle)',
            }}
          >
            <button
              type="button"
              onClick={() => {
                closePopover();
                navigate('/student/notifications');
              }}
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: '10px',
                border: '1px solid var(--border-medium)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--primary)',
                fontSize: '12.5px',
                fontWeight: '700',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                fontFamily: 'var(--font-arabic)',
              }}
            >
              <span>{isAr ? 'عرض جميع الإشعارات' : 'View All Notifications'}</span>
              {isRtl ? <ArrowLeft size={14} /> : <ArrowRight size={14} />}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentNotificationBell;
