const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

function build(element, attributes, children) {
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  element.append(...children);
  return element;
}

/** Create an HTML element. String children become text nodes, so they are never parsed as markup. */
export function html(tag, attributes = {}, ...children) {
  return build(document.createElement(tag), attributes, children);
}

/** Create an SVG element. */
export function svg(tag, attributes = {}, ...children) {
  return build(document.createElementNS(SVG_NAMESPACE, tag), attributes, children);
}

const baseStyles = `
  :host { display: block; }
  *, *::before, *::after { box-sizing: border-box; }
  [hidden] { display: none !important; }
  h2 { margin: 0 0 1rem; font-size: 1.05rem; font-weight: 650; }
  p { margin: 0; }
  button, input { font: inherit; }
  button {
    min-height: 2.5rem;
    padding: 0.45rem 1rem;
    border: 1px solid var(--border-strong);
    border-radius: 8px;
    background: var(--surface);
    color: var(--text);
    font-weight: 550;
    cursor: pointer;
  }
  button:hover:not(:disabled) { background: var(--hover); }
  button:disabled { opacity: 0.5; cursor: not-allowed; }
  button.primary { border-color: transparent; background: var(--accent); color: var(--on-accent); }
  button.primary:hover:not(:disabled) { background: var(--accent-hover); }
  :focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  .muted { color: var(--text-muted); font-size: 0.875rem; }
`;

/** Attach a shadow root holding the shared styles, the component's own styles and its markup. */
export function attachTemplate(host, styles, markup) {
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>${baseStyles}${styles}</style>${markup}`;
  return root;
}

/** Dispatch a bubbling event that can be heard outside the component's shadow root. */
export function emit(host, type, detail) {
  host.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true, detail }));
}
