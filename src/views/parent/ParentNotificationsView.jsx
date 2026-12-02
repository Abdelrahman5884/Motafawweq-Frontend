import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  Trash2,
  Settings,
  RefreshCw,
  Check,
  ExternalLink,
  Filter,
  Inbox,
  Volume2,
  VolumeX,
  Lock,
  Play,
  Users,
  User,
} from 'lucide-react';
import { parentApi } from '../../services/parentApi';
import { useLanguage } from '../../context/LanguageContext';
import { useParentNotifications } from '../../hooks/useParentNotifications';
import {
  PARENT_NOTIFICATION_CATEGORIES,
  getParentNotificationVisual,
  formatRelativeTime,
} from '../../constants/parentNotificationsMeta';
import { SPage, SPageHeader, SCard, SButton, SSkeleton } from '../../components/student/ui';

export const ParentNotificationsView = () => {
  const navigate = useNavigate();
  const { lang, isRtl } = useLanguage();
  const isAr = lang === 'ar';

  const {
    isLiveConnected,
    liveRevision,
    soundEnabled,
    preferences,
    toggleSound,
    playTestSound,
    markRead: contextMarkRead,
    markAllRead: contextMarkAllRead,
    deleteNotification: contextDelete,
    clearRead: contextClearRead,
    loadPreferences,
    updatePreferences,
    syncUnreadMeta,
  } = useParentNotifications();

  const [activeCategory, setActiveCategory] = useState('all');
  const [activeChildId, setActiveChildId] = useState(null);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [showPrefs, setShowPrefs] = useState(false);
  const [items, setItems] = useState([]);
  const [linkedChildren, setLinkedChildren] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadByCategory, setUnreadByCategory] = useState({});
  const [pagination, setPagination] = useState({
    currentPage: 1,
    lastPage: 1,
    total: 0,
    hasMore: false,
  });
  const [reloadNonce, setReloadNonce] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [busyAction, setBusyAction] = useState(false);
  const [savingPrefKey, setSavingPrefKey] = useState(null);

  const reqSeqRef = useRef(0);

  useEffect(() => {
    loadPreferences();
  }, [loadPreferences]);

  const applyListResponse = useCallback(
    (data, { page = 1, append = false } = {}) => {
      const nextItems = Array.isArray(data?.items) ? data.items : [];
      setItems((prev) => (append ? [...prev, ...nextItems] : nextItems));
      const nextUnread = Number(data?.unreadCount ?? 0);
      const nextByCat = data?.unreadByCategory || {};
      const nextChildren = Array.isArray(data?.linkedChildren) ? data.linkedChildren : [];
      setUnreadCount(nextUnread);
      setUnreadByCategory(nextByCat);
      setLinkedChildren(nextChildren);
      setActiveChildId((prevId) =>
        prevId && !nextChildren.some((c) => String(c.id) === String(prevId)) ? null : prevId
      );
      setPagination(
        data?.pagination || {
          currentPage: page,
          lastPage: page,
          total: nextItems.length,
          hasMore: false,
        }
      );
      syncUnreadMeta(nextUnread, nextByCat, nextChildren);
      setError(null);
    },
    [syncUnreadMeta]
  );

  // Refreshes on filter changes AND live realtime updates
  useEffect(() => {
    let cancelled = false;
    const seq = ++reqSeqRef.current;

    parentApi.notifications
      .list({
        category: activeCategory,
        studentId: activeChildId,
        unreadOnly,
        page: 1,
        perPage: 20,
      })
      .then((res) => {
        if (cancelled || seq !== reqSeqRef.current) return;
        applyListResponse(res?.data || {}, { page: 1, append: false });
      })
      .catch((err) => {
        if (cancelled || seq !== reqSeqRef.current) return;
        setError(err?.message || 'FETCH_ERROR');
      })
      .finally(() => {
        if (!cancelled && seq === reqSeqRef.current) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeCategory, activeChildId, unreadOnly, reloadNonce, liveRevision, applyListResponse]);

  const handleSelectCategory = useCallback((catKey) => {
    setActiveCategory((prev) => {
      if (prev === catKey) return prev;
      setLoading(true);
      setError(null);
      return catKey;
    });
  }, []);

  const handleSelectChild = useCallback((childId) => {
    setActiveChildId((prev) => {
      if (prev === childId) return prev;
      setLoading(true);
      setError(null);
      return childId;
    });
  }, []);

  const handleToggleUnreadOnly = useCallback(() => {
    setLoading(true);
    setError(null);
    setUnreadOnly((prev) => !prev);
  }, []);

  const handleReload = useCallback(() => {
    setLoading(true);
    setError(null);
    setReloadNonce((n) => n + 1);
  }, []);

  const handleLoadMore = useCallback(async () => {
    if (loadingMore || !pagination.hasMore) return;
    const nextPage = pagination.currentPage + 1;
    const seq = ++reqSeqRef.current;
    setLoadingMore(true);

    try {
      const res = await parentApi.notifications.list({
        category: activeCategory,
        studentId: activeChildId,
        unreadOnly,
        page: nextPage,
        perPage: 20,
      });
      if (seq !== reqSeqRef.current) return;
      applyListResponse(res?.data || {}, { page: nextPage, append: true });
    } catch (err) {
      if (seq !== reqSeqRef.current) return;
      setError(err?.message || 'FETCH_ERROR');
    } finally {
      if (seq === reqSeqRef.current) {
        setLoadingMore(false);
      }
    }
  }, [activeCategory, activeChildId, unreadOnly, pagination, loadingMore, applyListResponse]);

  const handleOpenItem = (item) => {
    if (!item.isRead) {
      setItems((prev) =>
        prev.map((row) =>
          row.id === item.id ? { ...row, isRead: true, readAt: new Date().toISOString() } : row
        )
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      setUnreadByCategory((prev) => ({
        ...prev,
        [item.category]: Math.max(0, Number(prev[item.category] || 0) - 1),
      }));
      contextMarkRead(item.id);
    }

    if (item.actionUrl && item.actionUrl.startsWith('/')) {
      navigate(item.actionUrl);
    }
  };

  const handleMarkSingleRead = (e, item) => {
    e.stopPropagation();
    if (item.isRead) return;
    setItems((prev) =>
      prev.map((row) =>
        row.id === item.id ? { ...row, isRead: true, readAt: new Date().toISOString() } : row
      )
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
    setUnreadByCategory((prev) => ({
      ...prev,
      [item.category]: Math.max(0, Number(prev[item.category] || 0) - 1),
    }));
    contextMarkRead(item.id);
  };

  const handleDelete = (e, item) => {
    e.stopPropagation();
    setItems((prev) => prev.filter((row) => row.id !== item.id));
    if (!item.isRead) {
      setUnreadCount((prev) => Math.max(0, prev - 1));
      setUnreadByCategory((prev) => ({
        ...prev,
        [item.category]: Math.max(0, Number(prev[item.category] || 0) - 1),
      }));
    }
    contextDelete(item.id);
  };

  const handleMarkAllRead = async () => {
    if (busyAction || unreadCount === 0) return;
    setBusyAction(true);
    try {
      const targetCat = activeCategory === 'all' ? null : activeCategory;
      await contextMarkAllRead(targetCat, activeChildId);
      setReloadNonce((n) => n + 1);
    } finally {
      setBusyAction(false);
    }
  };

  const handleClearRead = async () => {
    if (busyAction) return;
    setBusyAction(true);
    try {
      await contextClearRead();
      setReloadNonce((n) => n + 1);
    } finally {
      setBusyAction(false);
    }
  };

  const handleToggleCategoryPref = async (catKey) => {
    if (catKey === 'system' || savingPrefKey) return;
    setSavingPrefKey(catKey);
    try {
      await updatePreferences({ [catKey]: !preferences[catKey] });
    } catch {
      // Context rolls back on failure
    } finally {
      setSavingPrefKey(null);
    }
  };

  return (
    <SPage>
      <SPageHeader
        title={isAr ? 'مركز إشعارات ولي الأمر المباشر' : 'Parent Real-Time Notifications'}
        subtitle={
          isAr
            ? 'تنبيهات لحظية لحضور وغياب أبنائك في السنتر، درجات الامتحانات والواجبات، الشهادات، والمصروفات.'
            : 'Real-time updates for your children’s center attendance, exams, homework, certificates, and tuition.'
        }
        badge={
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {isLiveConnected && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '4px 10px',
                  borderRadius: '999px',
                  fontSize: '12px',
                  fontWeight: '800',
                  backgroundColor: 'rgba(16, 185, 129, 0.14)',
                  color: '#059669',
                }}
              >
                <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#10B981' }} />
                {isAr ? 'متصل مباشر' : 'Live Sync'}
              </span>
            )}
            {unreadCount > 0 && (
              <span
                style={{
                  padding: '4px 10px',
                  borderRadius: '999px',
                  fontSize: '12px',
                  fontWeight: '800',
                  backgroundColor: 'rgba(220, 38, 38, 0.12)',
                  color: '#DC2626',
                }}
              >
                {isAr ? `${unreadCount} غير مقروء` : `${unreadCount} unread`}
              </span>
            )}
          </div>
        }
        actions={
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <SButton
              variant={showPrefs ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setShowPrefs((v) => !v)}
            >
              <Settings size={15} />
              <span>{isAr ? 'الصوت والتفضيلات' : 'Sound & Preferences'}</span>
            </SButton>
          </div>
        }
      />

      {/* Sound & Category Preferences Panel */}
      {showPrefs && (
        <SCard style={{ marginBottom: '18px', padding: '18px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                {soundEnabled ? <Volume2 size={18} color="var(--primary)" /> : <VolumeX size={18} color="var(--text-muted)" />}
                <div>
                  <h3 style={{ margin: 0, fontSize: '15px', fontWeight: '800', color: 'var(--text-primary)' }}>
                    {isAr ? 'أصوات وتفضيلات إشعارات ولي الأمر' : 'Parent Audio & Alert Preferences'}
                  </h3>
                  <p style={{ margin: '3px 0 0', fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                    {isAr
                      ? 'تحكم في تشغيل صوت التنبيه الفوري والتصنيفات التي تصلك عن أبنائك.'
                      : 'Control live notification chimes and alert categories for your children.'}
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <SButton variant={soundEnabled ? 'primary' : 'secondary'} size="sm" onClick={() => toggleSound()}>
                  {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
                  <span>{soundEnabled ? (isAr ? 'الصوت مفعّل' : 'Sound ON') : isAr ? 'الصوت مكتوم' : 'Sound Muted'}</span>
                </SButton>
                <SButton variant="secondary" size="sm" onClick={() => playTestSound('normal')}>
                  <Play size={13} />
                  <span>{isAr ? 'تجربة العادي' : 'Test Normal'}</span>
                </SButton>
                <SButton variant="secondary" size="sm" onClick={() => playTestSound('urgent')}>
                  <Play size={13} />
                  <span>{isAr ? 'تجربة العاجل' : 'Test Urgent'}</span>
                </SButton>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '10px' }}>
              {PARENT_NOTIFICATION_CATEGORIES.filter((c) => c.key !== 'all').map((cat) => {
                const enabled = cat.locked ? true : Boolean(preferences[cat.key]);
                return (
                  <div
                    key={cat.key}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                      padding: '10px 12px',
                      borderRadius: '10px',
                      border: '1px solid var(--border-subtle)',
                      backgroundColor: 'var(--bg-surface)',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <span>{isAr ? cat.ar : cat.en}</span>
                        {cat.locked && <Lock size={12} color="var(--text-muted)" />}
                      </div>
                      <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
                        {isAr ? cat.descAr : cat.descEn}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={cat.locked || savingPrefKey === cat.key}
                      onClick={() => handleToggleCategoryPref(cat.key)}
                      style={{
                        border: 'none',
                        borderRadius: '999px',
                        padding: '4px 10px',
                        fontSize: '11.5px',
                        fontWeight: '800',
                        cursor: cat.locked ? 'not-allowed' : 'pointer',
                        backgroundColor: enabled ? 'rgba(16, 185, 129, 0.16)' : 'var(--bg-subtle)',
                        color: enabled ? '#059669' : 'var(--text-muted)',
                        flexShrink: 0,
                      }}
                    >
                      {cat.locked
                        ? isAr
                          ? 'إلزامي'
                          : 'Locked'
                        : enabled
                        ? isAr
                          ? 'مفعّل'
                          : 'On'
                        : isAr
                        ? 'مكتوم'
                        : 'Muted'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </SCard>
      )}

      {/* Multi-Child Filter Strip (appears when 2+ children linked) */}
      {linkedChildren.length > 1 && (
        <SCard style={{ marginBottom: '12px', padding: '10px 14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '12.5px', fontWeight: '800', color: 'var(--text-secondary)' }}>
              <Users size={14} color="var(--primary)" />
              {isAr ? 'تصفية حسب الابن:' : 'Filter by Child:'}
            </span>
            <button
              type="button"
              onClick={() => handleSelectChild(null)}
              style={{
                padding: '5px 12px',
                borderRadius: '999px',
                border: activeChildId === null ? '1.5px solid var(--primary)' : '1px solid var(--border-subtle)',
                backgroundColor: activeChildId === null ? 'var(--primary-surface)' : 'var(--bg-surface)',
                color: activeChildId === null ? 'var(--primary)' : 'var(--text-secondary)',
                fontSize: '12px',
                fontWeight: '800',
                cursor: 'pointer',
              }}
            >
              {isAr ? 'جميع الأبناء' : 'All Children'}
            </button>
            {linkedChildren.map((child) => {
              const selected = activeChildId === child.id;
              return (
                <button
                  key={child.id}
                  type="button"
                  onClick={() => handleSelectChild(child.id)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '5px 12px',
                    borderRadius: '999px',
                    border: selected ? '1.5px solid var(--primary)' : '1px solid var(--border-subtle)',
                    backgroundColor: selected ? 'var(--primary-surface)' : 'var(--bg-surface)',
                    color: selected ? 'var(--primary)' : 'var(--text-secondary)',
                    fontSize: '12px',
                    fontWeight: '700',
                    cursor: 'pointer',
                  }}
                >
                  <User size={12} />
                  <span>{child.name}</span>
                </button>
              );
            })}
          </div>
        </SCard>
      )}

      {/* Category Filter Tabs & Bulk Actions */}
      <SCard style={{ marginBottom: '16px', padding: '14px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            {PARENT_NOTIFICATION_CATEGORIES.map((cat) => {
              const active = activeCategory === cat.key;
              const catUnread =
                cat.key === 'all' ? unreadCount : Number(unreadByCategory?.[cat.key] || 0);
              return (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => handleSelectCategory(cat.key)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '7px 12px',
                    borderRadius: '10px',
                    border: active ? '1.5px solid var(--primary)' : '1px solid var(--border-subtle)',
                    backgroundColor: active ? 'var(--primary-surface)' : 'var(--bg-surface)',
                    color: active ? 'var(--primary)' : 'var(--text-secondary)',
                    fontSize: '12.5px',
                    fontWeight: active ? '800' : '700',
                    cursor: 'pointer',
                  }}
                >
                  <span>{isAr ? cat.ar : cat.en}</span>
                  {catUnread > 0 && (
                    <span
                      style={{
                        minWidth: '18px',
                        height: '18px',
                        padding: '0 5px',
                        borderRadius: '999px',
                        backgroundColor: 'var(--primary)',
                        color: '#FFFFFF',
                        fontSize: '10.5px',
                        fontWeight: '800',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {catUnread}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={handleToggleUnreadOnly}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '6px 11px',
                borderRadius: '9px',
                border: unreadOnly ? '1.5px solid var(--primary)' : '1px solid var(--border-subtle)',
                backgroundColor: unreadOnly ? 'var(--primary-surface)' : 'var(--bg-subtle)',
                color: unreadOnly ? 'var(--primary)' : 'var(--text-secondary)',
                fontSize: '12px',
                fontWeight: '700',
                cursor: 'pointer',
              }}
            >
              <Filter size={13} />
              <span>{isAr ? 'غير المقروء فقط' : 'Unread only'}</span>
            </button>

            <SButton
              variant="secondary"
              size="sm"
              onClick={handleMarkAllRead}
              disabled={busyAction || unreadCount === 0}
            >
              <CheckCheck size={14} />
              <span>{isAr ? 'تحديد الكل كمقروء' : 'Mark all read'}</span>
            </SButton>

            <SButton variant="ghost" size="sm" onClick={handleClearRead} disabled={busyAction}>
              <Trash2 size={14} />
              <span>{isAr ? 'مسح المقروء' : 'Clear read'}</span>
            </SButton>
          </div>
        </div>
      </SCard>

      {/* Notifications List */}
      <SCard style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {[1, 2, 3, 4].map((i) => (
              <SSkeleton key={i} height="74px" />
            ))}
          </div>
        ) : error ? (
          <div style={{ padding: '36px 20px', textAlign: 'center' }}>
            <p style={{ margin: '0 0 12px', color: 'var(--text-secondary)', fontSize: '14px' }}>
              {isAr ? 'حدث خطأ أثناء تحميل الإشعارات.' : 'Failed to load notifications.'}
            </p>
            <SButton variant="primary" size="sm" onClick={handleReload}>
              <RefreshCw size={14} />
              <span>{isAr ? 'إعادة المحاولة' : 'Try Again'}</span>
            </SButton>
          </div>
        ) : items.length === 0 ? (
          <div style={{ padding: '54px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
            <Inbox size={38} style={{ margin: '0 auto 10px', opacity: 0.45 }} />
            <div style={{ fontSize: '15px', fontWeight: '800', color: 'var(--text-secondary)' }}>
              {unreadOnly
                ? isAr
                  ? 'لا توجد إشعارات غير مقروءة في هذا التصنيف'
                  : 'No unread notifications in this filter'
                : isAr
                ? 'لا توجد إشعارات حالياً — ستصلك التنبيهات لحظياً فور حدوث أي نشاط لأبنائك'
                : 'No notifications yet — alerts will appear here in real time'}
            </div>
          </div>
        ) : (
          <div>
            {items.map((item) => {
              const visual = getParentNotificationVisual(item);
              const Icon = visual.icon;
              const isUrgent = item.priority === 'urgent';
              const title = isAr ? item.titleAr || item.titleEn : item.titleEn || item.titleAr;
              const body = isAr ? item.bodyAr || item.bodyEn : item.bodyEn || item.bodyAr;

              return (
                <div
                  key={item.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleOpenItem(item)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleOpenItem(item);
                    }
                  }}
                  dir={isRtl ? 'rtl' : 'ltr'}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '14px',
                    padding: '16px 18px',
                    borderBottom: '1px solid var(--border-subtle)',
                    borderInlineStart: !item.isRead
                      ? isUrgent
                        ? '4px solid #DC2626'
                        : '4px solid var(--primary)'
                      : '4px solid transparent',
                    backgroundColor: !item.isRead
                      ? isUrgent
                        ? 'rgba(220, 38, 38, 0.045)'
                        : 'var(--primary-surface)'
                      : 'transparent',
                    cursor: 'pointer',
                  }}
                >
                  <div
                    style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '13px',
                      backgroundColor: visual.bg,
                      color: visual.color,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Icon size={20} />
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span
                        style={{
                          fontSize: '14.5px',
                          fontWeight: item.isRead ? '700' : '800',
                          color: 'var(--text-primary)',
                        }}
                      >
                        {title}
                      </span>
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: '700',
                          padding: '2px 8px',
                          borderRadius: '999px',
                          backgroundColor: visual.bg,
                          color: visual.color,
                        }}
                      >
                        {isAr ? visual.labelAr : visual.labelEn}
                      </span>
                      {item.childName && (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontSize: '11px',
                            fontWeight: '800',
                            padding: '2px 8px',
                            borderRadius: '999px',
                            backgroundColor: 'var(--bg-subtle)',
                            color: 'var(--text-primary)',
                          }}
                        >
                          <User size={11} />
                          {item.childName}
                        </span>
                      )}
                    </div>

                    <p
                      style={{
                        margin: '6px 0 8px',
                        fontSize: '13px',
                        lineHeight: 1.55,
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {body}
                    </p>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                        flexWrap: 'wrap',
                        fontSize: '11.5px',
                        color: 'var(--text-muted)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span>{formatRelativeTime(item.createdAt, isAr)}</span>
                        {item.actorName && <span>• {item.actorName}</span>}
                        {item.actionUrl && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', color: 'var(--primary)', fontWeight: '700' }}>
                            <ExternalLink size={12} />
                            {isAr ? 'فتح التفاصيل' : 'View details'}
                          </span>
                        )}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        {!item.isRead && (
                          <button
                            type="button"
                            onClick={(e) => handleMarkSingleRead(e, item)}
                            title={isAr ? 'تحديد كمقروء' : 'Mark as read'}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              padding: '4px 9px',
                              borderRadius: '7px',
                              border: '1px solid var(--border-subtle)',
                              backgroundColor: 'var(--bg-surface)',
                              color: 'var(--text-secondary)',
                              fontSize: '11.5px',
                              fontWeight: '700',
                              cursor: 'pointer',
                            }}
                          >
                            <Check size={12} />
                            <span>{isAr ? 'تمت القراءة' : 'Read'}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(e) => handleDelete(e, item)}
                          title={isAr ? 'حذف' : 'Delete'}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            width: '28px',
                            height: '28px',
                            borderRadius: '7px',
                            border: '1px solid var(--border-subtle)',
                            backgroundColor: 'var(--bg-surface)',
                            color: 'var(--text-muted)',
                            cursor: 'pointer',
                          }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            {pagination.hasMore && (
              <div style={{ padding: '16px', textAlign: 'center' }}>
                <SButton variant="secondary" size="sm" onClick={handleLoadMore} disabled={loadingMore}>
                  <Bell size={14} />
                  <span>{loadingMore ? (isAr ? 'جاري التحميل...' : 'Loading...') : isAr ? 'تحميل المزيد' : 'Load More'}</span>
                </SButton>
              </div>
            )}
          </div>
        )}
      </SCard>
    </SPage>
  );
};
