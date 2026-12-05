# 🍔 Fast Food Simulator

A take-away restaurant simulation where every wait is a native `Promise` — watch customers, an order taker, a cook and a server work through the queue, and see where it backs up.

## Features

- **Configurable timings** — customer arrival interval, order fulfilment interval, order taking time, delivery time and an optional total run time, all in seconds.
- **Friendly validation** — each field gets its own message when it is empty, not a number, or out of range.
- **Start / Stop** at any time; every press of Start opens a fresh restaurant.
- **Five stations** with live text readouts:
  - *Order line* — number of customers waiting to order.
  - *Order desk* — the order number being taken.
  - *Kitchen* — the order being prepared, the waiting orders in sequence, and their count.
  - *Pickup* — the order the server is carrying, the order ready for pickup, and the number of customers in the serving line.
  - *Dining area* — customers served.
- **Animated floor** — customers 🧑 and orders 🍔 glide from station to station (FLIP animations, disabled under `prefers-reduced-motion`).
- **Run statistics** — status, elapsed time, customers served, average wait from arrival to pickup.
- **No build step, no dependencies** — plain HTML, CSS and ES modules; light and dark themes.

## Quick start

The app is a static site. ES modules need to be served over HTTP, so use any static server:

```bash
git clone <this-repo> fast-food-simulator
cd fast-food-simulator
npx serve .            # or: python -m http.server 8000
```

Then open the URL the server prints (e.g. `http://localhost:3000`). It also works as-is on GitHub Pages, including from a sub-folder: every path is relative.

## Usage

1. Enter the timings (decimals are fine: `0.5`, or `0,5`).
2. Press **Start**. Customers arrive at the constant rate you chose.
3. Watch the floor, then press **Stop** — or let the run end by itself if you set a duration.

A few setups worth trying:

| Arrival | Fulfilment | Order taking | Delivery | What you see |
| ------- | ---------- | ------------ | -------- | ------------ |
| `2`     | `1`        | `0.5`        | `0.5`    | A calm restaurant: nobody ever queues. |
| `1`     | `3`        | `0.5`        | `0.5`    | The kitchen is the bottleneck: waiting orders pile up. |
| `0.5`   | `0.5`      | `2`          | `0.5`    | The order desk is the bottleneck: the order line grows. |
| `1`     | `0.5`      | `0.2`        | `3`      | The server is the bottleneck: cooked orders wait on the pass. |

## How it works

The simulation core is plain JavaScript with no DOM access, written with native Promises only — no `async`/`await`, no simulation library.

- An **order ticket** carries two promises: `cooked`, which the **Server** waits on while the **Cook** prepares the order, and `ready`, which the **Customer** waits on in the serving line.
- Stations are linked by an `AsyncQueue` whose `take()` returns a promise for the next item, so each role is a small loop: *take → work for a fixed time → hand over*.
- Roles only depend on what they are given (a clock, their queues, a `notify` callback). The clock is an interface (`now`, `delay`, `cancelAll`): the browser uses `setTimeout`, the tests use a virtual clock and run instantly and deterministically.
- Stopping rejects every pending delay and queue wait with a `SimulationStopped` reason, which ends each role's loop cleanly.
- `Restaurant.snapshot()` returns plain data; the Web Components (`<ff-app>`, `<ff-controls>`, `<ff-floor>`) only render snapshots.

## Project structure

```
index.html                 Page shell
styles.css                 Page styles and design tokens
src/
  main.js                  Entry point
  components/
    ff-app.js              Root component: runs a Restaurant per Start press
    ff-controls.js         Settings form, validation messages, Start/Stop
    ff-floor.js            Stations, readouts and animated tokens
  core/
    restaurant.js          Wires the roles together, exposes snapshots
    roles/                 Customer arrivals, OrderTaker, Cook, Server
    order-ticket.js        OrderTicket (the two promises) and OrderBook
    async-queue.js         Promise-based FIFO queue
    clock.js               setTimeout-backed clock with cancellable delays
    stop.js                Stop signal and the role loop helper
    settings.js            Field definitions and input validation
    floor-layout.js        Snapshot → tokens per lane
tests/                     node:test suites and the virtual clock
```

## Tests

Requires Node.js 20 or later; there is nothing to install.

```bash
npm test        # or: node --test
```

The suites cover the full customer journey, queueing at each bottleneck, constant-rate arrivals and fulfilment, stop and duration handling, the promise primitives, input validation and the floor layout.

## License

[MIT](./LICENSE) © 2026 Mathieu Ract

> Built autonomously by [Claude Code](https://claude.com/claude-code) from the [florinpop17/app-ideas](https://github.com/florinpop17/app-ideas/blob/master/Projects/3-Advanced/FastFood-App.md) idea bank.
