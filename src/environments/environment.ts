export const environment = {
  production: false,
  // Switch between 'firebase', 'sheets', or 'both' (hybrid dual-sync)
  dataBackend: 'both' as 'firebase' | 'sheets' | 'both',
  gasScriptId: 'AKfycbwWd1_ZxiE7pbb9iSxhyHlDSKBXkV203b7w-gIisAiTIlNeHv2ZESnaZ-LvN5pFXnZr',
  gasScriptUrl: 'https://script.google.com/macros/s/',
  gasScriptExec: '/exec',
  firebaseConfig: {
    projectId: 'hl-engagement-2026',
    appId: '1:49837361479:web:feca45c73ae299787ce462',
    storageBucket: 'hl-engagement-2026.firebasestorage.app',
    apiKey: 'AIzaSyBuKq8rFbvybkJ6T7P_KveltPnsLJKnccc',
    authDomain: 'hl-engagement-2026.firebaseapp.com',
    messagingSenderId: '49837361479'
  },
  eventDate: '2026-03-01T08:00:00+07:00',
  defaultExchangeRateKHR: 4100
};
