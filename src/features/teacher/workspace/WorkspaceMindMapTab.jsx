import React, { useState } from 'react';
import {
  Share2,
  Edit3,
  Plus,
  Save,
  X,
  Trash2,
  Loader2,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { NotebookMindMapCanvas } from '../../../components/knowledge-map/NotebookMindMapCanvas';
import {
  formatSecondsToTimestamp,
  parseTimestampToSeconds,
  lessonHasAiSource,
  countConceptNodes,
} from './workspaceUtils';

function cloneTree(node) {
  if (!node) return null;
  return {
    id: node.id || `node-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    labelAr: node.labelAr || node.label || '',
    summaryAr: node.summaryAr || '',
    timestamp: node.timestamp || formatSecondsToTimestamp(node.startSeconds || 0),
    children: Array.isArray(node.children) ? node.children.map(cloneTree) : [],
  };
}

function serializeTreeForApi(node) {
  const secs = parseTimestampToSeconds(node.timestamp);
  return {
    id: node.id,
    labelAr: node.labelAr.trim() || 'مفهوم علمي',
    labelEn: node.labelAr.trim() || 'Concept',
    summaryAr: node.summaryAr.trim() || undefined,
    startSeconds: secs,
    timestamp: formatSecondsToTimestamp(secs),
    children: (node.children || []).map(serializeTreeForApi),
  };
}

function updateNodeByPath(tree, path, updater) {
  if (path.length === 0) return updater(tree);
  const [head, ...rest] = path;
  return {
    ...tree,
    children: tree.children.map((child, idx) =>
      idx === head ? updateNodeByPath(child, rest, updater) : child
    ),
  };
}

function removeNodeByPath(tree, path) {
  if (path.length === 1) {
    return { ...tree, children: tree.children.filter((_, idx) => idx !== path[0]) };
  }
  const [head, ...rest] = path;
  return {
    ...tree,
    children: tree.children.map((child, idx) =>
      idx === head ? removeNodeByPath(child, rest) : child
    ),
  };
}

const MAX_EDIT_DEPTH = 4;

const TreeNodeEditor = ({ node, path, depth, isAr, onUpdate, onAddChild, onRemove }) => {
  return (
    <div
      style={{
        marginInlineStart: depth > 0 ? '18px' : 0,
        padding: '10px 12px',
        borderRadius: '10px',
        backgroundColor: depth === 0 ? 'var(--primary-surface)' : 'var(--bg-subtle)',
        border: `1px solid ${depth === 0 ? 'var(--primary)' : 'var(--border-subtle)'}`,
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        <input
          type="text"
          className="lw-input"
          value={node.labelAr}
          onChange={(e) => onUpdate(path, (n) => ({ ...n, labelAr: e.target.value }))}
          placeholder={depth === 0 ? (isAr ? 'العنوان الرئيسي للخريطة' : 'Root topic') : isAr ? 'اسم المفهوم الفرعي' : 'Sub-concept label'}
          style={{ flex: 1, minWidth: '160px', height: '32px', fontWeight: 700 }}
        />
        <input
          type="text"
          dir="ltr"
          className="lw-input lw-tabular"
          value={node.timestamp}
          onChange={(e) => onUpdate(path, (n) => ({ ...n, timestamp: e.target.value }))}
          placeholder="00:00"
          style={{ width: '72px', height: '32px', textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: '12px', fontWeight: 700, color: 'var(--primary)' }}
        />
        {depth < MAX_EDIT_DEPTH && (
          <button type="button" className="lw-btn lw-btn-sm lw-btn-tinted" onClick={() => onAddChild(path)}>
            <Plus size={12} />
            <span>{isAr ? 'فرع' : 'Child'}</span>
          </button>
        )}
        {depth > 0 && (
          <button
            type="button"
            className="lw-btn lw-btn-icon-sm lw-btn-danger-ghost"
            onClick={() => onRemove(path)}
            aria-label={isAr ? 'حذف العقدة' : 'Remove node'}
          >
            <Trash2 size={13} />
          </button>
        )}
      </div>

      <input
        type="text"
        className="lw-input"
        value={node.summaryAr}
        onChange={(e) => onUpdate(path, (n) => ({ ...n, summaryAr: e.target.value }))}
        placeholder={isAr ? 'شرح مختصر للمفهوم (اختياري)...' : 'Short explanation (optional)...'}
        style={{ height: '31px', fontSize: '12px' }}
      />

      {node.children?.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '4px' }}>
          {node.children.map((child, idx) => (
            <TreeNodeEditor
              key={child.id || idx}
              node={child}
              path={[...path, idx]}
              depth={depth + 1}
              isAr={isAr}
              onUpdate={onUpdate}
              onAddChild={onAddChild}
              onRemove={onRemove}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const WorkspaceMindMapTab = ({
  lesson,
  lang,
  isRtl,
  onJumpToTimestamp,
  onSaveConceptGraph,
  onGenerateAiConceptGraph,
  isStartingAi = false,
}) => {
  const isAr = lang === 'ar';
  const [isEditing, setIsEditing] = useState(false);
  const [treeDraft, setTreeDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const analysisJob = lesson.aiAnalysisJob || null;
  const sttJob = lesson.aiSttJob || null;
  const isAiRunning =
    isStartingAi ||
    ((analysisJob?.status === 'queued' || analysisJob?.status === 'processing') &&
      (!analysisJob?.tasks?.length || analysisJob.tasks.includes('concept_graph'))) ||
    ((sttJob?.status === 'queued' || sttJob?.status === 'processing') &&
      Array.isArray(sttJob?.pendingAnalysisTasks) &&
      sttJob.pendingAnalysisTasks.includes('concept_graph'));
  const aiProgress =
    analysisJob?.status === 'queued' || analysisJob?.status === 'processing'
      ? Math.max(8, Number(analysisJob.progress || 15))
      : sttJob?.status === 'queued' || sttJob?.status === 'processing'
        ? Math.max(6, Math.round(Number(sttJob.progress || 10) * 0.55))
        : 0;

  const canGenerateWithAi =
    Boolean(onGenerateAiConceptGraph) &&
    Boolean(lesson.transcript?.length > 0 || lessonHasAiSource(lesson));
  const nodesTotal = countConceptNodes(lesson.notebookMindMap);

  const handleGenerateAi = async () => {
    if (!onGenerateAiConceptGraph || isAiRunning) return;
    setError('');
    try {
      await onGenerateAiConceptGraph(lesson.id);
    } catch (err) {
      setError(
        err?.message ||
          (isAr ? 'تعذر بدء توليد خريطة المفاهيم بالذكاء الاصطناعي.' : 'Failed to start AI concept map generation.')
      );
    }
  };

  const openEditor = () => {
    setError('');
    if (lesson.notebookMindMap) {
      setTreeDraft(cloneTree(lesson.notebookMindMap));
    } else {
      setTreeDraft({
        id: 'root-1',
        labelAr: lesson.titleAr || (isAr ? 'موضوع الحصة' : 'Lesson Topic'),
        summaryAr: lesson.descriptionAr || '',
        timestamp: '00:00',
        children: [
          {
            id: `node-${Date.now()}-1`,
            labelAr: isAr ? 'المفهوم الأساسي الأول' : 'Key Concept 1',
            summaryAr: '',
            timestamp: '00:00',
            children: [],
          },
        ],
      });
    }
    setIsEditing(true);
  };

  const handleUpdateNode = (path, updater) => {
    setTreeDraft((prev) => (prev ? updateNodeByPath(prev, path, updater) : prev));
  };

  const handleAddChild = (path) => {
    setTreeDraft((prev) =>
      prev
        ? updateNodeByPath(prev, path, (node) => ({
            ...node,
            children: [
              ...(node.children || []),
              {
                id: `node-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                labelAr: '',
                summaryAr: '',
                timestamp: node.timestamp || '00:00',
                children: [],
              },
            ],
          }))
        : prev
    );
  };

  const handleRemoveNode = (path) => {
    setTreeDraft((prev) => (prev ? removeNodeByPath(prev, path) : prev));
  };

  const handleSave = async () => {
    if (!treeDraft) return;
    setError('');
    setSaving(true);
    try {
      const payload = serializeTreeForApi(treeDraft);
      await onSaveConceptGraph(lesson.id, payload);
      setIsEditing(false);
    } catch (err) {
      setError(err?.message || (isAr ? 'تعذر حفظ خريطة المفاهيم.' : 'Failed to save concept graph.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="lw-stage-body">
      {/* Toolbar */}
      <div className="lw-ai-toolbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Share2 size={16} color="var(--primary)" />
          <h3 className="lw-section-title" style={{ margin: 0 }}>
            {isAr ? 'خريطة المفاهيم التفاعلية' : 'Interactive Concept Map'}
          </h3>
          {nodesTotal > 0 && (
            <span className="lw-tab-badge lw-tabular">
              {nodesTotal} {isAr ? 'مفهوم' : 'nodes'}
            </span>
          )}
        </div>

        {!isEditing ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {canGenerateWithAi && (
              <button
                type="button"
                className="lw-btn lw-btn-sm lw-btn-primary"
                disabled={isAiRunning}
                onClick={handleGenerateAi}
              >
                {isAiRunning ? <Loader2 size={13} className="lw-spin" /> : <Sparkles size={13} />}
                <span>
                  {isAiRunning
                    ? isAr
                      ? `جاري البناء (${aiProgress}%)`
                      : `Generating (${aiProgress}%)`
                    : lesson.notebookMindMap
                      ? isAr
                        ? 'إعادة التوليد بالـ AI'
                        : 'Regenerate with AI'
                      : isAr
                        ? 'توليد بالـ AI'
                        : 'Generate with AI'}
                </span>
              </button>
            )}

            <button type="button" className="lw-btn lw-btn-sm" onClick={openEditor}>
              <Edit3 size={13} />
              <span>
                {lesson.notebookMindMap
                  ? isAr
                    ? 'تعديل الهيكل'
                    : 'Edit Tree'
                  : isAr
                    ? 'بناء يدوي'
                    : 'Build Manually'}
              </span>
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              className="lw-btn lw-btn-sm lw-btn-primary"
              disabled={saving}
              onClick={handleSave}
            >
              {saving ? <Loader2 size={13} className="lw-spin" /> : <Save size={13} />}
              <span>{isAr ? 'حفظ الخريطة' : 'Save Map'}</span>
            </button>
            <button
              type="button"
              className="lw-btn lw-btn-icon-sm lw-btn-ghost"
              disabled={saving}
              onClick={() => setIsEditing(false)}
              aria-label={isAr ? 'إلغاء' : 'Cancel'}
            >
              <X size={15} />
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="lw-alert">
          <AlertCircle size={15} />
          <span>{error}</span>
        </div>
      )}

      {isEditing && treeDraft ? (
        <TreeNodeEditor
          node={treeDraft}
          path={[]}
          depth={0}
          isAr={isAr}
          onUpdate={handleUpdateNode}
          onAddChild={handleAddChild}
          onRemove={handleRemoveNode}
        />
      ) : !lesson.notebookMindMap ? (
        <div className="lw-empty-box">
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '11px',
              backgroundColor: 'var(--primary-surface)',
              color: 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Share2 size={20} />
          </div>
          <div style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)' }}>
            {isAr ? 'لا توجد خريطة مفاهيم بعد' : 'No Concept Map Yet'}
          </div>
          <p style={{ margin: 0, maxWidth: '50ch', fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            {isAr
              ? 'ولّد شجرة مفاهيم تفاعلية متفرعة تلقائياً من الحصة والمرفقات بالذكاء الاصطناعي، أو ابنِها يدوياً.'
              : 'Automatically build an interactive hierarchical concept tree from your lesson or attachments, or construct it manually.'}
          </p>
          {canGenerateWithAi && (
            <button
              type="button"
              className="lw-btn lw-btn-primary"
              style={{ marginTop: '6px' }}
              disabled={isAiRunning}
              onClick={handleGenerateAi}
            >
              {isAiRunning ? <Loader2 size={14} className="lw-spin" /> : <Sparkles size={14} />}
              <span>{isAr ? 'توليد خريطة المفاهيم الآن' : 'Generate Concept Map Now'}</span>
            </button>
          )}
        </div>
      ) : (
        <NotebookMindMapCanvas
          key={`${lesson.id}-${lesson.notebookMindMap?.labelAr || ''}-${lesson.notebookMindMap?.children?.length || 0}`}
          treeData={lesson.notebookMindMap}
          lessonTitle={isAr ? lesson.titleAr : lesson.title}
          unitTitle={lesson.unitAr || ''}
          onJumpToTimestamp={onJumpToTimestamp}
          lang={lang}
          isRtl={isRtl}
        />
      )}
    </div>
  );
};
