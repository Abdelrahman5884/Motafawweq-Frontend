import React, { useState, useMemo } from 'react';
import { Award } from 'lucide-react';
import { generateSplinePaths } from '../../../utils';

export const TeacherAnalyticsCharts = ({
  lang,
  isDark,
  weeklyActivity = [],
  subjectMastery = [],
  classMastery = 0,
}) => {
  const isAr = lang === 'ar';
  const [hoveredPointIndex, setHoveredPointIndex] = useState(null);

  const themeAccent = isDark ? '#38BDF8' : '#0E6BA8';
  const cardBorder = isDark ? 'var(--border-subtle)' : '#C2DCF0';
  const headingColor = isDark ? 'var(--text-primary)' : '#06254E';
  const overallMasteryValue = Math.min(100, Math.max(0, Number(classMastery) || 0));

  const weeklyData = useMemo(() => {
    if (Array.isArray(weeklyActivity) && weeklyActivity.length > 0) {
      return weeklyActivity;
    }
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return {
        date: d.toISOString().slice(0, 10),
        dayAr: d.toLocaleDateString('ar-EG', { weekday: 'long' }),
        dayEn: d.toLocaleDateString('en-US', { weekday: 'short' }),
        students: 0,
        isToday: i === 6,
      };
    });
  }, [weeklyActivity]);

  const peakValue = Math.max(0, ...weeklyData.map((d) => Number(d.students) || 0));
  const peakIndex = peakValue > 0 ? weeklyData.findIndex((d) => Number(d.students) === peakValue) : -1;
  const weeklyTotal = weeklyData.reduce((s, d) => s + (Number(d.students) || 0), 0);
  const weeklyAvg = Math.round((weeklyTotal / Math.max(1, weeklyData.length)) * 10) / 10;

  // Chart coordinate mapping (viewBox: 680 x 235)
  const chartWidth = 680;
  const chartHeight = 235;
  const axisLeft = 52;
  const graphLeft = 86;
  const graphRight = chartWidth - 36;
  const paddingTop = 36;
  const paddingBottom = 48;
  const baseline = chartHeight - paddingBottom;

  const maxStudents = useMemo(() => {
    if (peakValue <= 5) return 5;
    const pow = Math.pow(10, Math.floor(Math.log10(peakValue)));
    return Math.ceil(peakValue / pow) * pow;
  }, [peakValue]);

  const points = useMemo(() => {
    const denom = Math.max(1, weeklyData.length - 1);
    const xStep = (graphRight - graphLeft) / denom;
    return weeklyData.map((item, idx) => {
      const students = Number(item.students) || 0;
      const x = graphLeft + idx * xStep;
      const yRatio = students / maxStudents;
      const y = baseline - yRatio * (baseline - paddingTop);
      return { ...item, students, isPeak: idx === peakIndex, x, y };
    });
  }, [weeklyData, maxStudents, peakIndex, baseline, graphLeft, graphRight]);

  const { linePath, areaPath } = useMemo(
    () => generateSplinePaths(points, baseline),
    [points, baseline]
  );

  const yTicks = useMemo(
    () => Array.from(new Set([1, 0.8, 0.6, 0.4, 0.2, 0].map((r) => Math.round(maxStudents * r)))),
    [maxStudents]
  );

  // Donut chart calculations
  const donutRadius = 62;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const donutDashOffset = donutCircumference - (overallMasteryValue / 100) * donutCircumference;

  const themeGridStroke = isDark ? 'rgba(255, 255, 255, 0.07)' : 'rgba(15, 23, 42, 0.08)';
  const themeTrackStroke = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(15, 23, 42, 0.08)';
  const themeAxisFill = isDark ? '#94A3B8' : '#64748B';

  const hoveredPoint = hoveredPointIndex !== null ? points[hoveredPointIndex] : null;
  const tooltipTransform = hoveredPointIndex === 0
    ? 'translate(-12%, -145%)'
    : hoveredPointIndex === points.length - 1
      ? 'translate(-88%, -145%)'
      : 'translate(-50%, -145%)';

  return (
    <div className="executive-charts-grid">
      {/* Left Chart: Weekly Attendance & Engagement */}
      <div className="executive-card executive-chart-main" style={{
        backgroundColor: isDark ? 'var(--bg-surface-elevated)' : '#FFFFFF',
        border: `1px solid ${cardBorder}`,
        borderRadius: '14px',
        padding: '18px 20px',
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '12px',
          gap: '8px',
        }}>
          <h2 style={{
            fontSize: '15.5px',
            fontWeight: '800',
            color: headingColor,
            margin: 0,
            fontFamily: 'var(--font-heading), var(--font-arabic)',
          }}>
            {isAr ? 'النشاط الأسبوعي' : 'Weekly Activity'}
          </h2>
          <span style={{
            fontSize: '11.5px',
            fontWeight: '700',
            color: isDark ? 'var(--text-secondary)' : '#0E6BA8',
            backgroundColor: isDark ? 'var(--bg-subtle)' : '#EAF4FC',
            border: `1px solid ${cardBorder}`,
            padding: '3px 9px',
            borderRadius: '7px',
          }}>
            {isAr ? 'آخر 7 أيام' : 'Last 7d'}
          </span>
        </div>

          {/* Interactive SVG Area Spline Visualizer (true aspect ratio — zero font/circle distortion) */}
          <div style={{ position: 'relative', width: '100%' }}>
            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              preserveAspectRatio="xMidYMid meet"
              style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
              role="img"
              aria-label={isAr ? 'رسم بياني لنشاط الطلاب خلال آخر 7 أيام' : 'Last 7 days student activity chart'}
            >
              <defs>
                <linearGradient id="teacherAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={themeAccent} stopOpacity={isDark ? 0.32 : 0.24} />
                  <stop offset="90%" stopColor={themeAccent} stopOpacity={0.02} />
                  <stop offset="100%" stopColor={themeAccent} stopOpacity={0.0} />
                </linearGradient>

                <filter id="teacherGlow" x="-50%" y="-50%" width="200%" height="200%">
                  <feDropShadow dx="0" dy="0" stdDeviation="3" floodColor={themeAccent} floodOpacity={0.65} />
                </filter>
              </defs>

              {/* Y-Axis Label */}
              <text
                x={axisLeft - 8}
                y={paddingTop - 14}
                textAnchor="end"
                fill={themeAccent}
                fontSize="10.5"
                fontFamily="var(--font-arabic)"
                fontWeight="800"
              >
                {isAr ? 'الطلاب' : 'Students'}
              </text>

              {/* Y-Axis Horizontal Dashed Grid Lines */}
              {yTicks.map((tick) => {
                const yRatio = tick / maxStudents;
                const y = baseline - yRatio * (baseline - paddingTop);
                return (
                  <g key={tick}>
                    <text
                      x={axisLeft - 8}
                      y={y + 4}
                      textAnchor="end"
                      fill={themeAxisFill}
                      fontSize="10.5"
                      fontFamily="var(--font-heading), var(--font-latin)"
                      fontWeight="600"
                    >
                      {tick}
                    </text>
                    <line
                      x1={axisLeft}
                      y1={y}
                      x2={graphRight}
                      y2={y}
                      stroke={themeGridStroke}
                      strokeDasharray="4 4"
                      strokeWidth="1"
                    />
                  </g>
                );
              })}

              {/* Spline Area Fill */}
              <path d={areaPath} fill="url(#teacherAreaGrad)" />

              {/* Spline Line */}
              <path
                d={linePath}
                fill="none"
                stroke={themeAccent}
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Interactive Points & Day Markers */}
              {points.map((p, idx) => {
                const isHovered = hoveredPointIndex === idx;
                return (
                  <g key={p.date || idx}>
                    <line
                      x1={p.x}
                      y1={p.y + 6}
                      x2={p.x}
                      y2={baseline + 5}
                      stroke={p.isToday || p.isPeak ? themeAccent : themeGridStroke}
                      strokeDasharray="3 3"
                      strokeWidth={p.isToday || p.isPeak ? '1.5' : '1'}
                      opacity={p.isToday || p.isPeak ? 0.75 : 0.4}
                    />

                    {/* Value Badge directly above point */}
                    <g>
                      <rect
                        x={p.x - 22}
                        y={p.y - 25}
                        width="44"
                        height="18"
                        rx="5"
                        fill={p.isPeak ? '#10B981' : p.isToday ? themeAccent : (isDark ? '#1E293B' : '#F1F5F9')}
                        stroke={p.isPeak ? '#10B981' : p.isToday ? themeAccent : (isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(15, 23, 42, 0.12)')}
                        strokeWidth="1"
                      />
                      <text
                        x={p.x}
                        y={p.y - 12}
                        textAnchor="middle"
                        fill={p.isPeak || p.isToday ? '#FFFFFF' : (isDark ? '#E2E8F0' : '#1E293B')}
                        fontSize="10"
                        fontWeight="800"
                        fontFamily="var(--font-heading)"
                      >
                        {p.students}
                      </text>
                    </g>

                    {/* Hit Area */}
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r="18"
                      fill="transparent"
                      style={{ cursor: 'pointer' }}
                      onMouseEnter={() => setHoveredPointIndex(idx)}
                      onMouseLeave={() => setHoveredPointIndex(null)}
                    />

                    {(isHovered || p.isPeak || p.isToday) && (
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r={isHovered ? 8 : 6}
                        fill={isDark ? 'rgba(56, 189, 248, 0.25)' : 'rgba(0, 102, 204, 0.2)'}
                        filter="url(#teacherGlow)"
                      />
                    )}
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r={isHovered ? 5 : 3.8}
                      fill={isDark ? '#0E1726' : '#FFFFFF'}
                      stroke={p.isPeak ? '#10B981' : themeAccent}
                      strokeWidth="2.5"
                    />

                    {/* Day Label */}
                    <text
                      x={p.x}
                      y={baseline + 20}
                      textAnchor="middle"
                      fill={p.isToday ? themeAccent : p.isPeak ? '#10B981' : (isDark ? '#E2E8F0' : '#334155')}
                      fontSize="11.5"
                      fontWeight={p.isToday || p.isPeak ? '800' : '600'}
                      fontFamily="var(--font-arabic)"
                    >
                      {isAr ? p.dayAr : p.dayEn}
                    </text>
                    {p.isToday && (
                      <text
                        x={p.x}
                        y={baseline + 34}
                        textAnchor="middle"
                        fill={themeAccent}
                        fontSize="9.5"
                        fontWeight="700"
                        fontFamily="var(--font-arabic)"
                      >
                        {isAr ? '(اليوم)' : '(Today)'}
                      </text>
                    )}
                    {p.isPeak && !p.isToday && (
                      <text
                        x={p.x}
                        y={baseline + 34}
                        textAnchor="middle"
                        fill="#10B981"
                        fontSize="9.5"
                        fontWeight="700"
                        fontFamily="var(--font-arabic)"
                      >
                        {isAr ? '(الذروة)' : '(Peak)'}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>

            {/* Edge-safe Tooltip on Hover */}
            {hoveredPoint && (
              <div style={{
                position: 'absolute',
                left: `${(hoveredPoint.x / chartWidth) * 100}%`,
                top: `${(hoveredPoint.y / chartHeight) * 100}%`,
                transform: tooltipTransform,
                background: isDark ? '#131E33' : '#FFFFFF',
                border: `1px solid ${isDark ? 'rgba(56, 189, 248, 0.35)' : 'rgba(0, 102, 204, 0.25)'}`,
                boxShadow: isDark ? '0 8px 24px rgba(0,0,0,0.5)' : '0 8px 24px rgba(0,0,0,0.12)',
                padding: '7px 13px',
                borderRadius: '8px',
                pointerEvents: 'none',
                whiteSpace: 'nowrap',
                zIndex: 20,
                fontSize: '12px',
                color: 'var(--text-primary)',
              }}>
                <div style={{ color: themeAccent, fontSize: '11px', fontWeight: '800', marginBottom: '2px' }}>
                  {isAr ? hoveredPoint.dayAr : hoveredPoint.dayEn}
                  {hoveredPoint.date ? ` • ${hoveredPoint.date}` : ''}
                </div>
                <div style={{ fontWeight: '800' }}>
                  {hoveredPoint.students.toLocaleString()} {isAr ? 'طالب نشط' : 'active students'}
                </div>
              </div>
            )}
          </div>

          {/* Footer note */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingTop: '10px',
            marginTop: '8px',
            borderTop: `1px solid ${isDark ? 'var(--border-subtle)' : '#E3F0FA'}`,
            flexWrap: 'wrap',
            gap: '8px',
            fontSize: '11.5px',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#10B981' }} />
              <span style={{ color: 'var(--text-secondary)' }}>
                {isAr ? 'الذروة:' : 'Peak:'}
              </span>
              <span style={{ fontWeight: '800', color: headingColor }}>
                {peakIndex >= 0
                  ? `${isAr ? points[peakIndex].dayAr : points[peakIndex].dayEn} (${peakValue})`
                  : '—'}
              </span>
            </div>

            <span style={{ color: 'var(--text-muted)' }}>
              {isAr ? `المتوسط: ${weeklyAvg} يومياً` : `Avg: ${weeklyAvg}/day`}
            </span>
          </div>
        </div>

        {/* Right Chart: Class Mastery Donut */}
        <div className="executive-card executive-chart-side" style={{
          backgroundColor: isDark ? 'var(--bg-surface-elevated)' : '#FFFFFF',
          border: `1px solid ${cardBorder}`,
          borderRadius: '14px',
          padding: '18px 20px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Award size={17} color={themeAccent} />
            <h2 style={{
              fontSize: '15.5px',
              fontWeight: '800',
              color: headingColor,
              margin: 0,
              fontFamily: 'var(--font-heading), var(--font-arabic)',
            }}>
              {isAr ? 'معدل الإتقان' : 'Class Mastery'}
            </h2>
          </div>

          {/* Donut Circle */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
            padding: '10px 0',
          }}>
            <svg width="142" height="142" viewBox="0 0 150 150">
              <circle
                cx="75"
                cy="75"
                r={donutRadius}
                fill="transparent"
                stroke={themeTrackStroke}
                strokeWidth="12"
              />
              <circle
                cx="75"
                cy="75"
                r={donutRadius}
                fill="transparent"
                stroke={themeAccent}
                strokeWidth="12"
                strokeDasharray={donutCircumference}
                strokeDashoffset={donutDashOffset}
                strokeLinecap="round"
                transform="rotate(-90 75 75)"
              />
            </svg>

            <div style={{
              position: 'absolute',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
            }}>
              <span style={{
                fontSize: '25px',
                fontWeight: '900',
                color: headingColor,
                fontFamily: 'var(--font-heading)',
                lineHeight: 1,
              }}>
                {overallMasteryValue}%
              </span>
              <span style={{
                fontSize: '11px',
                color: 'var(--text-secondary)',
                marginTop: '3px',
                fontWeight: '600',
              }}>
                {isAr ? 'الإتقان' : 'Mastery'}
              </span>
            </div>
          </div>

          {/* Subject Breakdown List */}
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '7px',
            paddingTop: '10px',
            borderTop: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.06)' : '#E3F0FA'}`,
          }}>
            {subjectMastery.length === 0 ? (
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', textAlign: 'center', padding: '4px 0' }}>
                {isAr ? 'لا توجد نتائج بعد' : 'No graded exams yet'}
              </div>
            ) : (
              subjectMastery.map((sub, i) => (
                <div key={`${sub.nameAr}-${i}`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', fontSize: '12px' }}>
                  <span style={{
                    color: 'var(--text-secondary)',
                    fontWeight: '600',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}>
                    {isAr ? sub.nameAr : sub.nameEn}
                  </span>
                  <span style={{
                    fontWeight: '800',
                    color: headingColor,
                    fontFamily: 'var(--font-heading)',
                    backgroundColor: isDark ? 'var(--bg-subtle)' : '#EAF4FC',
                    padding: '2px 7px',
                    borderRadius: '5px',
                    flexShrink: 0,
                  }}>
                    {sub.pct}%
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
    </div>
  );
};
