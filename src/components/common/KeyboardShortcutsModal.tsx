/**
 * CodeFlow — Keyboard Shortcuts Help Modal (M9)
 * 
 * Accessible keyboard shortcut cheatsheet. Can be triggered with '?' or
 * via the navigation bar help button.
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
    category: 'Execution & Playback',
    items: [
      { keyCombo: ['Ctrl', 'Enter'], description: 'Execute program in Web Worker' },
      { keyCombo: ['Space'], description: 'Play / Pause stepping playback' },
      { keyCombo: ['→'], description: 'Step forward one instruction' },
      { keyCombo: ['←'], description: 'Step backward one instruction' },
      { keyCombo: ['Home'], description: 'Jump to first step' },
      { keyCombo: ['End'], description: 'Jump to last step' },
      { keyCombo: ['Ctrl', 'Shift', 'R'], description: 'Reset execution state' }
    ]
  },
  {
    category: 'Primary Workspace Views',
    items: [
      { keyCombo: ['Alt', '1'], description: 'Code View (Editor & Visualisation Split)' },
      { keyCombo: ['Alt', '2'], description: 'Visualise View (Full-Width Studio Canvas)' },
      { keyCombo: ['Alt', '3'], description: 'Inspect View (Scopes, Call Stack & Heap)' },
      { keyCombo: ['Alt', '4'], description: 'Console View (Full-Size Output Terminal)' }
    ]
  },
  {
    category: 'General & Assistance',
    items: [
      { keyCombo: ['?'], description: 'Toggle this keyboard shortcuts dialog' },
      { keyCombo: ['Ctrl', 'I'], description: 'Toggle AI Tutor Assistant' },
      { keyCombo: ['Esc'], description: 'Close modals, tooltips or sidebars' }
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
          maxWidth: '560px',
          boxShadow: '0 20px 48px rgba(0, 0, 0, 0.7)'
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '16px 20px',
            borderBottom: '1px solid #1e293b',
            backgroundColor: '#0c111c'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Keyboard size={18} color="#38bdf8" />
            <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#f8fafc', margin: 0 }}>
              Keyboard Shortcuts
            </h3>
          </div>

          <button
            onClick={close}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#64748b',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              padding: '4px'
            }}
            title="Close (Esc)"
            aria-label="Close keyboard shortcuts"
          >
            <X size={16} />
          </button>
        </div>

        {/* Content */}
        <div
          style={{
            padding: '20px',
            maxHeight: '70vh',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '20px'
          }}
        >
          {SHORTCUT_GROUPS.map((group, idx) => (
            <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  color: '#38bdf8',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em'
                }}
              >
                {group.category}
              </span>

              <div
                style={{
                  backgroundColor: '#0a0e17',
                  border: '1px solid #1e293b',
                  borderRadius: '6px',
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
                      padding: '8px 14px',
                      borderBottom:
                        itemIdx < group.items.length - 1
                          ? '1px solid rgba(255, 255, 255, 0.04)'
                          : 'none'
                    }}
                  >
                    <span style={{ fontSize: '12.5px', color: '#cbd5e1' }}>
                      {item.description}
                    </span>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      {item.keyCombo.map((k, kIdx) => (
                        <kbd
                          key={kIdx}
                          style={{
                            backgroundColor: '#1e293b',
                            border: '1px solid #334155',
                            borderRadius: '4px',
                            padding: '2px 7px',
                            fontSize: '11px',
                            fontFamily: 'var(--font-mono, monospace)',
                            color: '#f1f5f9',
                            boxShadow: '0 1px 2px rgba(0,0,0,0.4)'
                          }}
                        >
                          {k}
                        </kbd>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            padding: '12px 20px',
            borderTop: '1px solid #1e293b',
            backgroundColor: '#0a0e17'
          }}
        >
          <button
            onClick={close}
            style={{
              backgroundColor: '#0284c7',
              color: '#ffffff',
              border: 'none',
              borderRadius: '6px',
              padding: '6px 16px',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};
