import { store } from './store.js';
import '../night-light-extension/night-light-controls.js';
import './components/preset-gallery.js';
import './components/theme-editor.js';
import './components/vision-switch.js';
import './components/browser-preview.js';
import './components/contrast-report.js';
import './components/night-overlay.js';
import './components/export-panel.js';

// <night-light-controls> is shared with the extension popup and knows nothing
// about the store, so it is wired up here.
const nightControls = document.querySelector('night-light-controls');
nightControls.settings = store.state.night;
nightControls.addEventListener('change', (event) => store.update({ night: event.detail }));
