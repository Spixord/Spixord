export const fmtDate = (iso: string | null): string =>
    iso ? new Date(iso).toLocaleString() : '—';

export const ageOf = (iso: string | null): string => {
    if (!iso) return '—';
    const hours = (Date.now() - new Date(iso).getTime()) / 36e5;
    return hours < 48 ? `${Math.round(hours)}h` : `${Math.round(hours / 24)}d`;
};
