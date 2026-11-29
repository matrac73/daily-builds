import './night-light-controls.js';

const controls = document.querySelector('night-light-controls');

const { settings } = await chrome.storage.local.get('settings');
controls.settings = settings;
controls.addEventListener('change', (event) => {
  chrome.storage.local.set({ settings: event.detail });
});
