import React from 'react';
//import { render, screen } from "@testing-library/react";
import { Tab } from './Tab';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';

describe('Tab Component', () => {
    it('renders text correctly', () => {
        render(<Tab text="Home" isActive={false} onClick={() => {}} />);
        expect(screen.getByText('Home')).toBeInTheDocument();
    });

    it('applies active class when isActive is true', () => {
        render(<Tab text="Dashboard" isActive={true} onClick={() => {}} />);
        const tabElement = screen.getByText('Dashboard');
        expect(tabElement).toHaveClass('bg-neutral-100');
        expect(tabElement).toHaveClass('shadow-[inset_0_-2px_0_0_#3b82f6]');
    });

    it('applies hover styles when hovered and isActive is false', async () => {
        render(<Tab text="Settings" isActive={false} onClick={() => {}} />);
        const tabElement = screen.getByText('Settings');

        // Simulate hover
        await userEvent.hover(tabElement);

        // Check if hover styles are applied (box shadow)
        expect(tabElement).toHaveClass('hover:cursor-pointer');
        expect(tabElement).toHaveClass(
            'hover:shadow-[inset_0_-2px_0_0_#3b82f6]'
        );

        // Simulate unhover
        await userEvent.unhover(tabElement);

        // Ensure the hover effect is removed
        expect(tabElement).not.toHaveClass('shadow-[inset_0_-2px_0_0_#3b82f6]');
    });

    it('calls onClick when clicked', async () => {
        const handleClick = vi.fn();
        render(<Tab text="Profile" isActive={false} onClick={handleClick} />);
        const tabElement = screen.getByText('Profile');
        await userEvent.click(tabElement);
        expect(handleClick).toHaveBeenCalledTimes(1);
    });

    it('renders with an icon', () => {
        const TestIcon = () => <span data-testid="icon">🔍</span>;
        render(
            <Tab
                text="Search"
                icon={<TestIcon />}
                isActive={false}
                onClick={() => {}}
            />
        );
        expect(screen.getByTestId('icon')).toBeInTheDocument();
    });
});
