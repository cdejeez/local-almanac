# The Local Almanac

A calendar of festivals, feasts and seasonal rituals that **locals actually go to**, for remote workers who can plan a trip, or a whole month, around a moment rather than a monument.

Live site: https://cdejeez.github.io/local-almanac/

## What it does

- **Home**: one question ("When can you go?"), what's on right now, one featured collection, trips that link festivals together, and month-long stays.
- **Calendar**: pick a time (right now, next 30 days or a month), then narrow by country, event type, **insider picks** and free entry. Results are grouped by month, as a list or on a map, and every filter is kept in the URL so a search can be shared.
- **Insider picks**: events you'd normally need a local to find, such as Vienna's guild and profession balls (the Flower Ball at City Hall, the Lawyers' Ball, the Coffee House Owners' Ball, the Hunters' Ball). Collections group them, starting with "Vienna's other ball season".
- **Event pages**: why go, the tradition behind it, how the day runs, local tips, **Plan & book** (tickets, prices, when sales open, how far ahead to book a room), a date status (confirmed, expected or not yet announced), the source checked against, a map, an add-to-calendar download and **Pair it with**: events nearby in place or time, with how to get between them.
- **Two stops, one trip**: curated routes that link festivals into one journey, such as Oktoberfest then Vienna's Wiesn.
- **Stay a month**: month-long guides with where to base yourself, how the weeks run, insider tips and what's on while you're there.

## How it's built

A static site with no build step, hosted on GitHub Pages.

- `data/events.json`: one entry per event (place, coordinates, type, who goes, known dates with a status, typical date window, tips, `booking`, `pairs`, `image`), plus `routes` for the two-stop trips and `collections` for themed lists. `insider: true` marks an insider pick. **Every page is generated from this file**, so adding an event is one JSON entry.
- `data/stays.json`: the month-long guides, linked to events by id.
- `assets/js/common.js`: date logic (on now, next occurrence, typical windows that cross the new year), card rendering, and the generated topographic poster art, drawn from each event's id with a marching-squares contour algorithm.
- Maps use [Leaflet](https://leafletjs.com) with © OpenStreetMap contributors and © CARTO tiles.

### Adding an event

Copy an existing entry in `data/events.json` and change it. Use `occurrences` for known dates (`status`: `confirmed` or `expected`) and `typical` (`"MM-DD"` from/to) when the next date isn't announced yet. Add `"image": {"src": "assets/img/your-photo.jpg", "caption": "…"}` to replace the generated poster with a photo. Events without a photo show a generated topographic poster.

Stock photos are free-to-use images from [Unsplash](https://unsplash.com), credited on each page.

### Testing a date

Add `?today=2026-09-19` to any page to see the site as it would look on that day.

## Where it goes next

See [ROADMAP.md](ROADMAP.md): the guide grows ring by ring from the places it already covers, adding neighbouring cities and countries that connect into trips.
