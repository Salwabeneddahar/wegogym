import React from 'react';

const ViewToggle = ({ mode, onChange }: { mode: 'grid' | 'list', onChange: (m: 'grid' | 'list') => void }) => (
  <div className="flex gap-2">
    <button
      className={`px-3 py-1 rounded-lg font-bold text-xs ${mode === 'grid' ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}
      onClick={() => onChange('grid')}
    >
      Grid
    </button>
    <button
      className={`px-3 py-1 rounded-lg font-bold text-xs ${mode === 'list' ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}
      onClick={() => onChange('list')}
    >
      List
    </button>
  </div>
);

export default ViewToggle;
