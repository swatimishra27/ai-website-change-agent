# AI Website Change Agent

I built a small landing page for a made-up coffee roaster called Ember & Oak, and a Python chatbot that lives in the terminal. You tell the chatbot what you want changed ("add a testimonials section", "make the hero navy blue"), a language model writes the code, and the chatbot edits the real React files. Vite hot-reloads, so the change shows up in the browser straight away.

## What it's built with

- **Client:** React 18 with Vite, plain CSS
- **Server:** Node.js with Express. It handles the contact form and serves the built client
- **Agent:** Python 3.12, standard library only (no pip installs)
- **Model:** Ollama running `qwen2.5-coder:7b` by default. Gemini, Claude (Anthropic API) or OpenRouter work too if you have a key

## Project layout

```
website/
  client/    the React app
  server/    the Express API, organised MVC-style:
    src/config/        env-driven settings
    src/routes/        URL -> controller wiring
    src/controllers/   request handling
    src/models/        validation + storage (messages.json)
    src/views/         JSON response shapes
    src/middleware/    404 + error handling
    src/app.js         builds the Express app, server.js starts it
    tests/             API tests (node --test)
agent/       the terminal chatbot
docs/        notes on why I made certain decisions
```

The page has ten sections: hero, an origins ticker, our story, coffee, a shop with a working bag, the roasting process, reviews, FAQ, a call-to-action band and the contact form. The look is built on Cormorant Garamond (headings) and Jost (body). The page is deliberately static, with no animations or transitions. Photos (in `website/client/public/images/`) come from Unsplash, free under the Unsplash License: beans by Indra Projects, roaster by Ichsan Chairul, the barista shots by Yasin Onus, the burlap sack by Sergey Kotenev, the pour-over by Faris Ristiansyah the office tap by Chase Chappell, and the shop shots by Goran Ivos, Brandi Alexandra, Arwen and Ashkan Forouzani. Shop prices are in Indian rupees (₹). The footer has social icons, quick links, opening hours, trust badges and a newsletter signup. The contact form and newsletter are validated on both the client and the server.

Inside the client, each section of the page (Hero, About, Services, Contact) has its own folder with a `.jsx` and a `.css` file. `src/sections/index.js` lists them in page order. I did this on purpose: the agent never has to guess where code lives, it just looks the section up in that list.

## Getting it running

You need Node.js, Python 3.12+, and either Ollama or an API key.

Install once:

```bash
cd website/client && npm install
cd ../server && npm install
```

Then use three terminals.

Terminal 1, the server (http://localhost:3001):

```bash
cd website/server
npm run dev
```

Terminal 2, the client (http://localhost:5173, open this one in the browser):

```bash
cd website/client
npm run dev
```

Terminal 3, the chatbot:

```bash
cd agent
python chatbot.py
```

For the model:

- **Ollama:** run `ollama pull qwen2.5-coder:7b` once. The agent finds it on its own.
- **Gemini / Claude / OpenRouter:** copy `agent/.env.example` to `agent/.env` and fill in the key (`GEMINI_API_KEY`, `ANTHROPIC_API_KEY` or `OPENROUTER_API_KEY`). Switch with `LLM_PROVIDER=...` in that file or `python chatbot.py --provider claude`.

You can also run a single request without the chat loop: `python chatbot.py -r "add a FAQ section"`.

## Things to try

```
add a testimonials section with three customer quotes after the coffee section
change the hero background to deep navy blue with a gold headline
make the contact section background light gray
```

Other commands inside the chat: `sections` lists what's on the page, `diff` shows the last change, `undo` rolls it back, `quit` exits.

## How a request is handled

1. The model reads the request and decides whether it's a new section or an edit to an existing one. If its answer is malformed, a simple keyword match takes over.
2. The agent works out which files are involved from the section list.
3. The model gets only those files and returns the full updated versions.
4. Before anything is written, the agent checks the output: no unexpected imports, the section id is still there, the file wasn't cut short, and the JSX actually compiles.
5. It backs up `src/`, writes the files, runs a Vite build, and compares file hashes to make sure nothing outside the expected files changed. If any step fails, it restores the backup.

I put in the extra checks because a 7B model will sometimes drop half a file or invent an import, and I didn't want a bad answer to break the site.

## Tests

```bash
cd website/server && npm test              # server tests
cd agent && python -m unittest discover -s tests -v
```

The agent tests use a fake model, so they run without Ollama or a key.

## Known limits

- One section per request.
- The navbar and footer can't be edited through the chatbot.
- A small local model produces simpler sections than a big cloud one. Switching to Gemini gives noticeably nicer results.
