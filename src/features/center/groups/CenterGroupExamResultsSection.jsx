import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  ClipboardList,
  Clock,
  ExternalLink,
  FileCheck,
  RefreshCw,
  Search,
  TrendingUp,
  Trophy,
  XCircle,
  AlertTriangle,
} from 'lucide-react';
import { Avatar } from '../../../components/common/Avatar';
import { SBadge, SButton, SCard } from '../../../components/student/ui';
import { useTheme } from '../../../context/ThemeContext';
import { centerApi } from '../../../services/centerApi';
import { SubmissionGradingModal, formatExamDateTime } from '../../teacher/exams';

export const CenterGroupExamResultsSection = ({
  groupId,
  lang = 'ar',
  showToast,
}) => {
  const navigate = useNavigate();
  const { isDark } = useTheme();
  const isAr = lang === 'ar';

  const [selectedExamId, setSelectedExamId] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'passed' | 'failed' | 'submitted' | 'not_taken'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [data, setData] = useState({
    summary: {
      examsCount: 0,
      enrolledStudentsCount: 0,
      totalSubmissions: 0,
      gradedCount: 0,
      pendingGradingCount: 0,
      averagePercentage: 0,
      passRate: 0,
    },
    exams: [],
    results: [],
  });
  const [gradingTarget, setGradingTarget] = useState(null); // { examId, passScore, submissionId }

  const fetchResults = useCallback(async (examFilter = selectedExamId) => {
    if (!groupId) return;
    setLoading(true);
    setError('');
    try {
      const params = examFilter && examFilter !== 'all' ? { exam_id: examFilter } : {};
      const res = await centerApi.groups.getExamResults(groupId, params);
      if (res?.data) {
        setData({
          summary: res.data.summary || {},
          exams: Array.isArray(res.data.exams) ? res.data.exams : [],
          results: Array.isArray(res.data.results) ? res.data.results : [],
        });
      }
    } catch (err) {
      setError(err?.message || (isAr ? 'تعذر تحميل نتائج الامتحانات لهذه المجموعة.' : 'Failed to load group exam results.'));
    } finally {
      setLoading(false);
    }
  }, [groupId, selectedExamId, isAr]);

  useEffect(() => {
    if (!groupId) return undefined;
    let active = true;
    const load = async () => {
      try {
        const params = selectedExamId && selectedExamId !== 'all' ? { exam_id: selectedExamId } : {};
        const res = await centerApi.groups.getExamResults(groupId, params);
        if (!active) return;
        if (res?.data) {
          setData({
            summary: res.data.summary || {},
            exams: Array.isArray(res.data.exams) ? res.data.exams : [],
            results: Array.isArray(res.data.results) ? res.data.results : [],
          });
        }
        setError('');
      } catch (err) {
        if (active) {
          setError(err?.message || (isAr ? 'تعذر تحميل نتائج الامتحانات لهذه المجموعة.' : 'Failed to load group exam results.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, [groupId, selectedExamId, isAr]);

  const filteredRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return (data.results || []).filter((row) => {
      if (statusFilter === 'passed' && !(row.status === 'graded' && row.isPassed)) return false;
      if (statusFilter === 'failed' && !(row.status === 'graded' && !row.isPassed)) return false;
      if (statusFilter === 'submitted' && row.status !== 'submitted') return false;
      if (statusFilter === 'not_taken' && row.status !== 'not_taken') return false;

      if (!q) return true;
      return (
        (row.studentName || '').toLowerCase().includes(q) ||
        (row.studentCode || '').toLowerCase().includes(q) ||
        (row.studentPhone || '').includes(q) ||
        (row.examTitleAr || '').toLowerCase().includes(q)
      );
    });
  }, [data.results, searchTerm, statusFilter]);

  const summary = data.summary || {};

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Summary KPIs */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 175px), 1fr))',
        gap: '10px',
      }}>
        {[
          {
            label: isAr ? 'امتحانات المجموعة' : 'Group Exams',
            value: Number(summary.examsCount || 0).toLocaleString(),
            icon: ClipboardList,
            color: 'var(--primary)',
          },
          {
            label: isAr ? 'إجمالي التسليمات' : 'Total Submissions',
            value: Number(summary.totalSubmissions || 0).toLocaleString(),
            icon: FileCheck,
            color: 'var(--text-primary)',
          },
          {
            label: isAr ? 'متوسط الدرجات' : 'Average Score',
            value: `${Number(summary.averagePercentage || 0)}%`,
            icon: TrendingUp,
            color: 'var(--primary)',
          },
          {
            label: isAr ? 'نسبة النجاح' : 'Pass Rate',
            value: `${Number(summary.passRate || 0)}%`,
            icon: Award,
            color: 'var(--success, #10B981)',
          },
          {
            label: isAr ? 'بانتظار التصحيح' : 'Pending Grading',
            value: Number(summary.pendingGradingCount || 0).toLocaleString(),
            icon: Clock,
            color: Number(summary.pendingGradingCount || 0) > 0 ? '#D97706' : 'var(--success, #10B981)',
          },
        ].map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <div
              key={idx}
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                borderRadius: '14px',
                padding: '13px 15px',
                boxShadow: 'var(--shadow-xs)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '5px' }}>
                <span style={{ fontSize: '11.5px', fontWeight: '700', color: 'var(--text-secondary)' }}>
                  {kpi.label}
                </span>
                <Icon size={14} color={kpi.color} />
              </div>
              <div style={{ fontSize: '19px', fontWeight: '900', color: kpi.color, fontFamily: 'var(--font-heading)' }}>
                {kpi.value}
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Results Registry Card */}
      <SCard padding={20}>
        {/* Header & Link to Full Center Exams */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '14px',
        }}>
          <div>
            <h3 style={{ fontSize: '16px', fontWeight: '900', color: 'var(--text-primary)', margin: 0 }}>
              {isAr ? 'سجل نتائج الطلاب في امتحانات المجموعة' : 'Cohort Student Exam Results Registry'}
            </h3>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: '3px 0 0' }}>
              {isAr
                ? 'متابعة فورية لدرجات كل طالب، الترتيب، حالة النجاح، ومراجعة أو تصحيح الأسئلة المقالية.'
                : 'Live tracking of student scores, rankings, pass status, and essay answer grading.'}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <SButton
              variant="ghost"
              size="sm"
              icon={<RefreshCw size={13} className={loading ? 'animate-spin' : ''} />}
              onClick={() => fetchResults(selectedExamId)}
              disabled={loading}
            >
              {isAr ? 'تحديث' : 'Refresh'}
            </SButton>

            <SButton
              variant="primary"
              size="sm"
              icon={<ExternalLink size={13} />}
              onClick={() => navigate(`/center/exams?groupId=${encodeURIComponent(groupId)}`)}
            >
              {isAr ? 'إدارة كل امتحانات المجموعة' : 'Open Center Exams'}
            </SButton>
          </div>
        </div>

        {/* Exam Selector Pills */}
        {data.exams.length > 0 && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '7px',
            flexWrap: 'wrap',
            marginBottom: '14px',
            paddingBottom: '12px',
            borderBottom: '1px solid var(--border-subtle)',
          }}>
            <button
              type="button"
              onClick={() => setSelectedExamId('all')}
              style={{
                padding: '6px 12px',
                borderRadius: '8px',
                border: `1.5px solid ${selectedExamId === 'all' ? 'var(--primary)' : 'var(--border-subtle)'}`,
                backgroundColor: selectedExamId === 'all' ? 'var(--primary-surface)' : 'var(--bg-app)',
                color: selectedExamId === 'all' ? 'var(--primary)' : 'var(--text-secondary)',
                fontSize: '12px',
                fontWeight: '800',
                cursor: 'pointer',
              }}
            >
              {isAr ? `كل الامتحانات (${data.exams.length})` : `All Exams (${data.exams.length})`}
            </button>

            {data.exams.map((ex) => {
              const active = selectedExamId === ex.id;
              return (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => setSelectedExamId(ex.id)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '6px 12px',
                    borderRadius: '8px',
                    border: `1.5px solid ${active ? 'var(--primary)' : 'var(--border-subtle)'}`,
                    backgroundColor: active ? 'var(--primary-surface)' : 'var(--bg-app)',
                    color: active ? 'var(--primary)' : 'var(--text-primary)',
                    fontSize: '12px',
                    fontWeight: '800',
                    cursor: 'pointer',
                  }}
                >
                  <span>{ex.titleAr}</span>
                  <span style={{
                    fontSize: '10.5px',
                    padding: '1px 6px',
                    borderRadius: '999px',
                    backgroundColor: active ? 'var(--primary)' : 'var(--bg-subtle)',
                    color: active ? '#FFFFFF' : 'var(--text-secondary)',
                  }}>
                    {ex.submissionsCount}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Search & Result Status Filter */}
        {data.exams.length > 0 && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '10px',
            marginBottom: '14px',
          }}>
            <div className="cg-search-wrap" style={{ flex: '1 1 230px', maxWidth: '340px' }}>
              <Search size={14} className="cg-search-icon" />
              <input
                type="text"
                className="cg-search-input"
                style={{ height: '36px' }}
                placeholder={isAr ? 'بحث باسم الطالب، الكود، أو الامتحان...' : 'Search student, code, or exam...'}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="cg-seg-group" style={{ flexWrap: 'wrap' }}>
              {[
                { id: 'all', label: isAr ? 'الكل' : 'All' },
                { id: 'passed', label: isAr ? 'ناجح' : 'Passed' },
                { id: 'failed', label: isAr ? 'راسب' : 'Failed' },
                { id: 'submitted', label: isAr ? 'بانتظار التصحيح' : 'Pending' },
                ...(selectedExamId !== 'all' ? [{ id: 'not_taken', label: isAr ? 'لم يختبر بعد' : 'Not Taken' }] : []),
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  className={`cg-seg-btn ${statusFilter === tab.id ? 'active' : ''}`}
                  onClick={() => setStatusFilter(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Error Banner */}
        {error && (
          <div style={{
            padding: '12px 14px',
            borderRadius: '10px',
            backgroundColor: 'rgba(239, 68, 68, 0.08)',
            border: '1px solid rgba(239, 68, 68, 0.28)',
            color: '#EF4444',
            fontSize: '12.5px',
            fontWeight: '700',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '12px',
          }}>
            <AlertTriangle size={16} />
            <span>{error}</span>
          </div>
        )}

        {/* Loading / Empty / Results Table */}
        {loading ? (
          <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '13px', fontWeight: '700' }}>
            {isAr ? 'جاري تحميل نتائج امتحانات المجموعة...' : 'Loading group exam results...'}
          </div>
        ) : data.exams.length === 0 ? (
          <div style={{
            padding: '44px 20px',
            textAlign: 'center',
            backgroundColor: 'var(--bg-app)',
            borderRadius: '14px',
            border: '1.5px dashed var(--border-medium)',
          }}>
            <ClipboardList size={36} color="var(--primary)" style={{ opacity: 0.45, margin: '0 auto 10px', display: 'block' }} />
            <h4 style={{ fontSize: '15.5px', fontWeight: '900', color: 'var(--text-primary)', margin: '0 0 6px' }}>
              {isAr ? 'لا توجد امتحانات منشأة لهذه المجموعة بعد' : 'No exams created for this cohort yet'}
            </h4>
            <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', maxWidth: '460px', margin: '0 auto', lineHeight: 1.6 }}>
              {isAr
                ? 'بمجرد أن ينشئ معلم المجموعة امتحاناً من حسابه ويختار هذه المجموعة، ستظهر قائمة النتائج والدرجات لكل الطلاب هنا تلقائياً.'
                : 'Once the assigned teacher creates an exam targeting this group, student grades and rankings will appear here automatically.'}
            </p>
          </div>
        ) : filteredRows.length === 0 ? (
          <div style={{ padding: '32px 20px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '13px', fontWeight: '700' }}>
            {data.results.length === 0
              ? (isAr ? 'لم يقم أي طالب بتسليم الامتحان بعد.' : 'No students have submitted yet.')
              : (isAr ? 'لا توجد نتائج مطابقة لخيارات البحث أو الفلتر.' : 'No results match the current filter.')}
          </div>
        ) : (
          <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '720px' }}>
              <thead>
                <tr style={{ borderBottom: '1.5px solid var(--border-subtle)', textAlign: isAr ? 'right' : 'left' }}>
                  <th style={{ padding: '10px 12px', fontSize: '11.5px', fontWeight: '800', color: 'var(--text-secondary)' }}>
                    {isAr ? 'الترتيب' : 'Rank'}
                  </th>
                  <th style={{ padding: '10px 12px', fontSize: '11.5px', fontWeight: '800', color: 'var(--text-secondary)' }}>
                    {isAr ? 'الطالب' : 'Student'}
                  </th>
                  <th style={{ padding: '10px 12px', fontSize: '11.5px', fontWeight: '800', color: 'var(--text-secondary)' }}>
                    {isAr ? 'الامتحان' : 'Exam'}
                  </th>
                  <th style={{ padding: '10px 12px', fontSize: '11.5px', fontWeight: '800', color: 'var(--text-secondary)' }}>
                    {isAr ? 'الدرجة والنسبة' : 'Score & %'}
                  </th>
                  <th style={{ padding: '10px 12px', fontSize: '11.5px', fontWeight: '800', color: 'var(--text-secondary)' }}>
                    {isAr ? 'الحالة' : 'Status'}
                  </th>
                  <th style={{ padding: '10px 12px', fontSize: '11.5px', fontWeight: '800', color: 'var(--text-secondary)' }}>
                    {isAr ? 'تاريخ التسليم' : 'Submitted'}
                  </th>
                  <th style={{ padding: '10px 12px', fontSize: '11.5px', fontWeight: '800', color: 'var(--text-secondary)', textAlign: 'center' }}>
                    {isAr ? 'الإجراء' : 'Action'}
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.map((row) => {
                  const isNotTaken = row.status === 'not_taken';
                  const isPending = row.status === 'submitted';
                  const isGraded = row.status === 'graded';
                  const pct = Number(row.percentage || 0);

                  return (
                    <tr
                      key={row.id}
                      style={{
                        borderBottom: '1px solid var(--border-subtle)',
                        backgroundColor: isPending
                          ? (isDark ? 'rgba(245, 158, 11, 0.05)' : 'rgba(255, 251, 235, 0.65)')
                          : 'transparent',
                      }}
                    >
                      <td style={{ padding: '11px 12px', fontWeight: '900', fontSize: '13px', color: 'var(--text-primary)' }}>
                        {row.rank ? (
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '3px 8px',
                            borderRadius: '7px',
                            backgroundColor: row.rank === 1
                              ? 'rgba(245, 158, 11, 0.16)'
                              : row.rank <= 3
                                ? 'var(--primary-surface)'
                                : 'var(--bg-app)',
                            color: row.rank === 1
                              ? '#D97706'
                              : row.rank <= 3
                                ? 'var(--primary)'
                                : 'var(--text-secondary)',
                          }}>
                            {row.rank === 1 && <Trophy size={12} />}
                            #{row.rank}
                          </span>
                        ) : '—'}
                      </td>

                      <td style={{ padding: '11px 12px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <Avatar src={row.studentAvatar} name={row.studentName} size={34} />
                          <div>
                            <div style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text-primary)' }}>
                              {row.studentName}
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                              {row.studentCode || row.studentPhone || ''}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td style={{ padding: '11px 12px', fontSize: '12.5px', fontWeight: '700', color: 'var(--text-primary)' }}>
                        {row.examTitleAr}
                      </td>

                      <td style={{ padding: '11px 12px' }}>
                        {isNotTaken ? (
                          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>—</span>
                        ) : (
                          <div>
                            <div style={{ fontSize: '13.5px', fontWeight: '900', color: 'var(--text-primary)', fontFamily: 'var(--font-heading)' }}>
                              {row.score}{' '}
                              <span style={{ fontSize: '11px', fontWeight: '600', color: 'var(--text-muted)' }}>
                                / {row.fullMark}
                              </span>{' '}
                              <span style={{
                                fontSize: '11.5px',
                                fontWeight: '800',
                                color: isGraded ? (row.isPassed ? 'var(--success, #10B981)' : '#EF4444') : '#D97706',
                              }}>
                                ({pct}%)
                              </span>
                            </div>
                            <div style={{
                              marginTop: '4px',
                              width: '105px',
                              height: '5px',
                              borderRadius: '999px',
                              backgroundColor: 'var(--bg-subtle)',
                              overflow: 'hidden',
                            }}>
                              <div style={{
                                width: `${Math.min(100, Math.max(0, pct))}%`,
                                height: '100%',
                                borderRadius: '999px',
                                backgroundColor: isPending ? '#D97706' : (row.isPassed ? 'var(--success, #10B981)' : '#EF4444'),
                              }} />
                            </div>
                          </div>
                        )}
                      </td>

                      <td style={{ padding: '11px 12px' }}>
                        {isNotTaken ? (
                          <SBadge variant="default" size="xs">
                            {isAr ? 'لم يختبر بعد' : 'Not Taken'}
                          </SBadge>
                        ) : isPending ? (
                          <SBadge variant="warning" size="xs">
                            <Clock size={11} />
                            <span>{isAr ? 'بانتظار التصحيح' : 'Pending'}</span>
                          </SBadge>
                        ) : row.isPassed ? (
                          <SBadge variant="success" size="xs">
                            <CheckCircle2 size={11} />
                            <span>{row.isFullMark ? (isAr ? 'درجة نهائية' : 'Full Mark') : (isAr ? 'ناجح' : 'Passed')}</span>
                          </SBadge>
                        ) : (
                          <SBadge variant="danger" size="xs">
                            <XCircle size={11} />
                            <span>{isAr ? 'راسب' : 'Failed'}</span>
                          </SBadge>
                        )}
                      </td>

                      <td style={{ padding: '11px 12px', fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                        {row.submittedAt ? formatExamDateTime(row.submittedAt, isAr) : '—'}
                      </td>

                      <td style={{ padding: '11px 12px', textAlign: 'center' }}>
                        {row.submissionId ? (
                          <button
                            type="button"
                            onClick={() => setGradingTarget({
                              examId: row.examId,
                              passScore: row.examPassScore || 0,
                              submissionId: row.submissionId,
                            })}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '5px',
                              padding: '6px 11px',
                              borderRadius: '7px',
                              border: 'none',
                              backgroundColor: isPending ? '#D97706' : 'var(--primary)',
                              color: '#FFFFFF',
                              fontSize: '11.5px',
                              fontWeight: '800',
                              cursor: 'pointer',
                            }}
                          >
                            <FileCheck size={13} />
                            <span>{isPending ? (isAr ? 'تصحيح واعتماد' : 'Grade') : (isAr ? 'مراجعة الإجابات' : 'Review')}</span>
                          </button>
                        ) : (
                          <span style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SCard>

      {/* Submission Review / Essay Grading Modal */}
      {gradingTarget && (
        <SubmissionGradingModal
          examId={gradingTarget.examId}
          examPassScore={gradingTarget.passScore}
          submissionId={gradingTarget.submissionId}
          isAr={isAr}
          isDark={isDark}
          examsApi={centerApi.exams}
          onClose={() => setGradingTarget(null)}
          onGraded={() => {
            fetchResults(selectedExamId);
            showToast?.(isAr ? 'تم اعتماد الدرجة النهائية وتحديث نتائج المجموعة!' : 'Grade approved and results updated!', 'success');
          }}
        />
      )}
    </div>
  );
};

export default CenterGroupExamResultsSection;
