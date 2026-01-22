import React from 'react';

const LikeBadge = ({ exerciseId, userId, onUpdate }: { exerciseId: string, userId: string, onUpdate: () => void }) => (
  <span className="inline-flex items-center px-2 py-1 bg-indigo-100 dark:bg-indigo-900 text-indigo-600 dark:text-indigo-300 rounded-full text-xs font-bold">
    <i className="fas fa-thumbs-up mr-1"></i> Like
  </span>
);

export default LikeBadge;
