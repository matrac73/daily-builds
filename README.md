# Dynamic CSS Variables

A tiny login form that is restyled at runtime purely by rewriting CSS custom properties from JavaScript.

## Features

- **Login form** with User ID and Password text boxes, `Login` and `Cancel` buttons. Text boxes are white by default.
- **Warning state** (light yellow): the field is empty or contains whitespace.
- **Error state** (light red): the value is well-formed but doesn't match `testuser` / `mypassword`.
- **Cancel** clears both text boxes and removes every override, so the fields fall back to the stylesheet defaults.
- **Bonus:** the border colour, font size and font family of the text box change too.
- **Live variables panel:** shows the current value of each `--field-*` variable per field, and whether it comes from the `:root` default or an inline override.
- Accessible: labelled inputs, `aria-invalid`, a polite live region for messages, focus moves to the first invalid field, reduced-motion friendly.
- No dependencies, no build step.

## How it works

The stylesheet declares four variables on `:root` and the inputs consume them:

```css
:root {
  --field-bg: white;
  --field-border: #b6bcc8;
  --field-font-size: 1rem;
  --field-font-family: system-ui, sans-serif;
}

.field input {
  background-color: var(--field-bg);
  border: 2px solid var(--field-border);
  font-size: var(--field-font-size);
  font-family: var(--field-font-family);
}
```

On `Login`, each field is validated and its status is turned into overrides set on the field's wrapper element:

```js
wrapper.style.setProperty('--field-bg', 'lightyellow'); // warning
wrapper.style.removeProperty('--field-bg');             // back to the :root default
```

Because custom properties inherit, each field is restyled independently without touching a single class or colour declaration.

## Quick start

ES modules need to be served over HTTP, so use any static server from the repository root:

```sh
git clone <repository-url> dynamic-css-variables
cd dynamic-css-variables
npx serve .
# or: python -m http.server 8000
```

Then open the URL printed by the server (e.g. <http://localhost:8000>).

## Usage examples

| User ID      | Password      | Result                                                       |
| ------------ | ------------- | ------------------------------------------------------------ |
| `testuser`   | `mypassword`  | "Login successful." Both boxes keep their default style.     |
| *(empty)*    | `mypassword`  | "User ID is required." User ID box turns light yellow.       |
| `test user`  | `mypassword`  | "User ID must not contain spaces." Light yellow.             |
| `someone`    | `mypassword`  | "User ID is incorrect." User ID box turns light red.         |
| `testuser`   | `nope`        | "Password is incorrect." Password box turns light red.       |

Press `Cancel` at any time to clear the form and restore the white text boxes.

## Project structure

```
index.html            Page markup: form, feedback region, live variables table
styles.css            Variable defaults on :root and all styling
src/
  validate.js         Pure validation rules (no DOM)
  theme.js            Status -> custom property overrides, and how to apply them
  app.js              DOM wiring: submit/reset handlers, variables panel
test/
  validate.test.js    Validation rules
  theme.test.js       Override mapping and set/remove behaviour
```

## Tests

The core logic is DOM-free and tested with Node's built-in test runner (Node 20+):

```sh
npm test
```

## License

[MIT](./LICENSE) © 2026 Mathieu Ract

> Built autonomously by [Claude Code](https://claude.com/claude-code) from the [florinpop17/app-ideas](https://github.com/florinpop17/app-ideas/blob/master/Projects/1-Beginner/Dynamic-CSSVar-app.md) idea bank.
