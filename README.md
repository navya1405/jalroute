# JalRoute

A water-supply failure and rerouting planner for operators, built with the MERN stack.

## Screenshots

**Every zone has water**

![Dashboard showing all four zones served](docs/dashboard.png)

**Pipe R2 - J2 has failed:** School is rerouted through R1, and Colony B has no water

![Map with a failed pipe, the new route to School and the impact panel](docs/failure.png)

**Simulating the failure of R1:** nothing has really failed

![Simulation showing which zones would lose water if R1 failed](docs/simulation.png)

## The problem

When a pipe or node fails, an operator needs to know quickly which zones lose water,
which other routes can carry it, and how to make sure the most important places are
served first. JalRoute models the network, works out who gets water, and shows what a
failure changes.

## Features

- Add, edit and delete nodes (reservoirs, junctions, zones) and pipes.
- A map drawn from each node's `x` and `y`, with pipe capacity and length.
- Zones served in priority order, each with its route and distance, or the reason it has no water.
- Report a failure on a node or pipe and see the impact: lost water, rerouted, gained water,
  already without water, unaffected.
- Resolve an incident to restore that target. Past incidents keep their names and impact.
- One open incident per node or pipe.
- **Weakest points:** the five single failures that would cut off the most demand, each
  with a map preview clearly labelled as a simulation.
- A status banner in words, and moving dots that show which way water flows on a selected
  zone's route (hidden when the system asks for reduced motion).
- A sample network that loads with one command.

## Tech stack

| Part | Uses |
|---|---|
| Server | Node.js, Express 5, Mongoose 9, MongoDB (Atlas) |
| Client | React 19, Vite 8, plain CSS and SVG |
| Tests | Vitest 5, Supertest, mongodb-memory-server, Testing Library, jsdom |

JavaScript only. No router, state-management or map library.

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI[React dashboard] --> API[api.js]
  end
  API -- "/api via Vite proxy" --> R[Routes]
  subgraph Server["Express server, port 5001"]
    R --> M[Validation middleware]
    M --> C[Controllers]
    C --> S[Services]
    S --> A["allocationService (pure)"]
    S --> I["impactService (pure)"]
    S --> Mo[Mongoose models]
  end
  Mo --> DB[(MongoDB Atlas)]
```

Read requests skip the validation step when there is nothing to check.

## Folder structure

```
server/
  src/
    index.js        starts the server
    app.js          builds the Express app
    db.js           database connection
    seed.js         the "npm run seed" command
    routes/         node, pipe, network, incident
    controllers/    node, pipe, network, incident
    services/       node, pipe, network, incident, allocation, impact, risk, seed
    models/         Node, Pipe, Incident
    middleware/     validate, validateObjectId, notFound, errorHandler
    validators/     request rules
    utils/          AppError, isObjectId
  test/             api/, service/, helpers/
client/
  public/           favicon
  src/
    App.jsx         the single dashboard page
    api.js          every call to the server
    components/     header, map, tables, panels, forms
    hooks/          loading, actions, forms
    lib/            map layout, request bodies, simulation wording
  test/             screen tests with a faked API
