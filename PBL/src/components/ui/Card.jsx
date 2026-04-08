import React from 'react';

const Card = ({ children, className = '' }) => {
  return (
    <section
      className={`rounded-2xl border border-slate-200/70 bg-white/80 shadow-sm backdrop-blur px-6 py-6 ${className}`}
    >
      {children}
    </section>
  );
};

export default Card;

