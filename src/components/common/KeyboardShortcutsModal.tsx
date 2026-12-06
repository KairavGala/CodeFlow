/**
 * CodeFlow — Keyboard Shortcuts Help Modal
 *
 * Accessible keyboard shortcut reference. Triggered with '?' or via the navbar.
 */

import React, { useEffect } from 'react';
import { useOnboardingStore } from '../../store/onboardingStore.js';
import { Keyboard, X } from 'lucide-react';

interface ShortcutGroup {
  category: string;
  items: Array<{ keyCombo: string[]; description: string }>;
}

const SHORTCUT_GROUPS: ShortcutGroup[] = [
  {
    category: 'Execution & playback',
    items: [
      { keyCombo: ['Ctrl', 'Enter'], description: 'Execute program in Web Worker' },
      { keyCombo: ['Space'], description: 'Play or pause stepping' },
      { keyCombo: ['→'], description: 'Step forward one instruction' },
      { keyCombo: ['←'], description: 'Step backward one instruction' },
      { keyCombo: ['Home'], description: 'Jump to first step' },
      { keyCombo: ['End'], description: 'Jump to last step' },
      { keyCombo: ['Ctrl', 'Shift', 'R'], description: 'Reset execution state' }
    ]
  },
  {
    category: 'Workspace views',
    items: [
      { keyCombo: ['Alt', '1'], description: 'Code view (Editor & Studio split)' },
      { keyCombo: ['Alt', '2'], description: 'Visualise view (Full-width Studio)' },
      { keyCombo: ['Alt', '3'], description: 'Inspect view (Scopes, Stack & Heap)' },
      { keyCombo: ['Alt', '4'], description: 'Console view (Output terminal)' }
    ]
  },
  {
    category: 'General & assistance',
    items: [
      { keyCombo: ['?'], description: 'Toggle keyboard shortcuts' },
      { keyCombo: ['Ctrl', 'I'], description: 'Toggle AI Tutor drawer' },
      { keyCombo: ['Esc'], description: 'Close active dialog' }
    ]
  }
];

export const KeyboardShortcutsModal: React.FC = () => {
  const isOpen = useOnboardingStore((s) => s.isShortcutsOpen);
  const close = useOnboardingStore((s) => s.closeShortcuts);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        close();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, close]);

  if (!isOpen) return null;

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard Shortcuts"
    >
      <div
        className="modal-content"
        style={{
          maxWidth: '720px',
          maxHeight: '90vh'
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 20px',
            borderBottom: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--bg-panel-header)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Keyboard size={16} strokeWidth={1.5} color="var(--accent-cyan)" />
            <h3 style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-primary)', margin: 0 }}>
              Keyboard shortcuts
            </h3>
          </div>

          <button
            type="button"
            onClick={close}
            title="Close (Esc)"
            aria-label="Close keyboard shortcuts"
            className="cf-btn"
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              padding: '4px',
              borderRadius: '6px'
            }}
          >
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>

        {/* Responsive 2-column Grid Content so all 14 shortcuts fit comfortably on laptop heights */}
        <div
          className="shortcuts-grid"
          style={{
            padding: '20px',
            overflowY: 'auto',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '16px',
            alignItems: 'start',
            backgroundColor: 'var(--bg-panel)'
          }}
        >
          {/* Left column: Execution & Playback */}
          <div>{renderGroup(SHORTCUT_GROUPS[0])}</div>

          {/* Right column: Workspace Views + General & Assistance */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {renderGroup(SHORTCUT_GROUPS[1])}
            {renderGroup(SHORTCUT_GROUPS[2])}
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            padding: '12px 20px',
            borderTop: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--bg-panel-header)'
          }}
        >
          <button
            type="button"
            onClick={close}
            className="cf-btn"
            style={{
              height: '32px',
              backgroundColor: 'var(--text-primary)',
              color: 'var(--bg-canvas)',
              border: 'none',
              borderRadius: '8px',
              padding: '0 16px',
              fontSize: '12px',
              fontWeight: 500,
              cursor: 'pointer'
            }}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

function renderGroup(group: ShortcutGroup) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <span
        style={{
          fontSize: '12px',
          fontWeight: 500,
          color: 'var(--text-secondary)'
        }}
      >
        {group.category}
      </span>

      <div
        style={{
          backgroundColor: 'var(--bg-canvas)',
          border: '1px solid var(--border-subtle)',
          borderRadius: '8px',
          overflow: 'hidden'
        }}
      >
        {group.items.map((item, itemIdx) => (
          <div
            key={itemIdx}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              padding: '8px 12px',
              borderBottom:
                itemIdx < group.items.length - 1
                  ? '1px solid var(--border-subtle)'
                  : 'none'
            }}
          >
            <span style={{ fontSize: '12px', color: 'var(--text-primary)' }}>
              {item.description}
            </span>

            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
              {item.keyCombo.map((k, kIdx) => (
                <kbd key={kIdx} className="kbd-keycap">
                  {k}
                </kbd>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
