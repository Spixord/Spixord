import React, {
    useCallback,
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
} from 'react';
import { createPortal } from 'react-dom';

export interface ContextMenuItem {
    label: string;
    onSelect: () => void;
    disabled?: boolean;
}

interface Anchor {
    x: number;
    y: number;
    trigger: HTMLElement;
    fromClick: boolean;
}

export function useContextMenu<T>() {
    const [state, setState] = useState<(Anchor & { data: T }) | null>(null);

    // Use for both onContextMenu (right click) and onClick (button)
    const open = (e: React.MouseEvent<HTMLElement>, data: T) => {
        e.preventDefault();
        e.stopPropagation();
        const trigger = e.currentTarget;

        if (e.type === 'contextmenu') {
            setState({
                x: e.clientX,
                y: e.clientY,
                trigger,
                fromClick: false,
                data,
            });
            return;
        }

        const rect = trigger.getBoundingClientRect();
        setState((prev) =>
            prev?.trigger === trigger
                ? null
                : {
                      x: rect.left,
                      y: rect.bottom + 4,
                      trigger,
                      fromClick: true,
                      data,
                  }
        );
    };

    const close = useCallback(() => setState(null), []);

    return { state, open, close };
}

const getEnabled = (root: HTMLElement | null) =>
    Array.from(
        root?.querySelectorAll<HTMLElement>(
            '[role="menuitem"]:not(:disabled)'
        ) ?? []
    );

const Menu: React.FC<{
    anchor: Anchor;
    items: ContextMenuItem[];
    onClose: () => void;
}> = ({ anchor, items, onClose }) => {
    const ref = useRef<HTMLDivElement>(null);
    const [pos, setPos] = useState({ left: anchor.x, top: anchor.y });

    // Clamp inside the viewport before paint, then focus the first item
    useLayoutEffect(() => {
        const { width, height } = ref.current!.getBoundingClientRect();
        const pad = 8;
        setPos({
            left: Math.max(
                pad,
                Math.min(anchor.x, window.innerWidth - width - pad)
            ),
            top: Math.max(
                pad,
                Math.min(anchor.y, window.innerHeight - height - pad)
            ),
        });
        getEnabled(ref.current)[0]?.focus();
    }, [anchor.x, anchor.y]);

    useEffect(() => {
        const onPointerDown = (e: PointerEvent) => {
            const target = e.target as Node;
            if (ref.current?.contains(target)) return;
            // Let the kebab button's own click toggle the menu closed
            if (anchor.fromClick && anchor.trigger.contains(target)) return;
            onClose();
        };
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                onClose();
                anchor.trigger.focus();
            }
        };

        document.addEventListener('pointerdown', onPointerDown, true);
        document.addEventListener('keydown', onKeyDown);
        window.addEventListener('scroll', onClose, true);
        window.addEventListener('resize', onClose);
        window.addEventListener('blur', onClose);
        return () => {
            document.removeEventListener('pointerdown', onPointerDown, true);
            document.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('scroll', onClose, true);
            window.removeEventListener('resize', onClose);
            window.removeEventListener('blur', onClose);
        };
    }, [anchor, onClose]);

    const handleKeyDown = (e: React.KeyboardEvent) => {
        const els = getEnabled(ref.current);
        const i = els.indexOf(document.activeElement as HTMLElement);
        const focusAt = (n: number) => {
            e.preventDefault();
            els[(n + els.length) % els.length]?.focus();
        };

        if (e.key === 'ArrowDown') focusAt(i + 1);
        else if (e.key === 'ArrowUp') focusAt(i < 0 ? els.length - 1 : i - 1);
        else if (e.key === 'Home') focusAt(0);
        else if (e.key === 'End') focusAt(els.length - 1);
        else if (e.key === 'Tab') {
            e.preventDefault();
            onClose();
            anchor.trigger.focus();
        }
    };

    return (
        <div
            ref={ref}
            role="menu"
            aria-orientation="vertical"
            onKeyDown={handleKeyDown}
            onContextMenu={(e) => e.preventDefault()}
            style={{ left: pos.left, top: pos.top }}
            className="fixed z-50 min-w-40 rounded-control border border-border bg-popover p-1 text-popover-foreground shadow-card"
        >
            {items.map((item) => (
                <button
                    key={item.label}
                    type="button"
                    role="menuitem"
                    tabIndex={-1}
                    disabled={item.disabled}
                    onMouseEnter={(e) => e.currentTarget.focus()}
                    onClick={() => {
                        onClose();
                        anchor.trigger.focus();
                        item.onSelect();
                    }}
                    className="flex w-full items-center rounded-md px-3 py-2 text-left text-sm outline-none hover:bg-surface focus:bg-surface disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {item.label}
                </button>
            ))}
        </div>
    );
};

export const ContextMenu: React.FC<{
    anchor: Anchor | null;
    items: ContextMenuItem[];
    onClose: () => void;
}> = ({ anchor, items, onClose }) =>
    anchor
        ? createPortal(
              <Menu anchor={anchor} items={items} onClose={onClose} />,
              document.body
          )
        : null;
