import React from 'react';
import Search from '@assets/svg/search';

interface SearchBarProps {
    value?: string;
    onChange?: React.ChangeEventHandler<HTMLInputElement>;
    onSearch?: (query: string) => void;
    placeholder?: string;
    className?: string;
}

export default function SearchBar({
    value,
    onChange,
    onSearch,
    placeholder = 'Search',
    className = '',
}: SearchBarProps) {
    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Enter') {
            onSearch?.(event.currentTarget.value);
        }
    };

    return (
        <div className={`mx-auto w-full max-w-md px-4 ${className}`}>
            <div className="flex w-full items-center gap-2 overflow-hidden rounded-control border border-input bg-surface-raised p-2 transition-colors duration-200 focus-within:ring-2 focus-within:ring-ring">
                <span
                    className="grid shrink-0 place-items-center text-muted-foreground"
                    aria-hidden="true"
                >
                    <Search classname="h-6 w-6 stroke-current" />
                </span>

                <input
                    type="search"
                    id="search"
                    name="search"
                    aria-label="Search"
                    placeholder={placeholder}
                    autoComplete="off"
                    value={value}
                    onChange={onChange}
                    onKeyDown={handleKeyDown}
                    className="w-full min-w-0 bg-transparent font-sans text-sm text-foreground outline-none placeholder:text-muted-foreground"
                />
            </div>
        </div>
    );
}
