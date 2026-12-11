# Casas

An MVP funnel that gives people selling a house their own website, built by an AI agent.

**Status:** demo. Websites are free, nothing is charged, and the market, price and brand
are not decided yet. The question this MVP answers: can an AI agent, with no human
fixing its work, build a house website good enough to show a real seller?

Live demo: https://casas.myownjarvis.uk (European Portuguese).

## The funnel

1. **Landing page**: one screen, headline, three benefits, button to the quiz.
2. **Quiz**: the seller answers questions about the house (price, rooms, area,
   location, highlights), uploads up to 10 photos and leaves a name and one contact.
3. **Preview**: the last quiz page instantly shows their house in a fixed template,
   with the lower part locked, and a "Quero o meu site" button.
4. **Build**: the button queues an AI build. A waiting page shows progress.
5. **Site**: the finished one-page site opens at `/s/<id>`: photo gallery, sales
   description, key details, map, and a contact button that goes straight to the seller.

## How the AI build works

Each site is built by [OpenCode](https://opencode.ai) running DeepSeek V4.1 Flash
(free tier, high reasoning) from the instructions in `builder/prompt.md`. Every build
runs in a throwaway container that sees only that seller's answers and photos: no
server secrets, no other sellers' data, no host access. Builds run one at a time.

## Layout

| Path | What it is |
| --- | --- |
| `app/` | Web app: landing, quiz, preview, waiting page, serving finished sites |
| `builder/` | The sandboxed AI site builder: container image, prompt, queue worker, checks |
| `fixtures/` | Test houses used to judge build quality |
| `AGENTS.md` | The build spec the coding agents work from |

## Done means

1. The full journey works on a phone, from landing to finished site.
2. Five test houses build with no human help; each loads on a phone, shows every photo
   and has a working contact button.
3. The founders look at those five sites and judge whether they would show them to a
   real seller.

## Not in the MVP

Payments, email, editing a site after delivery, a contact form, legal pages, ads,
other languages or markets.
