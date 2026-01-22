import React from 'react';

const FavoriteButton = ({ isFavorited, onClick }: { isFavorited: boolean, onClick: (e: React.MouseEvent) => void }) => (
  <button
    className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${isFavorited ? 'bg-rose-500 text-white' : 'bg-slate-100 dark:bg-slate-800 text-rose-400'}`}
    onClick={onClick}
    aria-label="Favorite"
  >
    <i className={`fas fa-heart${isFavorited ? '' : '-o'}`}></i>
  </button>
);

export default FavoriteButton;
