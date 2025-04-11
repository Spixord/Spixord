import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Button } from './Button';
import '@testing-library/jest-dom/vitest';
import userEvent from '@testing-library/user-event';

describe('Button Component', () => {
    it('renders the button with provided text', () => {
        render(<Button text="Click Me" onClick={() => {}} />);
        expect(screen.getByText('Click Me')).toBeInTheDocument();
    });

    it('calls onClick handler when each button is clicked', async () => {
        const handleClick = vi.fn();

        render(
            <>
                <Button
                    text="Click Me"
                    onClick={handleClick}
                    data-testId="button-1"
                />
                <Button
                    text="Click Me"
                    onClick={handleClick}
                    data-testId="button-2"
                />
                <Button
                    text="Click Me"
                    onClick={handleClick}
                    data-testId="button-3"
                />
            </>
        );

        // Fetch buttons uniquely
        const button1 = screen.getByTestId('button-1');
        const button2 = screen.getByTestId('button-2');
        const button3 = screen.getByTestId('button-3');

        // Click each button
        await userEvent.click(button1);
        await userEvent.click(button2);
        await userEvent.click(button3);

        // Expect clicks to be registered
        expect(handleClick).toHaveBeenCalledTimes(3);
    });

    it('renders forward step icon when isForwardStep is true', () => {
        render(<Button text="Next" onClick={() => {}} isForwardStep />);

        // Find the button
        const button = screen.getByRole('button', { name: /Next/i });

        // Check if an SVG exists inside the button
        const svg = button.querySelector('svg');

        expect(svg).toBeInTheDocument();
    });

    it('renders previous step icon when isPreviousStep is true', () => {
        render(<Button text="Back" onClick={() => {}} isPreviousStep />);
        const button = screen.getByRole('button', { name: /Next/i });

        // Check if an SVG exists inside the button
        const svg = button.querySelector('svg');

        expect(svg).toBeInTheDocument();
    });
});
