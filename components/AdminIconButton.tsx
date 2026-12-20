import React from 'react';

export default function AdminIconButton({ label, children, danger, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string; danger?: boolean }) {
    return (
        <button type="button" aria-label={label} {...props}
            className={'group relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-600 disabled:opacity-50 ' +
                (danger ? 'text-red-700 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-950' : 'text-sky-800 hover:bg-sky-100 dark:text-sky-300 dark:hover:bg-sky-950')}>
            {children}
            <span aria-hidden className="pointer-events-none absolute right-0 bottom-full z-20 hidden w-max rounded-md bg-gray-900 px-2 py-1 text-xs font-medium text-white group-hover:block group-focus-visible:block dark:bg-gray-100 dark:text-gray-900">{label}</span>
        </button>
    );
}
