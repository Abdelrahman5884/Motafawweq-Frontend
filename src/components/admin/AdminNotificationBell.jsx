import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Bell,
  BellRing,
  BellOff,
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
import { useAdminNotifications } from '../../hooks/useAdminNotifications';
import {
  getAdminNotificationVisual,
  formatRelativeTime,
} from '../../constants/adminNotificationsMeta';

export const AdminNotificationBell = () => {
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
    hasActiveAlarm,
    isAlarmRinging,
    soundEnabled,
    toggleSound,
    stopAlarm,
    loadRecent,
    markRead,
    markAllRead,
    deleteNotification,
  } = useAdminNotifications();

  const [openPath, setOpenPath] = useState(null);
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'unread'
  const [busyMarkAll, setBusyMarkAll] = useState(false);
  const containerRef = useRef(null);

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
  const alarmActive = hasActiveAlarm || isAlarmRinging;

  const handleItemClick = (item) => {
    if (!item.isRead) {
      markRead(item.id);
    }
    if (item.isAlarm || item.priority === 'alarm') {
      stopAlarm({ acknowledgeOnServer: true });
    }
    closePopover();
    if (item.actionUrl && item.actionUrl.startsWith('/')) {
      navigate(item.actionUrl);
    } else {
      navigate('/admin/notifications');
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
            ? `إشعارات السوبر أدمن${unreadCount > 0 ? ` (${unreadCount} غير مقروء)` : ''}`
            : `Super Admin Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`
        }
        aria-expanded={effectiveOpen}
        aria-haspopup="dialog"
        title={
          alarmActive
            ? isAr
              ? 'منبه طلب اشتراك نشط!'
              : 'Active Subscription Alarm!'
            : isAr
            ? 'إشعارات السوبر أدمن'
            : 'Super Admin Notifications'
        }
        style={{
          position: 'relative',
          width: '36px',
          height: '36px',
          borderRadius: 'var(--radius-md)',
          border: alarmActive
            ? '1.5px solid #DC2626'
            : effectiveOpen
            ? '1.5px solid var(--primary)'
            : '1px solid var(--border-subtle)',
          backgroundColor: alarmActive
            ? 'rgba(220, 38, 38, 0.14)'
            : effectiveOpen
            ? 'var(--primary-surface)'
            : 'var(--bg-surface)',
          color: alarmActive
            ? '#DC2626'
            : effectiveOpen
            ? 'var(--primary)'
            : unreadCount > 0
            ? 'var(--text-primary)'
            : 'var(--text-secondary)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          transition: 'all 0.16s ease',
          boxShadow: alarmActive ? '0 0 0 3px rgba(220, 38, 38, 0.22)' : 'none',
        }}
      >
        {alarmActive ? (
          <BellRing size={17} strokeWidth={2.3} />
        ) : (
          <Bell size={16} strokeWidth={unreadCount > 0 ? 2.2 : 1.9} />
        )}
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
          aria-label={isAr ? 'مركز إشعارات السوبر أدمن' : 'Super Admin Notifications Center'}
          style={{
            position: 'absolute',
            top: 'calc(100% + 10px)',
            [isRtl ? 'left' : 'right']: 0,
            width: '404px',
            maxWidth: 'calc(100vw - 24px)',
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-medium)',
            borderRadius: '16px',
            boxShadow: '0 18px 48px rgba(15, 23, 42, 0.24)',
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
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                <span
                  style={{
                    fontSize: '15px',
                    fontWeight: '800',
                    color: 'var(--text-primary)',
                    fontFamily: 'var(--font-arabic)',
                  }}
                >
                  {isAr ? 'إشعارات السوبر أدمن' : 'Admin Alerts'}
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
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                {alarmActive && (
                  <button
                    type="button"
                    onClick={() => stopAlarm({ acknowledgeOnServer: true })}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      height: '28px',
                      padding: '0 9px',
                      borderRadius: '8px',
                      border: 'none',
                      backgroundColor: '#DC2626',
                      color: '#FFFFFF',
                      fontSize: '11px',
                      fontWeight: '800',
                      cursor: 'pointer',
                    }}
                  >
                    <BellOff size={12} />
                    <span>{isAr ? 'إيقاف المنبه' : 'Stop Alarm'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => toggleSound()}
                  title={
                    soundEnabled
                      ? isAr
                        ? 'كتم صوت الإشعارات والمنبه'
                        : 'Mute notification sounds & alarm'
                      : isAr
                      ? 'تفعيل صوت الإشعارات والمنبه'
                      : 'Enable notification sounds & alarm'
                  }
                  style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-subtle)',
                    backgroundColor: soundEnabled ? 'var(--primary-surface)' : 'var(--bg-subtle)',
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
                    navigate('/admin/notifications');
                  }}
                  title={isAr ? 'إعدادات الإشعارات والمنبه' : 'Notification & Alarm Settings'}
                  style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-subtle)',
                    backgroundColor: 'var(--bg-subtle)',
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

            {/* Filter tabs + Mark all read */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <div style={{ display: 'inline-flex', gap: '4px', padding: '3px', borderRadius: '10px', backgroundColor: 'var(--bg-subtle)' }}>
                {[
                  { key: 'all', label: isAr ? 'الكل' : 'All' },
                  {
                    key: 'unread',
                    label: isAr
                      ? `غير المقروء${unreadCount > 0 ? ` (${unreadCount})` : ''}`
                      : `Unread${unreadCount > 0 ? ` (${unreadCount})` : ''}`,
                  },
                ].map((tab) => {
                  const active = filterMode === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => handleSwitchFilter(tab.key)}
                      style={{
                        border: 'none',
                        borderRadius: '8px',
                        padding: '4px 10px',
                        fontSize: '12px',
                        fontWeight: active ? '800' : '600',
                        backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
                        color: active ? 'var(--primary)' : 'var(--text-secondary)',
                        cursor: 'pointer',
                        boxShadow: active ? '0 1px 4px rgba(15,23,42,0.08)' : 'none',
                      }}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllClick}
                  disabled={busyMarkAll}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    border: 'none',
                    background: 'none',
                    color: 'var(--primary)',
                    fontSize: '12px',
                    fontWeight: '700',
                    cursor: busyMarkAll ? 'wait' : 'pointer',
                    padding: '4px 6px',
                  }}
                >
                  <CheckCheck size={14} />
                  <span>{isAr ? 'قراءة الكل' : 'Mark all read'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Body List */}
          <div style={{ maxHeight: '390px', overflowY: 'auto' }}>
            {loadingRecent && visibleItems.length === 0 ? (
              <div style={{ padding: '28px 16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
                {isAr ? 'جاري تحميل الإشعارات...' : 'Loading notifications...'}
              </div>
            ) : recentError ? (
              <div style={{ padding: '24px 16px', textAlign: 'center' }}>
                <p style={{ margin: '0 0 10px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                  {isAr ? 'تعذّر تحميل الإشعارات حالياً.' : 'Unable to load notifications right now.'}
                </p>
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
                    backgroundColor: 'var(--bg-subtle)',
                    color: 'var(--text-primary)',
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
              <div style={{ padding: '32px 18px', textAlign: 'center', color: 'var(--text-muted)' }}>
                <Inbox size={28} style={{ margin: '0 auto 8px', opacity: 0.55 }} />
                <div style={{ fontSize: '13.5px', fontWeight: '700', color: 'var(--text-secondary)' }}>
                  {filterMode === 'unread'
                    ? isAr
                      ? 'لا توجد إشعارات غير مقروءة'
                      : 'All caught up!'
                    : isAr
                    ? 'لا توجد إشعارات حالياً'
                    : 'No notifications yet'}
                </div>
              </div>
            ) : (
              visibleItems.map((item) => {
                const visual = getAdminNotificationVisual(item.type);
                const Icon = visual.icon;
                const isItemAlarm = Boolean(item.isAlarm || item.priority === 'alarm');
                const title = isAr ? item.titleAr || item.titleEn : item.titleEn || item.titleAr;
                const body = isAr ? item.bodyAr || item.bodyEn : item.bodyEn || item.bodyAr;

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
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '11px',
                      padding: '12px 15px',
                      borderBottom: '1px solid var(--border-subtle)',
                      borderInlineStart: isItemAlarm && !item.isRead
                        ? '3px solid #DC2626'
                        : !item.isRead
                        ? '3px solid var(--primary)'
                        : '3px solid transparent',
                      backgroundColor: isItemAlarm && !item.isRead
                        ? 'rgba(220, 38, 38, 0.06)'
                        : !item.isRead
                        ? 'var(--primary-surface)'
                        : 'transparent',
                      cursor: 'pointer',
                      transition: 'background-color 0.14s ease',
                    }}
                  >
                    <div
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '11px',
                        backgroundColor: visual.bg,
                        color: visual.color,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        marginTop: '1px',
                      }}
                    >
                      <Icon size={17} />
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                        <div
                          style={{
                            fontSize: '13px',
                            fontWeight: item.isRead ? '700' : '800',
                            color: 'var(--text-primary)',
                            lineHeight: 1.35,
                          }}
                        >
                          {title}
                        </div>
                        <button
                          type="button"
                          onClick={(e) => handleDeleteItem(e, item.id)}
                          aria-label={isAr ? 'حذف الإشعار' : 'Delete notification'}
                          style={{
                            border: 'none',
                            background: 'none',
                            color: 'var(--text-muted)',
                            cursor: 'pointer',
                            padding: '2px',
                            flexShrink: 0,
                          }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                      <div
                        style={{
                          fontSize: '12px',
                          color: 'var(--text-secondary)',
                          lineHeight: 1.45,
                          marginTop: '3px',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                        }}
                      >
                        {body}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '5px', fontSize: '11px', color: 'var(--text-muted)' }}>
                        <span>{formatRelativeTime(item.createdAt, isAr)}</span>
                        {isItemAlarm && !item.isRead && (
                          <span style={{ color: '#DC2626', fontWeight: '800' }}>
                            • {isAr ? 'منبه اشتراك' : 'Alarm'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          <button
            type="button"
            onClick={() => {
              closePopover();
              navigate('/admin/notifications');
            }}
            style={{
              width: '100%',
              padding: '11px 16px',
              border: 'none',
              borderTop: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-subtle)',
              color: 'var(--primary)',
              fontSize: '13px',
              fontWeight: '800',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              cursor: 'pointer',
            }}
          >
            <span>{isAr ? 'عرض جميع إشعارات السوبر أدمن وإعدادات المنبه' : 'View All Admin Notifications & Alarm Settings'}</span>
            {isRtl ? <ArrowLeft size={14} /> : <ArrowRight size={14} />}
          </button>
        </div>
      )}
    </div>
  );
};
