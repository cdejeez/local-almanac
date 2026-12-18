# Roadmap: growing outward, one ring at a time

The guide grows from the places it already covers well, adding the cities and countries next door. Each new place has to connect back to a trip that's already on the site, so the map fills in as a network of journeys, not scattered pins.

## How a new place gets in

1. **Locals go.** There's a real local crowd, not just tourists.
2. **It's dateable.** There's a fixed date, a rule (a saint's day, carnival Monday) or an organiser who publishes one.
3. **It connects.** It's within about 4–5 hours by train, or a short flight, of a hub already on the site, around the same season as something already listed.
4. **It's checkable.** There's an official or reliable source to verify dates against each year.

Every new event gets `pairs` back to an existing event and, where it fits, a new two-stop route.

## Hubs today (ring 0)

| Hub | Covered now |
|---|---|
| Munich and Bavaria | Oktoberfest, Starkbierzeit, Kocherlball, Auer Dult, cattle drives, Advent markets |
| Vienna, Salzburg and Tyrol | The ball season, Wiesn, Christmas markets, Almabtrieb |
| Greece | Easter, name-day panigiria (Ikaria, Arachova, 15 August) |
| Philippines | Pahiyas, Sinulog, Ati-Atihan |
| California | Coachella, Bay to Breakers |

## Ring 1: next door

**From Munich, Vienna and Salzburg**
- Switzerland: Basel Fasnacht (the 4am Morgestraich, the Monday after Ash Wednesday), Zurich Sechseläuten (April)
- Southwest Germany: Swabian-Alemannic Fasnet, such as the Rottweil Narrensprung (carnival)
- South Tyrol, Italy: Törggelen season (autumn), linking to the Tyrol cattle drives
- Czechia: Masopust village carnivals (February), linking to the Prague Christmas markets
- Hungary: Busójárás in Mohács (end of carnival)
- Slovenia: Kurentovanje in Ptuj (carnival)

*New routes:* a carnival week across Basel, Rottweil, Ptuj and Mohács; autumn in Tyrol and South Tyrol (cattle drives, then Törggelen).

**From Greece**
- Patras Carnival (February–March), before Greek Easter
- Cyprus: Kataklysmos (Pentecost)
- Bulgaria: Kukeri masked rituals (late January), such as the Surva festival in Pernik

**From the Philippines**
- Panagbenga, Baguio (February)
- Moriones, Marinduque (Holy Week)
- Kadayawan, Davao (August)
- MassKara, Bacolod (October)

**From California**
- Mexico: Guelaguetza in Oaxaca (July), Día de los Muertos (31 October–2 November)

## Ring 2: zooming out

Northern Italy (the Venice Redentore in July, the Palio di Siena in July and August), Croatia (the Sinjska Alka in August), the rest of the Balkans, Japan beyond hanami, and the US beyond California, each added only when it connects to ring 1.

## How each ring is built

1. Research about 10–15 candidates per ring and check them against the four rules.
2. Verify dates and booking details against official sources, then add them to `data/events.json`.
3. Add `pairs` back to existing events, plus one or two new routes.
4. Add photos, ideally first-hand.
5. Later, an AI step that rechecks each event's dates every season and flags changes for review.
