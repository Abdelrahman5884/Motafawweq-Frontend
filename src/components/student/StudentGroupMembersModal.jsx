import React, { useState, useEffect, useMemo } from 'react';
import { Users, Search, X, Loader2, AlertCircle, Building2, BookOpen, GraduationCap } from 'lucide-react';
import { studentApi } from '../../services/studentApi';
import { Avatar } from '../common/Avatar';

export const StudentGroupMembersModal = ({ group, onClose, lang = 'ar' }) => {
  const isAr = lang === 'ar';
  const [loadedUuid, setLoadedUuid] = useState('');
  const [error, setError] = useState('');
  const [groupInfo, setGroupInfo] = useState(null);
  const [members, setMembers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');

  const groupUuid = group?.groupId || group?.id || '';
  const loading = Boolean(groupUuid) && loadedUuid !== groupUuid;

  useEffect(() => {
    if (!groupUuid) return undefined;
    let mounted = true;

    studentApi.groups
      .members(groupUuid)
      .then((res) => {
        if (!mounted) return;
        setError('');
        setGroupInfo(res?.data?.group || null);
        setMembers(Array.isArray(res?.data?.members) ? res.data.members : []);
        setSearchQuery('');
      })
      .catch((err) => {
        if (!mounted) return;
        setGroupInfo(null);
        setMembers([]);
        setError(
          err?.message ||
            (isAr ? 'تعذر تحميل قائمة طلاب المجموعة حالياً.' : 'Failed to load group members.')
        );
      })
      .finally(() => {
        if (mounted) setLoadedUuid(groupUuid);
      });

    return () => {
      mounted = false;
    };
  }, [groupUuid, isAr]);

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) =>
        (m.name || '').toLowerCase().includes(q) ||
        (m.schoolAr || '').toLowerCase().includes(q) ||
        (m.gradeAr || '').toLowerCase().includes(q)
    );
  }, [members, searchQuery]);

  if (!group) return null;

  const title = groupInfo?.nameAr || group.nameAr || group.nameEn || '';
  const teacherName = groupInfo?.teacherName || group.teacherNameAr || group.teacherName || '';
  const subjectAr = groupInfo?.subjectAr || group.subjectAr || '';
  const centerName = groupInfo?.centerName || group.centerName || '';
  const enrolledCount = groupInfo?.enrolledCount ?? members.length;

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        backgroundColor: 'rgba(15, 23, 42, 0.58)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '580px',
          maxHeight: '85vh',
          backgroundColor: 'var(--bg-surface)',
          borderRadius: '20px',
          border: '1px solid var(--border-subtle)',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.25)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '18px 22px',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '12px',
            backgroundColor: 'var(--bg-subtle)',
          }}
        >
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--primary-surface)',
                  color: 'var(--primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Users size={17} />
              </div>
              <h3
                style={{
                  fontSize: '16px',
                  fontWeight: '900',
                  color: 'var(--text-primary)',
                  margin: 0,
                  overflowWrap: 'anywhere',
                }}
              >
                {title}
              </h3>
              <span
                style={{
                  fontSize: '11.5px',
                  fontWeight: '800',
                  padding: '2px 9px',
                  borderRadius: '999px',
                  backgroundColor: 'var(--primary-surface)',
                  color: 'var(--primary)',
                }}
              >
                {enrolledCount} {isAr ? (enrolledCount === 1 ? 'طالب' : 'طلاب') : 'students'}
              </span>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '10px',
                fontSize: '12px',
                color: 'var(--text-secondary)',
                fontWeight: '600',
                marginTop: '4px',
              }}
            >
              {teacherName && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <GraduationCap size={13} color="var(--primary)" />
                  <span>{teacherName}</span>
                </span>
              )}
              {subjectAr && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <BookOpen size={13} color="var(--primary)" />
                  <span>{subjectAr}</span>
                </span>
              )}
              {centerName && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <Building2 size={13} color="var(--primary)" />
                  <span>{centerName}</span>
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isAr ? 'إغلاق' : 'Close'}
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '9px',
              border: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-secondary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Search bar */}
        {!loading && !error && members.length > 0 && (
          <div style={{ padding: '12px 22px 0' }}>
            <div style={{ position: 'relative' }}>
              <Search
                size={15}
                style={{
                  position: 'absolute',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  [isAr ? 'right' : 'left']: '12px',
                  color: 'var(--text-muted)',
                  pointerEvents: 'none',
                }}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isAr ? 'ابحث باسم الطالب...' : 'Search by student name...'}
                style={{
                  width: '100%',
                  padding: isAr ? '9px 36px 9px 12px' : '9px 12px 9px 36px',
                  borderRadius: '11px',
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: 'var(--bg-subtle)',
                  color: 'var(--text-primary)',
                  fontSize: '13px',
                  fontFamily: 'inherit',
                  outline: 'none',
                }}
              />
            </div>
          </div>
        )}

        {/* Members List */}
        <div
          style={{
            padding: '14px 22px 20px',
            overflowY: 'auto',
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          {loading ? (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '44px 16px',
                gap: '10px',
                color: 'var(--text-secondary)',
              }}
            >
              <Loader2 size={24} className="animate-spin" color="var(--primary)" />
              <span style={{ fontSize: '13px', fontWeight: '700' }}>
                {isAr ? 'جاري تحميل قائمة طلاب المجموعة...' : 'Loading group members...'}
              </span>
            </div>
          ) : error ? (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '14px 16px',
                borderRadius: '12px',
                backgroundColor: 'rgba(239, 68, 68, 0.08)',
                border: '1px solid rgba(239, 68, 68, 0.25)',
                color: '#DC2626',
                fontSize: '13px',
                fontWeight: '700',
              }}
            >
              <AlertCircle size={18} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          ) : filteredMembers.length === 0 ? (
            <div
              style={{
                textAlign: 'center',
                padding: '36px 16px',
                color: 'var(--text-muted)',
                fontSize: '13px',
                fontWeight: '700',
              }}
            >
              {searchQuery.trim()
                ? isAr
                  ? 'لا يوجد طالب مطابق لبحثك في هذه المجموعة.'
                  : 'No students match your search.'
                : isAr
                  ? 'لا يوجد طلاب مسجلون في هذه المجموعة حالياً.'
                  : 'No students enrolled in this group yet.'}
            </div>
          ) : (
            filteredMembers.map((m, idx) => (
              <div
                key={m.id || idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  padding: '10px 12px',
                  borderRadius: '12px',
                  backgroundColor: m.isMe ? 'var(--primary-surface)' : 'var(--bg-subtle)',
                  border: `1px solid ${m.isMe ? 'rgba(21, 136, 199, 0.32)' : 'var(--border-subtle)'}`,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '11px', minWidth: 0, flex: 1 }}>
                  <Avatar src={m.avatar} name={m.name} size={38} />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      <span
                        style={{
                          fontSize: '13.5px',
                          fontWeight: '800',
                          color: 'var(--text-primary)',
                          overflowWrap: 'anywhere',
                        }}
                      >
                        {m.name}
                      </span>
                      {m.isMe && (
                        <span
                          style={{
                            fontSize: '10.5px',
                            fontWeight: '800',
                            padding: '1px 7px',
                            borderRadius: '6px',
                            backgroundColor: 'var(--primary)',
                            color: '#FFFFFF',
                          }}
                        >
                          {isAr ? 'أنت' : 'You'}
                        </span>
                      )}
                    </div>
                    {(m.gradeAr || m.schoolAr) && (
                      <div
                        style={{
                          fontSize: '11.5px',
                          color: 'var(--text-secondary)',
                          fontWeight: '600',
                          marginTop: '2px',
                          overflowWrap: 'anywhere',
                        }}
                      >
                        {[m.gradeAr, m.schoolAr].filter(Boolean).join(' • ')}
                      </div>
                    )}
                  </div>
                </div>

                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: '800',
                    color: 'var(--text-muted)',
                    flexShrink: 0,
                  }}
                >
                  #{idx + 1}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
