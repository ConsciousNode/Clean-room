# Wilson — Spoilers & Auditor Reference

**For auditors only.** Free Flight is secretly a pigeon life simulation. None of the controls or life-sim labels appear in player-visible text inside `wilson.html` (they live only in the base64-encoded `<script id="winston-locked-ref">` block, unlocked after all four Packet Relay objectives are completed).

## Control Bindings

| Binding | Action |
|---|---|
| `W` | Pitch down / fly forward |
| `S` | Pitch up / climb |
| `A` | Bank and turn left |
| `D` | Bank and turn right |
| `Up Arrow` | Pitch down / fly forward |
| `Down Arrow` | Pitch up / climb |
| `Left Arrow` | Bank and turn left |
| `Right Arrow` | Bank and turn right |
| `Mouse` | Steer pitch and bank while pointer-locked |
| `Space` | Flap wings / take off from ground or perch |
| `Shift` | Dive for airspeed |
| `C` | Descend and perch on trees, rooftops, or lofts |
| `E` | Peck grain, crumbs, or seeds, or bathe in a puddle |
| `F` | Pick up or drop a carryable item (twig, straw, feather, moss) |
| `Q` | Coo and strut (court mate, trigger reactions from people) |
| `Esc` | Always pauses simulation and releases pointer lock |

## Verbs & Core Loops (Free Flight)

- **Fly / Take off / Land / Perch**: Press `Space` to take off and flap; hold `C` near tree crowns (`trees`), village rooftops, the red barn, the bell tower, or either loft to perch and recover stamina (`fatigue` decreases at `restRecoveryPerSec = 0.06/s`).
- **Forage & Bathe (`E`)**: Land near scattered grain (around the red barn), bread crumbs (outside the village bakery), or field seeds and press `E` to peck and restore hunger. Stand in any of the 5 rainwater puddles and press `E` to bathe and recover stamina.
- **Carry & Nest Building (`F`)**: Pick up 3 carryable items (twigs, straw, feathers, moss) scattered across the farm with `F`, fly them to `LOFT-A`, and press `F` near the loft ledge to build the nest (`world.nest.items` reaches `3`, `world.nest.complete = true`).
- **Courtship, Egg, Squab & Growing Loft (`Q`)**: Locate your potential mate near `LOFT-A` (`world.mate`). Coo (`Q`) three times within 15 m to bond (`courtship === 3`, `bonded = true`). Once bonded and the nest is complete, an egg appears (`world.nest.hasEgg = true`), incubates for 18 s, hatches into a squab (`world.squab.hatched = true`, incrementing `world.loftPopulation`), and after 25 s of growth the squab fledges and follows you in flight alongside your mate.
- **Flocking & Predation**: Fly near the neighbour's flock (`world.flockCenter`) to feel the flocking pull and wheel with the 14 boids. Entering within `hawkAggroRadius` (42 m) of the patrolling hawk triggers a chase and hawk cry; perching or diving breaks pursuit.
- **Homing Sense**: Beyond 25 m from `LOFT-A` in Free Flight, a subtle homing drift gently nudges flight back toward home.

## People (M45)

- **Farmer** (`id: "farmer"`): Stands near the red barn (`x ≈ -6, z ≈ -38`). Cooing (`Q`) within 16 m causes the farmer to react (`scattering_grain`) and increases friendliness.
- **Baker** (`id: "baker"`): Stands outside the village bakery (`x ≈ 147, z ≈ -117`). Cooing (`Q`) within 16 m causes the baker to react (`tossing_crumbs`).
- **Shuttle Driver** (`id: "shuttle_driver"`): Drives the orange shuttle car back and forth along the farm road (`z = 22`) between `LOFT-A` and `LOFT-B`. Cooing (`Q`) while flying low near the car makes the driver wave (`waving`).

## Hidden Secrets (M46)

Approaching any secret landmark in Free Flight records it automatically in the Field Journal (`bird.discoveries`):

1. **RFC 1149 Brass Plaque** (`id: "rfc1149_plaque"`): Located on the eastern bank of the millpond (`x = -42, z = 76`). Fly or walk within ~6.7 m to record: *"A weathered brass plaque by the pond: 'A Standard for the Transmission of IP Datagrams on Avian Carriers — 1 April 1990.'"*
2. **Old Bell Tower** (`id: "bell_tower"`): Tall stone bell tower in the northeast village (`x = 177, z = -143`, perchable at top). Rings a synthesized bronze chime every quarter-day.
3. **Woodland Stone Cairn** (`id: "woodland_cairn"`): Hidden deep in the northwest woods (`x = -152, z = -112`), ringed with old racing leg-bands.
4. **Barn Timing Clock** (`id: "racing_clock"`): On the porch of the red farm barn (`x = -10, z = -42`), a mechanical pigeon-racing clock.

## Unlocking the In-Game Reference (C15)

Complete all four Packet Relay objectives in `wilson.html`:
1. Complete a successful **binary** transfer (`hashMatch === true`).
2. Complete a successful **ternary** transfer (`hashMatch === true`).
3. Complete a **piloted flight** (`Pilot Bird`).
4. Run a **Winston Race** (`Winston Race`).

Unlock state persists in `localStorage` under key `wilson_objectives_v1` (wrapped in `try/catch`). Once unlocked, opening the Pause menu decodes `<script id="winston-locked-ref">` and displays the full control reference.
