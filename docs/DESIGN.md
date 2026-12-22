# Design notes

Short notes on why the project is built the way it is.

## Client and server are separate
`website/client` (React + Vite) and `website/server` (Express) have their own dependencies and can be deployed
independently. In development Vite proxies `/api` to the server on port 3001. In production the server also
serves the built client from `website/client/dist`.

The server is split MVC-style (routes, controllers, models, views, middleware, config). It's a small API, but
this keeps each concern in one place and makes it easy to add endpoints or swap the JSON file for a database.

## Sections are registered in one file
A 7B model can't reliably search a codebase, so I made the layout predictable instead. Every section lives in
`client/src/sections/<Name>/<Name>.jsx` and `.css`, and `sections/index.js` lists them in page order.
Plain Python can then find the right files and register new sections, and the model only does what it's good at:
writing or rewriting one component. The navbar is built from the same list, so a new section gets a nav link
automatically.

## The model returns whole files, not patches
Small models produce broken diffs. Full files are easy to parse, compile-check and diff against the original
ourselves.

## Colours come from one place
All colours, shadows and fonts are CSS variables in `client/src/styles/global.css`. Sections never hardcode
colours, so a request like "change the colour scheme to green" is a single-file edit, and the prompt tells the
model to use the variables.

## No animation
The site is intentionally static: no scroll-reveal, transitions or motion, so every section is always fully visible and nothing
flickers or shifts. Navigation jumps instantly to a section.

## Navigation without hash routing
In-page links use a small `goTo()` helper that smooth-scrolls to a section without changing the URL.

## How the agent avoids unintended changes
1. The agent finds files from the section registry, never from the model.
2. Only the target section's files are sent to the model and replaced.
3. Output is checked before writing: allowed imports only, the section's root `id` kept, a guard against
   truncated files, and the JSX compiled with esbuild.
4. After writing, `vite build` has to pass, and every file under `client/src` is hashed before and after.
   Anything changed outside the expected files triggers an automatic rollback.
5. Each change is backed up first, so `undo` always works.

If the model's intent JSON is malformed, a keyword match picks the target instead of failing.

## Model providers
Ollama (default, local), Gemini, Claude and OpenRouter sit behind one `chat()` method using only the standard
library. Temporary errors such as 503 or 429 are retried with backoff.

## Known limits
- One section per request.
- Navbar and footer edits aren't supported through the chatbot.
- Quality depends on the model; a cloud model gives richer sections than the local 7B one.
- Verification covers syntax, build and file scope. There's no visual regression testing.
