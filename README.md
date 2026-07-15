# BigQuery Release Notes Explorer

A modern, responsive, and feature-rich web application built with Python Flask and plain vanilla HTML, CSS, and JavaScript. It fetches the live BigQuery Release Notes RSS/Atom feed, parses and groups update items by category (Features, Announcements, Security Bulletins, Fixes, etc.), and renders them in a premium dashboard layout.

## Features

1. **Structured Feed Parsing**: Scrapes the BigQuery Atom feed and segments standard HTML elements inside each entry by type headers (e.g., `Feature`, `Announcement`, `Security`, `Fixed`) for a granular grid display.
2. **Interactive Search & Text-Highlighting**: Filters updates dynamically as you type. Includes a robust DOM-walking text highlight engine that highlights matching text without breaking HTML tag parameters (e.g., `<a href="...">` URLs and code sections).
3. **Categorized Filters & Timeline Period**: Toggle specific categories directly from the sidebar. You can also restrict updates to specific time windows (e.g., Last 30 Days, Last 90 Days, Last 6 Months).
4. **Persistent Bookmarks**: Bookmark individual release note cards to read or reference later. Bookmarks are stored in the client's `localStorage` and persist through page reloads.
5. **Dashboard Analytics & Chart**: Real-time stats updating counts of total notes, features, and announcements with an interactive, segmented SVG chart.
6. **Polished Design & Dual Themes**: Comes with a premium Dark Mode (default) and Light Mode. Clean responsive layout using CSS Grid/Flexbox, transitions, hovering glows, and responsive styling.
7. **JSON Export**: Export the currently filtered set of release notes as a structured `.json` document.
8. **In-Memory Caching**: Cache feed queries in memory on the Flask backend for 1 hour to ensure rapid client loading times while allowing force refreshes using the **Sync Feed** button.

## Directory Structure

- [app.py](file:///Users/luisarengifo/agy2-projects/my-first-project/agy-cli-projects/bq-releases-notes/app.py): The Flask server controller that fetches the XML Atom feed, processes it with `BeautifulSoup`, and exposes JSON API endpoints.
- [templates/index.html](file:///Users/luisarengifo/agy2-projects/my-first-project/agy-cli-projects/bq-releases-notes/templates/index.html): HTML page template container.
- [static/style.css](file:///Users/luisarengifo/agy2-projects/my-first-project/agy-cli-projects/bq-releases-notes/static/style.css): Custom CSS variables, fonts (Outfit & Inter), layout grids, badges, theme overrides, and animations.
- [static/app.js](file:///Users/luisarengifo/agy2-projects/my-first-project/agy-cli-projects/bq-releases-notes/static/app.js): Core frontend controller handling navigation tabs, real-time client-side queries, DOM modifications, local storage bookmarks, and JSON file building.
- [requirements.txt](file:///Users/luisarengifo/agy2-projects/my-first-project/agy-cli-projects/bq-releases-notes/requirements.txt): Python dependencies.

## Installation & Startup

To run the application locally:

### 1. Set up Virtual Environment
If you haven't already:
```bash
python3 -m venv .venv
source .venv/bin/activate
```

### 2. Install Dependencies
```bash
pip install -r requirements.txt
```

### 3. Start the Flask Server
```bash
python app.py
```
The server will start up on: **`http://127.0.0.1:8080`**
