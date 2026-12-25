import { useCallback, useEffect, useState } from 'react';
import { AdminApiError, adminGraphQL } from './adminClient';

export function useAdminQuery<T>(
    query: string,
    variables: Record<string, unknown> = {}
) {
    const [data, setData] = useState<T | null>(null);
    const [error, setError] = useState<AdminApiError | null>(null);
    const [loading, setLoading] = useState(true);
    const [tick, setTick] = useState(0);
    const key = JSON.stringify(variables);

    useEffect(() => {
        const controller = new AbortController();
        setLoading(true);
        adminGraphQL<T>(query, JSON.parse(key), controller.signal)
            .then((d) => {
                setData(d);
                setError(null);
            })
            .catch((e) => {
                if (controller.signal.aborted) return;
                setError(
                    e instanceof AdminApiError
                        ? e
                        : new AdminApiError('Unexpected error')
                );
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false);
            });
        return () => controller.abort();
    }, [query, key, tick]);

    const refetch = useCallback(() => setTick((t) => t + 1), []);
    return { data, error, loading, refetch };
}