```

## How the allocation works

`server/src/services/allocationService.js` is a pure function: it takes nodes and pipes,
changes nothing, and returns one result per zone.

1. Leave out failed nodes, failed pipes and pipes that touch a failed node.
2. Sort zones by priority (1 first), then by name.
3. For each zone, run Dijkstra by `lengthKm` from the zone, using only pipes with enough
   remaining capacity for the zone's **full** demand. Stop at the first reservoir with
   enough remaining supply.
4. Subtract the demand from that reservoir and every pipe on the route. Later zones see
   what is left. Earlier routes are never moved.
5. If there is no such route, record why:

| Reason code | Meaning |
|---|---|
| `ZONE_FAILED` | The zone itself has failed |
| `NO_ROUTE` | No active path to a reservoir |
| `INSUFFICIENT_SUPPLY` | No reachable reservoir has enough supply left |
| `INSUFFICIENT_CAPACITY` | Supply exists, but no path has enough capacity left |

A served zone has the code `SERVED`. The status is recalculated on every request.

### Time complexity

With `V` nodes, `E` pipes and `Z` zones:

- One search is `O(V² + E)`: the closest unvisited node is found by scanning a list.
- A zone needs at most three searches (one to allocate, two to explain a failure).
- In total **`O(Z · (V² + E))`**, plus `O(V log V + E log E + Z log Z)` for sorting.

A priority queue would give `O(Z · (V + E) log V)`. The scan was chosen because it is
simpler to follow and the networks here are small.

## Weakest points

For every working reservoir, junction and pipe, `riskService.js` fails that one item in a
copy of the current network, runs the same allocation, and compares the result with today's.
Nothing is written to the database. Items are ranked by demand that would lose water, then
by the most important zone lost, then by name. Already failed items are skipped.

On the sample network:

| Item that fails | Demand lost |
|---|---|
| R1, pipe R1 - J1 | 90 |
| J1, J2 | 60 |
| Pipe J2 - Colony B, R2, pipe R2 - J2 | 50 |

The panel shows the first five that would cut off water, so R2 is just outside it.

Each request runs one allocation for the current state and one per candidate, so about
`V + E` times the cost of an allocation. The dashboard asks again after every change.

## API

All paths are under `/api`. Bodies are JSON.

| Method | Path | Does | Body |
|---|---|---|---|
| GET | `/nodes` | List nodes | |
| POST | `/nodes` | Add a node | `name, type, supply, demand, priority, x, y` |
| PUT | `/nodes/:id` | Replace a node's editable fields | as above |
| DELETE | `/nodes/:id` | Delete a node | |
| GET | `/pipes` | List pipes | |
| POST | `/pipes` | Add a pipe | `from, to, capacity, lengthKm` |
| PUT | `/pipes/:id` | Replace a pipe's editable fields | as above |
| DELETE | `/pipes/:id` | Delete a pipe | |
| GET | `/network/status` | Water status of every zone | |
| GET | `/network/risks` | What each single failure would cut off or reroute, worst first | |
| GET | `/incidents` | List incidents, optional `?status=open` or `resolved` | |
| GET | `/incidents/:id` | One incident with its impact | |
| POST | `/incidents` | Report a failure | `targetType` (`node` or `pipe`), `targetId`, `description` |
| PATCH | `/incidents/:id/resolve` | Resolve and restore the target | |

Rules:

- `supply` is required for a reservoir; `demand` and `priority` are required for a zone.
- `capacity` and `lengthKm` must be above 0.
- `status` cannot be set directly. It changes only through incidents.
- Only one pipe may join two nodes, in either direction.
- A node with pipes, or a node or pipe with an open incident, cannot be deleted.

## Errors

Every error has the same shape:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request is not valid",
    "details": [{ "field": "capacity", "message": "must be a number above 0" }]
  }
}
```

| Code | Status |
|---|---|
| `VALIDATION_ERROR` | 400 (413 for a body that is too large) |
| `NOT_FOUND` | 404 |
| `CONFLICT` | 409 |
| `INTERNAL_ERROR` | 500 |

`details` is an empty list when no particular field is at fault.

## Setup

### Requirements

- Node.js 22.22.2 or later in the 22 line, 24.15 or later, or 26 or later. Developed with 24.18.0.
- A MongoDB Atlas cluster. Incidents use transactions, which need a replica set; Atlas
  clusters are replica sets.

### 1. Install

```sh
npm install --prefix server
npm install --prefix client
```

### 2. Set up Atlas

1. Create a cluster and a database user with read and write access.
2. Under **Network Access**, add your current IP address to the **IP Access List**.
   Without this the server cannot connect. Avoid `0.0.0.0/0`, which allows any address.
3. Choose **Connect**, then **Drivers**, and copy the connection string.

### 3. Configure

Copy `server/.env.example` to `server/.env` and fill in your values:

```
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>/jalroute
PORT=5001
```

Special characters in the password must be URL-encoded. `.env` is ignored by Git; do not
commit it. The client's proxy expects port 5001, so change `client/vite.config.js` too
if you change `PORT`.

### 4. Load the sample network (optional)

```sh
npm run seed --prefix server              # refuses if any data exists
npm run seed --prefix server -- --reset   # replaces the data
```

> **Warning:** `--reset` permanently deletes all nodes, pipes and incidents in the database.
> Other collections are left alone.

The sample has 2 reservoirs, 2 junctions, 4 zones and 7 pipes.

## Run

In two terminals:

