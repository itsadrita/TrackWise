import React from 'react';

const Button = ({
  variant = 'primary',
  className = '',
  type = 'button',
  ...props
}) => {
  const base =
    'inline-flex items-center justify-center rounded-xl px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-none disabled:opacity-60 disabled:cursor-not-allowed';

  let variantClass = '';
  switch (variant) {
    case 'secondary':
      variantClass =
        'bg-white text-slate-800 border border-slate-200 hover:bg-slate-50';
      break;
    case 'ghost':
      variantClass =
        'bg-transparent text-slate-700 hover:bg-slate-100 border border-transparent';
      break;
    case 'danger':
      variantClass =
        'bg-red-600 text-white hover:bg-red-700';
      break;
    case 'primary':
    default:
      variantClass =
        'bg-indigo-600 text-white hover:bg-indigo-700';
      break;
  }

  return (
    <button
      type={type}
      className={`${base} ${variantClass} ${className}`}
      {...props}
    />
  );
};

export default Button;

