/** Base rules adopted by every component's shadow root. */
export const sharedStyles = new CSSStyleSheet();

sharedStyles.replaceSync(`
  *, *::before, *::after {
    box-sizing: border-box;
  }

  button {
    font: inherit;
    font-weight: 600;
    color: var(--text);
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 999px;
    padding: 0.55rem 1.1rem;
    cursor: pointer;
    transition: border-color 0.15s, background-color 0.15s, transform 0.1s;
  }

  button:hover:not(:disabled) {
    border-color: var(--accent);
  }

  button:active:not(:disabled) {
    transform: translateY(1px);
  }

  button:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: 2px;
  }

  button:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }

  button.primary {
    color: var(--accent-contrast);
    background: var(--accent);
    border-color: var(--accent);
  }

  code {
    font-family: var(--mono);
    font-size: 0.92em;
    background: var(--surface-alt);
    border: 1px solid var(--border);
    border-radius: 6px;
    padding: 0.05em 0.35em;
  }

  @media (prefers-reduced-motion: reduce) {
    * {
      transition: none !important;
    }
  }
`);