```sh
npm run dev --prefix server
npm run dev --prefix client
```

Open the address Vite prints, normally <http://localhost:5173>.

## Test

```sh
npm test --prefix server
npm test --prefix client
npm run build --prefix client
```

Server tests use a temporary in-memory MongoDB, never your Atlas database. The first run
downloads MongoDB, so it needs internet and takes longer. Client tests fake the server.

The tests do not check visual layout, and no automated test runs the browser and server
together or connects to Atlas.

## Assumptions

- Priority 1 is the highest.
- `supply`, `demand` and `capacity` use the same unit.
- Pipes carry water in either direction, and capacity is shared by everything using the pipe.
- Only reservoirs supply water and only zones consume it.
- Water may pass through zones and reservoirs, as well as junctions.

## Limitations

- **No login, so it is for local use only.** Anyone who can reach the server can change or
  delete data, including others on your network if your firewall allows it.
- **One route per zone, with no split or partial supply.** A zone is unserved if no single
  route can carry its full demand.
- **Priority-first may not serve the most people.** Allocation is greedy: a zone served
  earlier is never moved, even if that would let more zones be served. Population is not modelled.
- **Capacity only.** There is no pressure, elevation or pump modelling.
- Incidents reported on two different targets at the same moment may each record an impact
  that ignores the other. The live status is still correct.
- An incident's impact is a snapshot from when it was reported.
- **Weakest points covers one failure at a time**, not combinations. It counts demand that
  would be lost and does not subtract demand that another zone might gain.
- There is no production deployment setup: the server does not serve the built client.
- The design is for small networks; large ones have not been tried.

## Code0 usage experience

I used Code0 (CodeZero) in VS Code, with Claude as the agent. I built the project in six
stages, approving a plan for each one and committing it before starting the next. I also
used Claude in a separate chat for guidance, writing prompts and code review.

![The Code0 chat after the last stage](docs/code0.png)

### 1. Planning the architecture

- **Asked for:** a plan, folder structure and API list, with no code.
- **How it helped:** it gave a clear layered structure and API design. It first proposed a
  max-flow algorithm that could split water between routes.
- **What I checked:** I went through the plan before approving it and asked for a simpler
  priority-ordered Dijkstra, because it is easier to test and explain.
- **Outcome:** a staged plan. The trade-off is that a zone gets no water if no single route
  can carry its full demand.

### 2. Fixing vulnerable dependencies

- **Asked for:** a safe upgrade plan without `npm audit fix --force`.
- **How it helped:** it had pointed out the install warnings. It then upgraded Mongoose,
  Vitest and mongodb-memory-server without changing any application code or tests.
- **What I checked:** I ran `npm audit` before and after. One finding affected
  `mongodb+srv` connections, so the upgrade was done before connecting to Atlas.
- **Outcome:** 7 vulnerabilities (6 critical) became 0, and all 20 tests at that point still
  passed.

### 3. Building the allocation algorithm

- **Asked for:** a pure function that serves zones by priority, within supply and pipe limits.
- **How it helped:** it wrote small functions, tests, and a reason for every unserved zone.
- **What I checked:** I failed pipe R2 - J2 in the app and compared it with the expected
  result: School moves from a 3 km route to a 6 km route, and Colony B loses water.
- **Outcome:** the app matched. The logic has no database code, so it is easy to test.

### 4. Reporting incidents and their impact

- **Asked for:** incidents that record which zones are affected and can be resolved.
- **How it helped:** it suggested a case that was not in my request, "gained water", where a
  failure frees supply for another zone. It also used a database transaction, so an incident
  and its target's failed status are saved together or not at all.
- **What I checked:** I reported a burst on R2 - J2 and read the impact panel, which showed
  the old and new route for School and the reason Colony B had no water.
- **Outcome:** each incident keeps a readable record of what the failure changed.

### 5. Improving the interface and finding weak points

- **Asked for:** clearer map labels, a visible "no water" state, a more polished design and a
  view of which failures would do the most damage.
- **How it helped:** it moved labels off the pipes, added a separate symbol for zones without
  water, and reused the allocation code to simulate failures without changing any data.
- **What I checked:** I tried the first version in the browser and found it too basic, which
  led to these changes. In the new version, simulating R1 showed the expected 90 units lost.
- **Outcome:** an operator can see which part of the network to protect before it fails.
