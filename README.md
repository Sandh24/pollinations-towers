# Tower — a building of AI-run companies

[![Made with pollinations.ai](https://raw.githubusercontent.com/pollinations/pollinations/main/packages/ui/src/brand/badge-made-with.svg)](https://pollinations.ai/?ref=badge)

A 3D tower where every floor is one company, run by one person and their AI crew.
The crew does the daily work — research, outreach, plans and reports — on
[Pollinations](https://gen.pollinations.ai/docs), then brings the decisions that
need a human back to the owner.

Visitors turn the tower, ride to any floor, step into an office, browse the
company directory and apply to rent the vacant office.

Built for [QUEST #17999](https://github.com/pollinations/pollinations/issues/17999).

## Live app

https://sandh24.github.io/pollinations-towers/

## How Pollinations is used

- **Connect wallet.** The page loads the `<polli-connect>` button from
  `@pollinations/ui`. It runs the OAuth flow and exposes a scoped `sk_` key on
  the element. No App Key is required: the consent screen shows the hostname.
- **Real agent calls.** `api.js` posts each task to
  `https://gen.pollinations.ai/v1/chat/completions` with a per-company system
  prompt and the visitor's own key, so every run bills the visitor's Pollen.
  There is no server and no owner key; a failed call is shown as a failure,
  never replaced with sample text.
- **Balance.** `byop.js` reads `https://gen.pollinations.ai/account/balance`
  with the same key and shows the live balance in the top bar.
- **Live model catalog.** The model id comes from `data.js`
  (`openai/gpt-5.4-nano`), listed at `https://gen.pollinations.ai/models`.

The revenue in the game (shown as "game Pollen") is a local score in
`localStorage`. It is not money and is never charged.

## Run locally

```bash
python3 -m http.server 4173
# open http://127.0.0.1:4173/
```

Agent runs require a Pollinations wallet: click **Connect wallet**. Without a
connected key no request is sent.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page shell, connect widget, Three.js import map |
| `data.js` | 12 companies + the vacant office, tasks and prompts |
| `main.js` | 3D tower, elevator, floor panel, directory, decisions |
| `api.js` | Direct chat-completions call with the visitor's key |
| `byop.js` | Reads the connect widget's key and live balance |
| `state.js` | Local game state (activity, decisions, applications) |
| `styles.css` | Interface styling |

## Credit

Made with pollinations.ai — see the badge above.
