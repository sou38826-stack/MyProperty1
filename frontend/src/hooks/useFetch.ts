import { useState, useEffect } from 'react';

const resolveUrl = (input: string) => {
    // support Vite and CRA env vars
    const BASE = (import.meta && (import.meta as any).env && (import.meta as any).env.VITE_API_URL) || (process.env && process.env.REACT_APP_API_URL) || '';
    if (!BASE) return input;
    // if input is absolute URL, return as-is
    try {
        const u = new URL(input);
        return input;
    } catch (e) {
        // relative -> prepend base
        return `${BASE.replace(/\/$/, '')}${input.startsWith('/') ? '' : '/'}${input}`;
    }
};

export const useFetch = (url: string) => {
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const controller = new AbortController();
        const fetchData = async () => {
            setLoading(true);
            setError(null);
            try {
                const finalUrl = resolveUrl(url);
                // debug log for troubleshooting
                // eslint-disable-next-line no-console
                console.log('[useFetch] finalUrl ->', finalUrl, 'original ->', url);
                const response = await fetch(finalUrl, { signal: controller.signal });
                if (!response.ok) {
                    throw new Error('Network response was not ok');
                }
                const text = await response.text();
                let result: any;
                try {
                    result = text ? JSON.parse(text) : null;
                    // eslint-disable-next-line no-console
                    console.log('[useFetch] parsed JSON result for', finalUrl);
                } catch (e) {
                    // not JSON, return raw text
                    result = text;
                    // eslint-disable-next-line no-console
                    console.warn('[useFetch] response was not JSON for', finalUrl);
                }
                setData(result);
            } catch (err: any) {
                if (err.name === 'AbortError') return;
                setError(err.message || 'Fetch error');
                // eslint-disable-next-line no-console
                console.error('[useFetch] error', err);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
        return () => controller.abort();
    }, [url]);

    return { data, loading, error };
};

export default useFetch;