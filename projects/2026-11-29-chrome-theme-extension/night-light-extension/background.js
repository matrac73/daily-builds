/**
 * Service worker: decides whether the filter is showing and publishes the
 * overlay colour (or `null`) to storage, where every tab's content script
 * picks it up.
 */
import { normalizeSettings, isActive, overlayColor } from './nightlight.js';

const ALARM = 'night-light-tick';

async function refresh() {
  const { settings } = await chrome.storage.local.get('settings');
  const current = normalizeSettings(settings);
  const tint = isActive(current, new Date()) ? overlayColor(current.intensity) : null;
  await chrome.storage.local.set({ tint });
}

function start() {
  chrome.alarms.create(ALARM, { periodInMinutes: 1 });
  refresh();
}

chrome.runtime.onInstalled.addListener(start);
chrome.runtime.onStartup.addListener(start);
chrome.alarms.onAlarm.addListener(refresh);
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.settings) refresh();
});
