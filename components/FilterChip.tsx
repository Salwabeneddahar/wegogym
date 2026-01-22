import React from 'react';

const FilterChip = ({ label, isActive, onClick, icon }: { label: string, isActive: boolean, onClick: () => void, icon?: string }) => (
  <button
    className={`px-4 py-2 rounded-full font-bold text-xs transition-all border ${isActive ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white dark:bg-slate-900 text-slate-500 border-slate-200 dark:border-slate-700'} flex items-center gap-2`}
    onClick={onClick}
  >
    {icon && <i className={`fas ${icon}`}></i>}
    {label}
  </button>
);

export default FilterChip;
