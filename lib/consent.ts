const KEY = 'tech172-consent';
export const getConsent = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
export function setConsentValue(v: 'granted' | 'denied') { try { localStorage.setItem(KEY, v); } catch { /* choice lasts this visit only */ } }
