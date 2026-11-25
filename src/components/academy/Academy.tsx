/**
 * CodeFlow Academy — Root Academy Component
 * 
 * Orchestrates navigation between the Academy Home curriculum dashboard
 * and the active Lesson View.
 */

import React from 'react';
import { useAcademyStore } from '../../store/academyStore.js';
import { AcademyHome } from './AcademyHome.js';
import { LessonView } from './LessonView.js';

export const Academy: React.FC = () => {
  const view = useAcademyStore((s) => s.view);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        width: '100%',
        overflow: 'hidden',
        backgroundColor: '#0a0e17'
      }}
    >
      {view === 'home' ? <AcademyHome /> : <LessonView />}
    </div>
  );
};
