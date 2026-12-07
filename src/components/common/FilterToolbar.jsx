/**
 * Motafawweq — Canonical Unified FilterToolbar
 * Shared search bar + segmented filter tabs + optional extra controls.
 * Use across ALL list/catalog pages alongside <Pagination /> and <PageHeader />.
 */
import React from 'react';
import { Search, X } from 'lucide-react';

export const FilterToolbar = ({
  searchValue,
  onSearchChange,
  searchPlaceholder,
  tabs = [],
  activeTab,
  onTabChange,
  extra = null,
  lang = 'ar',
  style = {},
  id,
}) => {
  const isAr = lang === 'ar';
  const showSearch = typeof onSearchChange === 'function';

  return (
    <div
      id={id}
      className="ft-root"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px',
        padding: '12px 14px',
        borderRadius: '16px',
        backgroundColor: 'var(--bg-surface-elevated)',
        border: '1px solid var(--border-subtle)',
        boxShadow: 'var(--shadow-xs)',
        marginBottom: '20px',
        direction: isAr ? 'rtl' : 'ltr',
        ...style,
      }}
    >
      {/* Unified Search Input */}
      {showSearch && (
        <div
          className="ft-search"
          style={{
            position: 'relative',
            flex: '1 1 200px',
            minWidth: 0,
            width: '100%',
            maxWidth: '400px',
          }}
        >
          <Search
            size={15}
            style={{
              position: 'absolute',
              top: '50%',
              transform: 'translateY(-50%)',
              insetInlineStart: '12px',
              color: 'var(--text-muted)',
              pointerEvents: 'none',
            }}
          />
          <input
            type="text"
            value={searchValue || ''}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder || (isAr ? 'ابحث هنا...' : 'Search...')}
            style={{
              width: '100%',
              paddingBlock: '9px',
              paddingInlineStart: '36px',
              paddingInlineEnd: searchValue ? '32px' : '12px',
              borderRadius: '11px',
              border: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-subtle)',
              color: 'var(--text-primary)',
              fontSize: '13px',
              fontFamily: 'inherit',
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />
          {searchValue && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label={isAr ? 'مسح البحث' : 'Clear search'}
              style={{
                position: 'absolute',
                top: '50%',
                transform: 'translateY(-50%)',
                insetInlineEnd: '8px',
                border: 'none',
                background: 'transparent',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '3px',
              }}
            >
              <X size={14} />
            </button>
          )}
        </div>
      )}

      {/* Segmented Filter Tabs + Optional Extra Controls */}
      {(tabs.length > 0 || extra) && (
        <div
          className="ft-controls"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            flexWrap: 'wrap',
            maxWidth: '100%',
          }}
        >
          {tabs.length > 0 && (
            <div
              role="tablist"
              className="ft-tablist"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '4px',
                borderRadius: '12px',
                backgroundColor: 'var(--bg-subtle)',
                border: '1px solid var(--border-subtle)',
                flexWrap: 'wrap',
                maxWidth: '100%',
              }}
            >
              {tabs.map((tab) => {
                const isActive = activeTab === tab.id;
                const accentColor = tab.highlight ? '#059669' : 'var(--primary)';
                const accentBg = tab.highlight
                  ? 'rgba(5, 150, 105, 0.14)'
                  : 'var(--primary-surface)';
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => onTabChange?.(tab.id)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '6px 12px',
                      borderRadius: '9px',
                      border: 'none',
                      backgroundColor: isActive ? 'var(--bg-surface-elevated)' : 'transparent',
                      color: isActive ? (tab.highlight ? '#059669' : 'var(--text-primary)') : 'var(--text-secondary)',
                      fontSize: '12.5px',
                      fontWeight: isActive ? '800' : '600',
                      cursor: 'pointer',
                      boxShadow: isActive ? 'var(--shadow-xs)' : 'none',
                      transition: 'all 0.15s ease',
                      whiteSpace: 'nowrap',
                      fontFamily: 'inherit',
                    }}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                    {tab.count !== undefined && (
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: '800',
                          padding: '1px 7px',
                          borderRadius: '999px',
                          backgroundColor: isActive ? accentBg : 'var(--bg-hover)',
                          color: isActive ? accentColor : 'var(--text-muted)',
                        }}
                      >
                        {tab.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {extra}
        </div>
      )}
    </div>
  );
};

export default FilterToolbar;
