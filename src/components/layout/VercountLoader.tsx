'use client';

import { useEffect, useSyncExternalStore } from 'react';

const PRODUCTION_HOSTNAME = 'liuhtbupt.github.io';
const SCRIPT_ID = 'prism-vercount-script';
const TOTAL_ID = 'busuanzi_value_site_pv';

function subscribe(onChange: () => void) {
  const total = document.getElementById(TOTAL_ID);
  if (!total) return () => {};
  const observer = new MutationObserver(onChange);
  observer.observe(total, { childList: true, characterData: true, subtree: true });
  return () => observer.disconnect();
}

function readVisits() {
  const value = document.getElementById(TOTAL_ID)?.textContent?.trim();
  return value && /^\d+$/.test(value) ? value : null;
}

export function useSiteVisits() {
  return useSyncExternalStore(subscribe, readVisits, () => null);
}

export default function VercountLoader() {
  useEffect(() => {
    if (window.location.hostname !== PRODUCTION_HOSTNAME) return;
    if (document.getElementById(SCRIPT_ID)) return;

    const script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.src = 'https://events.vercount.one/js';
    script.defer = true;
    document.body.appendChild(script);
  }, []);

  // Vercount holds the original node. Keep it mounted across client-side navigation.
  return <span hidden id={TOTAL_ID} />;
}
