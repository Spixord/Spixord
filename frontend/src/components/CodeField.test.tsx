import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import CodeField from './CodeField';
import userEvent from '@testing-library/user-event';

describe('CodeField Component', () => {
    it('renders six input fields', () => {
        render(<CodeField onOtpChange={vi.fn()} />);
        const inputs = screen.getAllByRole('textbox');
        expect(inputs.length).toBe(6);
    });

    it('focuses the first input on mount', () => {
        render(<CodeField onOtpChange={vi.fn()} />);
        const inputs = screen.getAllByRole('textbox');
        expect(document.activeElement).toStrictEqual(inputs[0]);
    });

    it('allows only numeric input', () => {
        render(<CodeField onOtpChange={vi.fn()} />);
        const input = screen.getAllByRole('textbox')[0];
        fireEvent.change(input, { target: { value: 'a' } });
        expect(input).toHaveValue(''); // Should not accept non-numeric input
    });

    it('moves focus to the next input on valid entry', () => {
        render(<CodeField onOtpChange={vi.fn()} />);
        const inputs = screen.getAllByRole('textbox');
        fireEvent.change(inputs[0], { target: { value: '5' } });
        expect(document.activeElement).toBe(inputs[1]);
    });

    it('handles backspace navigation correctly', async () => {
        const user = userEvent.setup();
        render(<CodeField onOtpChange={vi.fn()} />);
        const inputs = screen.getAllByRole('textbox');

        // Type first number
        await user.type(inputs[0], '5');

        await waitFor(() => {
            expect(inputs[0]).toHaveValue('5');
            expect(inputs[0]).toHaveAttribute('tabIndex', '-1');
            expect(inputs[1]).toHaveAttribute('tabIndex', '0');
        });

        // Type second number
        await user.type(inputs[1], '3');

        await waitFor(() => {
            expect(inputs[1]).toHaveValue('3');
            expect(inputs[1]).toHaveAttribute('tabIndex', '-1');
            expect(inputs[2]).toHaveAttribute('tabIndex', '0');
        });

        // Press backspace on third input (which is now focused)
        await user.keyboard('{Backspace}');

        await waitFor(() => {
            expect(inputs[1]).toHaveValue('');
            expect(inputs[1]).toHaveAttribute('tabIndex', '0');
            expect(inputs[2]).toHaveAttribute('tabIndex', '-1');
        });
    });

    it('calls onOtpChange with the correct OTP when inputs are filled', () => {
        const onOtpChangeMock = vi.fn();
        render(<CodeField onOtpChange={onOtpChangeMock} />);

        const inputs = screen.getAllByRole('textbox') as HTMLInputElement[];

        // Simulate typing '1', '2', '3', '4', '5', '6' into the inputs
        fireEvent.change(inputs[0], { target: { value: '1' } });
        fireEvent.change(inputs[1], { target: { value: '2' } });
        fireEvent.change(inputs[2], { target: { value: '3' } });
        fireEvent.change(inputs[3], { target: { value: '4' } });
        fireEvent.change(inputs[4], { target: { value: '5' } });
        fireEvent.change(inputs[5], { target: { value: '6' } });
        console.log('Mock calls:', onOtpChangeMock.mock.calls); // Debug log

        // Verify that onOtpChange was called with the correct OTP
        expect(onOtpChangeMock).toHaveBeenCalledWith('123456');
    });
});
