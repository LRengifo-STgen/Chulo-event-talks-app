import time
import requests
import xml.etree.ElementTree as ET
from flask import Flask, render_template, jsonify, request
from bs4 import BeautifulSoup

app = Flask(__name__)

# Cache configuration
CACHE_EXPIRATION_SECONDS = 3600  # 1 hour
_feed_cache = {
    'data': None,
    'last_updated': 0
}

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

def fetch_and_parse_feed(force_refresh=False):
    """
    Fetches the Atom feed and parses it into a structured JSON format.
    Caches the results in memory.
    """
    current_time = time.time()
    
    # Check if cache is valid
    if not force_refresh and _feed_cache['data'] is not None:
        if current_time - _feed_cache['last_updated'] < CACHE_EXPIRATION_SECONDS:
            return _feed_cache['data'], False
            
    try:
        response = requests.get(FEED_URL, timeout=15)
        response.raise_for_status()
        
        # Parse XML
        root = ET.fromstring(response.content)
        ns = {'atom': 'http://www.w3.org/2005/Atom'}
        
        entries = root.findall('atom:entry', ns)
        parsed_entries = []
        
        for entry in entries:
            title = entry.find('atom:title', ns)
            title_text = title.text.strip() if title is not None else "Unknown Date"
            
            updated = entry.find('atom:updated', ns)
            updated_text = updated.text.strip() if updated is not None else ""
            
            link_elem = entry.find('atom:link', ns)
            link_href = link_elem.attrib.get('href', '') if link_elem is not None else ""
            
            content_elem = entry.find('atom:content', ns)
            content_html = content_elem.text if content_elem is not None else ""
            
            # Parse HTML content with BeautifulSoup to segment by type (H3 headers)
            soup = BeautifulSoup(content_html, 'html.parser')
            items = []
            current_type = None
            current_content = []
            
            for child in soup.contents:
                if child.name == 'h3':
                    # If we had previous content, save it before starting the next block
                    if current_content or current_type:
                        items.append({
                            'type': current_type or 'General',
                            'html': ''.join(str(x) for x in current_content).strip()
                        })
                    current_type = child.get_text().strip()
                    current_content = []
                else:
                    if child.name is not None or (isinstance(child, str) and child.strip()):
                        current_content.append(child)
            
            # Add the last remaining section
            if current_content or current_type:
                items.append({
                    'type': current_type or 'General',
                    'html': ''.join(str(x) for x in current_content).strip()
                })
                
            parsed_entries.append({
                'date': title_text,
                'updated': updated_text,
                'link': link_href,
                'items': items
            })
            
        _feed_cache['data'] = parsed_entries
        _feed_cache['last_updated'] = current_time
        return parsed_entries, True
        
    except Exception as e:
        print(f"Error fetching or parsing feed: {e}")
        # If fetch fails, return cache if available
        if _feed_cache['data'] is not None:
            return _feed_cache['data'], False
        raise e

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/release-notes')
def get_release_notes():
    force_refresh = request.args.get('refresh', 'false').lower() == 'true'
    try:
        data, refetched = fetch_and_parse_feed(force_refresh=force_refresh)
        return jsonify({
            'success': True,
            'refetched': refetched,
            'last_updated': _feed_cache['last_updated'],
            'data': data
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

if __name__ == '__main__':
    app.run(debug=True, port=8080)
