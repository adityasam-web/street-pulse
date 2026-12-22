# StreetPulse – Smart Street Problem Reporter

A lightweight, no-backend web app for reporting street problems (potholes, garbage, broken streetlights, water leakage, drainage, illegal parking) on a map.

## Run it
Just open `index.html` in a browser (needs internet for the map tiles and Leaflet from a CDN).
For geolocation ("My location") to work, serve it over localhost:

    python3 -m http.server 8000
    # then open http://localhost:8000

## Features
- Click the map or use your GPS location to pin a problem
- Category, severity, description and optional photo (auto-resized)
- Colour-coded markers by severity (green / amber / red)
- Upvote reports, update status (Open / In Progress / Resolved)
- Filter by category and status, live summary stats
- Export all reports as JSON, clear all
- Data is stored in your browser's localStorage (no server)

## Files
- `index.html` – page structure
- `styles.css` – styling
- `app.js` – app logic (Leaflet + localStorage)

## Next steps
To share reports between users, replace the `load()` / `save()` functions in `app.js` with calls to a backend API (Node/Express, Firebase, Supabase, etc.).
