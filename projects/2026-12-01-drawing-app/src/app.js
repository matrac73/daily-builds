import { canvasToBlob, exportFilename } from './export.js';
import { toCanvasPoint } from './geometry.js';
import { History } from './history.js';
import { TOOLS, clampSize, extendOp, isDrawable, startOp } from './ops.js';
import { drawOp, renderAll } from './render.js';

const SHORTCUTS = { b: 'brush', e: 'eraser', l: 'line', r: 'rect', o: 'ellipse', s: 'star' };

const board = document.querySelector('#board');
const overlay = document.querySelector('#overlay');
const boardCtx = board.getContext('2d');
const overlayCtx = overlay.getContext('2d');
const { width: WIDTH, height: HEIGHT } = board;

const toolButtons = [...document.querySelectorAll('[data-tool]')];
const swatches = [...document.querySelectorAll('[data-color]')];
const colorInput = document.querySelector('#color');
const sizeInput = document.querySelector('#size');
const sizeOutput = document.querySelector('#size-value');
const fillInput = document.querySelector('#fill');
const undoButton = document.querySelector('#undo');
const redoButton = document.querySelector('#redo');
const clearButton = document.querySelector('#clear');
const status = document.querySelector('#status');

const history = new History();
const state = { tool: 'brush', color: colorInput.value, size: clampSize(sizeInput.value) };
let currentOp = null;
let statusTimer;

function announce(message) {
  status.textContent = message;
  status.classList.add('visible');
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => status.classList.remove('visible'), 3000);
}

function refreshControls() {
  for (const button of toolButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.tool === state.tool));
  }
  for (const swatch of swatches) {
    swatch.setAttribute('aria-pressed', String(swatch.dataset.color === state.color));
  }
  colorInput.value = state.color;
  sizeOutput.textContent = `${state.size}px`;
  undoButton.disabled = !history.canUndo;
  redoButton.disabled = !history.canRedo;
  clearButton.disabled = history.isBlank;
}

function repaint() {
  renderAll(boardCtx, history.visibleOps(), WIDTH, HEIGHT);
  refreshControls();
}

function setTool(tool) {
  if (!TOOLS.includes(tool)) return;
  state.tool = tool;
  refreshControls();
}

function setColor(color) {
  state.color = color.toLowerCase();
  if (state.tool === 'eraser') state.tool = 'brush';
  refreshControls();
}

/* ---------- Drawing gestures ---------- */

function pointFromEvent(event) {
  return toCanvasPoint(event.clientX, event.clientY, overlay.getBoundingClientRect(), WIDTH, HEIGHT);
}

function drawPreview() {
  overlayCtx.clearRect(0, 0, WIDTH, HEIGHT);
  if (currentOp && isDrawable(currentOp)) drawOp(overlayCtx, currentOp);
}

overlay.addEventListener('pointerdown', (event) => {
  if (currentOp || event.button !== 0) return;
  overlay.setPointerCapture(event.pointerId);
  currentOp = startOp(state.tool, { ...state, fill: fillInput.checked }, pointFromEvent(event));
  drawPreview();
});

overlay.addEventListener('pointermove', (event) => {
  if (!currentOp || !overlay.hasPointerCapture(event.pointerId)) return;
  extendOp(currentOp, pointFromEvent(event));
  drawPreview();
});

function finishGesture(event) {
  if (!currentOp || !overlay.hasPointerCapture(event.pointerId)) return;
  const op = currentOp;
  currentOp = null;
  drawPreview();
  if (event.type === 'pointerup' && isDrawable(op)) {
    history.push(op);
    drawOp(boardCtx, op);
    refreshControls();
  }
}

overlay.addEventListener('pointerup', finishGesture);
overlay.addEventListener('pointercancel', finishGesture);

/* ---------- Toolbar ---------- */

for (const button of toolButtons) {
  button.addEventListener('click', () => setTool(button.dataset.tool));
}
for (const swatch of swatches) {
  swatch.style.setProperty('--swatch', swatch.dataset.color);
  swatch.addEventListener('click', () => setColor(swatch.dataset.color));
}
colorInput.addEventListener('input', () => setColor(colorInput.value));

sizeInput.addEventListener('input', () => {
  state.size = clampSize(sizeInput.value);
  refreshControls();
});

function undo() {
  if (history.undo()) repaint();
}

function redo() {
  if (history.redo()) repaint();
}

undoButton.addEventListener('click', undo);
redoButton.addEventListener('click', redo);

clearButton.addEventListener('click', () => {
  if (history.isBlank) return;
  history.push({ type: 'clear' });
  repaint();
  announce('Canvas cleared — undo brings it back');
});

/* ---------- Export & share ---------- */

function download(blob, filename) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

async function save(format) {
  const filename = exportFilename(format);
  download(await canvasToBlob(board, format), filename);
  announce(`Saved ${filename}`);
}

async function share() {
  const blob = await canvasToBlob(board, 'png');
  const filename = exportFilename('png');
  const file = new File([blob], filename, { type: blob.type });

  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'My drawing', text: 'Look what I just drew!' });
    } catch (error) {
      if (error.name !== 'AbortError') throw error;
    }
    return;
  }
  if (navigator.clipboard?.write && window.ClipboardItem) {
    await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })]);
    announce('Image copied — paste it into any post or message');
    return;
  }
  download(blob, filename);
  announce(`Sharing is not supported here — saved ${filename} instead`);
}

function guarded(action) {
  return () => action().catch((error) => announce(`Something went wrong: ${error.message}`));
}

document.querySelector('#save-png').addEventListener('click', guarded(() => save('png')));
document.querySelector('#save-jpg').addEventListener('click', guarded(() => save('jpg')));
document.querySelector('#share').addEventListener('click', guarded(share));

/* ---------- Keyboard ---------- */

document.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (event.ctrlKey || event.metaKey) {
    if (key === 'z') {
      event.preventDefault();
      if (event.shiftKey) redo();
      else undo();
    } else if (key === 'y') {
      event.preventDefault();
      redo();
    }
    return;
  }
  if (event.altKey || event.target.matches('input, textarea, select')) return;
  if (key in SHORTCUTS) setTool(SHORTCUTS[key]);
});

repaint();
