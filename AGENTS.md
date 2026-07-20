# carlos-birthday-rsvp

A static, two-page RSVP website for a 60th birthday party. Guests view the invitation (`index.html`), fill out the RSVP form, and (on the hosted deployment) are confirmed via `thank-you.html`.

There is no build step, package manager, framework, test suite, or lint config — just plain HTML/CSS. The form is wired for [Netlify Forms](https://docs.netlify.com/forms/setup/) (`data-netlify="true"` in `index.html`).

## Cursor Cloud specific instructions

- Run locally with any static file server. Simplest: `python3 -m http.server 8080` from the repo root, then open `http://localhost:8080/`. Python 3 is preinstalled; no dependencies to install.
- There are no tests, lint, or build commands in this repo. "Building" is a no-op (static files are served as-is).
- Netlify Forms is a hosted-only feature. Locally the form POST is not processed: `python3 -m http.server` returns `501`, and `netlify dev` in simple static mode returns `405`. Actual form submission/persistence can only be exercised on a deployed Netlify site. When testing locally, verify the form UI/validation and view the confirmation at `/thank-you.html` directly instead of expecting the POST to redirect.
