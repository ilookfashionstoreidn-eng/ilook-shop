import { useEffect, useState } from 'react';

/**
 * True when we should avoid optional motion/work: the user asked for reduced
 * motion, the browser reports Data Saver, a slow (2g/3g) connection, or a
 * device with little memory / few CPU cores. Used to switch off autoplay
 * carousels, background polling frequency, hover-zoom etc.
 */
export function detectLowEnd() {
    if (typeof window === 'undefined') return false;
    const nav = window.navigator || {};
    const conn = nav.connection || {};
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const slowNet = conn.saveData || /(^|-)2g|3g/.test(conn.effectiveType || '');
    const weakHw = (nav.deviceMemory && nav.deviceMemory <= 2) || (nav.hardwareConcurrency && nav.hardwareConcurrency <= 4);
    return Boolean(reducedMotion || slowNet || weakHw);
}

export default function useLowEndDevice() {
    const [lowEnd, setLowEnd] = useState(false);
    useEffect(() => setLowEnd(detectLowEnd()), []);
    return lowEnd;
}

/** True while the tab is visible — pause timers/polling in background tabs. */
export function usePageVisible() {
    const [visible, setVisible] = useState(typeof document === 'undefined' ? true : !document.hidden);
    useEffect(() => {
        const onChange = () => setVisible(!document.hidden);
        document.addEventListener('visibilitychange', onChange);
        return () => document.removeEventListener('visibilitychange', onChange);
    }, []);
    return visible;
}
