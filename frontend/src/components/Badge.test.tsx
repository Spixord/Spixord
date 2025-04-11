import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import Badge from './Badge';
import '@testing-library/jest-dom/vitest';

describe('Badge Component', () => {
    it('renders text correctly', () => {
        render(<Badge text="Error" variant="error" />);
        expect(screen.getByText('Error')).toBeInTheDocument();
    });

    it('applies the correct styles based on variant', () => {
        render(
            <>
                <Badge text="Success" variant="success" />
            </>
        );

        //screen.debug();
        const badgeElements = screen.getAllByTestId('badge');

        // Select the last badge (which corresponds to the "Success" text)
        const badgeElement = badgeElements[badgeElements.length - 1];

        // console.log('Badge Element Class:', badgeElement?.className); // Debugging

        expect(badgeElement).toHaveClass('bg-green-500');
        expect(badgeElement).toHaveClass('text-white');
    });

    it('renders with an icon', () => {
        const TestIcon = () => <span data-testid="icon">⭐</span>;
        render(<Badge text="Info" icon={<TestIcon />} variant="info" />);
        expect(screen.getByTestId('icon')).toBeInTheDocument();
    });

    it('applies bordered styles when isBordered is true', () => {
        render(<Badge text="Warning" variant="warning" isBordered={true} />);
        const badgeElements = screen.getAllByTestId('badge');

        // Find the correct badge by text content
        const badgeElement = badgeElements.find((el) =>
            (el.textContent as string).includes('Warning')
        );

        expect(badgeElement).toHaveClass('border');
        expect(badgeElement).toHaveClass('border-orange-500');
        expect(badgeElement).toHaveClass('text-orange-500');
    });

    it('calls onClick when clicked', async () => {
        const handleClick = vi.fn();
        render(
            <Badge text="Default" variant="default" onClick={handleClick} />
        );
        const badgeElement = screen.getByText('Default');
        await userEvent.click(badgeElement);
        expect(handleClick).toHaveBeenCalledTimes(1);
    });
});
