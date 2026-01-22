import React from 'react';
import { ExerciseDefinition } from '../types';

const ExerciseMediaPreview = ({ ex, viewMode }: { ex: ExerciseDefinition, viewMode: string }) => (
  <div className="w-full h-32 bg-slate-200 dark:bg-slate-700 rounded-xl flex items-center justify-center">
    {ex.imageUrl ? (
      <img src={ex.imageUrl} alt={ex.title} className="object-cover w-full h-full rounded-xl" />
    ) : (
      <span className="text-slate-400">No Image</span>
    )}
  </div>
);

export default ExerciseMediaPreview;
