// App State Management
const state = {
    releases: [],
    bookmarks: [],
    activeTab: 'feed', // 'feed' | 'bookmarks'
    searchQuery: '',
    selectedCategory: 'all',
    selectedTimePeriod: 'all', // 'all', '30', '90', '180'
    theme: 'dark'
};

// DOM Elements
const dom = {
    themeToggle: document.getElementById('theme-toggle'),
    tabFeed: document.getElementById('tab-feed'),
    tabBookmarks: document.getElementById('tab-bookmarks'),
    bookmarkCount: document.getElementById('bookmark-count'),
    searchInput: document.getElementById('search-input'),
    clearSearch: document.getElementById('clear-search'),
    categoryFilters: document.getElementById('category-filters'),
    timeFilter: document.getElementById('time-filter'),
    refreshBtn: document.getElementById('refresh-btn'),
    lastUpdatedText: document.getElementById('last-updated-text'),
    statusDot: document.getElementById('status-dot'),
    exportJson: document.getElementById('export-json'),
    
    // Metrics
    metricTotal: document.getElementById('metric-total'),
    metricFeatures: document.getElementById('metric-features'),
    metricAnnouncements: document.getElementById('metric-announcements'),
    categoriesChart: document.getElementById('categories-chart'),
    
    // Main View States
    filterBanner: document.getElementById('filter-banner'),
    resetAllFilters: document.getElementById('reset-all-filters'),
    feedLoading: document.getElementById('feed-loading'),
    feedError: document.getElementById('feed-error'),
    feedEmpty: document.getElementById('feed-empty'),
    releaseList: document.getElementById('release-list'),
    errorMessage: document.getElementById('error-message'),
    retryBtn: document.getElementById('retry-btn'),
    clearFiltersBtn: document.getElementById('clear-filters-btn'),
    toast: document.getElementById('toast'),
    toastMessage: document.getElementById('toast-message')
};

// Initialize the Application
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    loadBookmarks();
    setupEventListeners();
    fetchReleaseNotes();
});

// Theme Management
function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    state.theme = savedTheme;
    document.documentElement.setAttribute('data-theme', savedTheme);
}

function toggleTheme() {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', state.theme);
    localStorage.setItem('theme', state.theme);
    showToast(`Switched to ${state.theme} mode`);
}

// Bookmark Storage & Utilities
function loadBookmarks() {
    const saved = localStorage.getItem('bq_bookmarks');
    if (saved) {
        try {
            state.bookmarks = JSON.parse(saved);
        } catch (e) {
            state.bookmarks = [];
        }
    }
    updateBookmarkBadge();
}

function saveBookmarks() {
    localStorage.setItem('bq_bookmarks', JSON.stringify(state.bookmarks));
    updateBookmarkBadge();
}

function updateBookmarkBadge() {
    dom.bookmarkCount.textContent = state.bookmarks.length;
}

function toggleBookmark(date, link, itemIndex, item) {
    const bookmarkId = `${date}-${itemIndex}`;
    const existingIndex = state.bookmarks.findIndex(b => b.id === bookmarkId);
    
    if (existingIndex > -1) {
        state.bookmarks.splice(existingIndex, 1);
        showToast('Bookmark removed');
    } else {
        state.bookmarks.push({
            id: bookmarkId,
            date: date,
            link: link,
            item: item,
            itemIndex: itemIndex
        });
        showToast('Bookmark saved');
    }
    saveBookmarks();
    
    // Rerender depending on where we are
    if (state.activeTab === 'bookmarks') {
        render();
    } else {
        // Just update bookmark buttons style
        const btn = document.querySelector(`[data-bookmark-id="${bookmarkId}"]`);
        if (btn) btn.classList.toggle('active');
    }
}

function isBookmarked(date, itemIndex) {
    const bookmarkId = `${date}-${itemIndex}`;
    return state.bookmarks.some(b => b.id === bookmarkId);
}

// Fetch API releases
async function fetchReleaseNotes(forceRefresh = false) {
    showLoading(true);
    dom.statusDot.className = 'dot yellow';
    dom.lastUpdatedText.textContent = 'Fetching...';
    
    try {
        const url = forceRefresh ? '/api/release-notes?refresh=true' : '/api/release-notes';
        const response = await fetch(url);
        
        if (!response.ok) throw new Error(`HTTP status ${response.status}`);
        const result = await response.json();
        
        if (result.success) {
            state.releases = result.data;
            dom.statusDot.className = 'dot green';
            const dateObj = new Date(result.last_updated * 1000);
            dom.lastUpdatedText.textContent = `Synced: ${dateObj.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}`;
            
            showLoading(false);
            render();
            if (forceRefresh) showToast('Feed refreshed successfully');
        } else {
            throw new Error(result.error || 'Unknown error');
        }
    } catch (err) {
        console.error(err);
        dom.statusDot.className = 'dot yellow';
        dom.lastUpdatedText.textContent = 'Sync Failed';
        dom.errorMessage.textContent = err.message || 'Could not connect to Flask backend.';
        showError(true);
    }
}

// Set up UI Event Handlers
function setupEventListeners() {
    dom.themeToggle.addEventListener('click', toggleTheme);
    
    // Tab switching
    dom.tabFeed.addEventListener('click', () => switchTab('feed'));
    dom.tabBookmarks.addEventListener('click', () => switchTab('bookmarks'));
    
    // Search input
    dom.searchInput.addEventListener('input', (e) => {
        state.searchQuery = e.target.value.trim();
        dom.clearSearch.style.display = state.searchQuery ? 'block' : 'none';
        render();
    });
    
    dom.clearSearch.addEventListener('click', () => {
        dom.searchInput.value = '';
        state.searchQuery = '';
        dom.clearSearch.style.display = 'none';
        render();
    });
    
    // Date selection
    dom.timeFilter.addEventListener('change', (e) => {
        state.selectedTimePeriod = e.target.value;
        render();
    });
    
    // Buttons
    dom.refreshBtn.addEventListener('click', () => fetchReleaseNotes(true));
    dom.retryBtn.addEventListener('click', () => fetchReleaseNotes(true));
    dom.exportJson.addEventListener('click', exportFilteredData);
    
    // Filters banner
    dom.resetAllFilters.addEventListener('click', clearAllFilters);
    dom.clearFiltersBtn.addEventListener('click', clearAllFilters);
}

function switchTab(tab) {
    state.activeTab = tab;
    
    if (tab === 'feed') {
        dom.tabFeed.classList.add('active');
        dom.tabBookmarks.classList.remove('active');
    } else {
        dom.tabFeed.classList.remove('active');
        dom.tabBookmarks.classList.add('active');
    }
    
    render();
}

function clearAllFilters() {
    state.searchQuery = '';
    state.selectedCategory = 'all';
    state.selectedTimePeriod = 'all';
    
    dom.searchInput.value = '';
    dom.clearSearch.style.display = 'none';
    dom.timeFilter.value = 'all';
    
    // Reset category filter highlights in sidebar
    const activeFilter = dom.categoryFilters.querySelector('.category-filter-item.active');
    if (activeFilter) activeFilter.classList.remove('active');
    const allFilter = dom.categoryFilters.querySelector('[data-category="all"]');
    if (allFilter) allFilter.classList.add('active');
    
    render();
}

// Show/Hide page states
function showLoading(isLoading) {
    if (isLoading) {
        dom.feedLoading.classList.remove('hidden');
        dom.feedError.classList.add('hidden');
        dom.feedEmpty.classList.add('hidden');
        dom.releaseList.classList.add('hidden');
    } else {
        dom.feedLoading.classList.add('hidden');
    }
}

function showError(isError) {
    dom.feedLoading.classList.add('hidden');
    dom.releaseList.classList.add('hidden');
    dom.feedEmpty.classList.add('hidden');
    
    if (isError) {
        dom.feedError.classList.remove('hidden');
    } else {
        dom.feedError.classList.add('hidden');
    }
}

// Safe HTML search-highlighting utility
function highlightText(html, query) {
    if (!query) return html;
    
    // Helper to safely escape regexp keywords
    const escapeRegExp = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${escapeRegExp(query)})`, 'gi');
    
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = html;
    
    function walk(node) {
        if (node.nodeType === Node.TEXT_NODE) {
            const text = node.nodeValue;
            if (text.match(regex)) {
                const replacementSpan = document.createElement('span');
                replacementSpan.innerHTML = text.replace(regex, '<span class="search-highlight">$1</span>');
                node.parentNode.replaceChild(replacementSpan, node);
            }
        } else {
            const children = Array.from(node.childNodes);
            for (const child of children) {
                walk(child);
            }
        }
    }
    
    walk(tempDiv);
    return tempDiv.innerHTML;
}

// Filter core data sets
function getFilteredData() {
    let dataset = [];
    
    if (state.activeTab === 'feed') {
        // Deep copy items structure to avoid corrupting original cache when highlighting
        dataset = JSON.parse(JSON.stringify(state.releases));
    } else {
        // Group bookmarked items by date so it renders matching the feed layout
        const grouped = {};
        state.bookmarks.forEach(b => {
            if (!grouped[b.date]) {
                grouped[b.date] = {
                    date: b.date,
                    link: b.link,
                    updated: b.date, // fallback
                    items: []
                };
                // Find matching release entry to get actual timestamp if possible
                const originalEntry = state.releases.find(r => r.date === b.date);
                if (originalEntry) {
                    grouped[b.date].updated = originalEntry.updated;
                }
            }
            grouped[b.date].items.push({
                ...b.item,
                originalIndex: b.itemIndex // store index mapping
            });
        });
        dataset = Object.values(grouped);
        // Sort dates descending
        dataset.sort((a, b) => new Date(b.updated) - new Date(a.updated));
    }
    
    const now = new Date();
    const results = [];
    
    dataset.forEach(entry => {
        // Filter by Time Period
        if (state.selectedTimePeriod !== 'all') {
            const entryDate = new Date(entry.updated);
            const daysDiff = (now - entryDate) / (1000 * 60 * 60 * 24);
            if (daysDiff > parseInt(state.selectedTimePeriod)) {
                return; // skip this entry
            }
        }
        
        const filteredItems = [];
        
        entry.items.forEach((item, index) => {
            // Filter by Category
            if (state.selectedCategory !== 'all') {
                if (item.type.toLowerCase() !== state.selectedCategory.toLowerCase()) {
                    return;
                }
            }
            
            // Filter by Search Query
            if (state.searchQuery) {
                const queryLower = state.searchQuery.toLowerCase();
                const matchesType = item.type.toLowerCase().includes(queryLower);
                
                // Extract plain text to search safely
                const tempDiv = document.createElement('div');
                tempDiv.innerHTML = item.html;
                const matchesContent = tempDiv.textContent.toLowerCase().includes(queryLower);
                
                const matchesDate = entry.date.toLowerCase().includes(queryLower);
                
                if (!matchesType && !matchesContent && !matchesDate) {
                    return;
                }
                
                // Highlight text if matches content
                if (matchesContent) {
                    item.html = highlightText(item.html, state.searchQuery);
                }
            }
            
            // If it passes all filters, add to items list
            filteredItems.push({
                ...item,
                // If it doesn't have originalIndex (because it's from main feed), store index
                originalIndex: item.originalIndex !== undefined ? item.originalIndex : index
            });
        });
        
        if (filteredItems.length > 0) {
            results.push({
                ...entry,
                items: filteredItems
            });
        }
    });
    
    return results;
}

// Compute counts by category
function getCategoryCounts() {
    const counts = { all: 0 };
    const dataset = state.activeTab === 'feed' ? state.releases : state.bookmarks;
    
    if (state.activeTab === 'feed') {
        dataset.forEach(entry => {
            entry.items.forEach(item => {
                const type = item.type.trim();
                counts[type] = (counts[type] || 0) + 1;
                counts.all++;
            });
        });
    } else {
        // Bookmarks
        dataset.forEach(b => {
            const type = b.item.type.trim();
            counts[type] = (counts[type] || 0) + 1;
            counts.all++;
        });
    }
    
    return counts;
}

// Main Rendering Orchestrator
function render() {
    const filtered = getFilteredData();
    const catCounts = getCategoryCounts();
    
    renderCategoryFilters(catCounts);
    renderMetrics(filtered);
    renderFeedList(filtered);
    
    // Toggle active filters banner
    const isFiltered = state.searchQuery !== '' || state.selectedCategory !== 'all' || state.selectedTimePeriod !== 'all';
    if (isFiltered) {
        dom.filterBanner.classList.remove('hidden');
        dom.filterBanner.querySelector('.banner-text').textContent = 
            `Filter active: ${state.searchQuery ? `"${state.searchQuery}" ` : ''}${state.selectedCategory !== 'all' ? `Category: ${state.selectedCategory} ` : ''}${state.selectedTimePeriod !== 'all' ? `Within ${state.selectedTimePeriod} days` : ''}`;
    } else {
        dom.filterBanner.classList.add('hidden');
    }
}

// Render Sidebar Category Filter options
function renderCategoryFilters(counts) {
    // Preserve current selection logic
    const selected = state.selectedCategory;
    
    dom.categoryFilters.innerHTML = '';
    
    // Sort categories, placing "all" first, then descending counts
    const categories = Object.keys(counts).sort((a, b) => {
        if (a === 'all') return -1;
        if (b === 'all') return 1;
        return counts[b] - counts[a];
    });
    
    categories.forEach(cat => {
        const item = document.createElement('div');
        item.className = `category-filter-item ${cat === selected ? 'active' : ''}`;
        item.setAttribute('data-category', cat);
        
        // CSS properties for matching styling variables
        item.style.setProperty('--cat-color', `var(--cat-${cat.toLowerCase()}, var(--cat-general))`);
        item.style.setProperty('--cat-bg', `var(--cat-${cat.toLowerCase()}-bg, var(--cat-general-bg))`);
        item.style.setProperty('--cat-border', `var(--cat-${cat.toLowerCase()}-border, var(--cat-general-border))`);
        
        const labelText = cat === 'all' ? 'All Categories' : cat;
        
        item.innerHTML = `
            <div class="category-label">
                ${cat !== 'all' ? `<span class="category-dot"></span>` : ''}
                <span>${labelText}</span>
            </div>
            <span class="category-count">${counts[cat]}</span>
        `;
        
        item.addEventListener('click', () => {
            // Update active state class manually for visual snappy feedback
            dom.categoryFilters.querySelectorAll('.category-filter-item').forEach(i => i.classList.remove('active'));
            item.classList.add('active');
            
            state.selectedCategory = cat;
            render();
        });
        
        dom.categoryFilters.appendChild(item);
    });
}

// Render Header Metrics Summary Cards & mini-chart
function renderMetrics(filteredData) {
    let totalItems = 0;
    let totalFeatures = 0;
    let totalAnnouncements = 0;
    let totalOthers = 0;
    
    filteredData.forEach(entry => {
        entry.items.forEach(item => {
            totalItems++;
            const type = item.type.toLowerCase();
            if (type === 'feature') {
                totalFeatures++;
            } else if (type === 'announcement') {
                totalAnnouncements++;
            } else {
                totalOthers++;
            }
        });
    });
    
    // Update labels with counts
    dom.metricTotal.textContent = totalItems;
    dom.metricFeatures.textContent = totalFeatures;
    dom.metricAnnouncements.textContent = totalAnnouncements;
    
    // Render Mini SVG Bar segments proportion
    if (totalItems > 0) {
        const width = 120;
        const featW = (totalFeatures / totalItems) * width;
        const annW = (totalAnnouncements / totalItems) * width;
        const otherW = (totalOthers / totalItems) * width;
        
        const featSeg = dom.categoriesChart.querySelector('.feat-seg');
        const annSeg = dom.categoriesChart.querySelector('.ann-seg');
        const otherSeg = dom.categoriesChart.querySelector('.other-seg');
        
        featSeg.setAttribute('width', featW);
        annSeg.setAttribute('x', featW);
        annSeg.setAttribute('width', annW);
        otherSeg.setAttribute('x', featW + annW);
        otherSeg.setAttribute('width', otherW);
    } else {
        // Zero state chart
        dom.categoriesChart.querySelectorAll('.chart-segment').forEach(s => s.setAttribute('width', 0));
    }
}

// Render Release Feed List
function renderFeedList(filteredData) {
    dom.releaseList.innerHTML = '';
    
    if (filteredData.length === 0) {
        dom.releaseList.classList.add('hidden');
        dom.feedEmpty.classList.remove('hidden');
        return;
    }
    
    dom.feedEmpty.classList.add('hidden');
    dom.releaseList.classList.remove('hidden');
    
    filteredData.forEach(entry => {
        const card = document.createElement('div');
        card.className = 'release-group-card';
        
        // Build items
        let itemsHtml = '';
        entry.items.forEach(item => {
            const isFav = isBookmarked(entry.date, item.originalIndex);
            const badgeClass = `badge-${item.type.toLowerCase()}`;
            
            itemsHtml += `
                <div class="release-item">
                    <div class="release-type-badge-container">
                        <span class="badge ${badgeClass}">${item.type}</span>
                        <button class="bookmark-btn ${isFav ? 'active' : ''}" 
                                data-bookmark-id="${entry.date}-${item.originalIndex}" 
                                aria-label="Bookmark this release note">
                            <svg viewBox="0 0 24 24"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>
                            <span>${isFav ? 'Bookmarked' : 'Bookmark'}</span>
                        </button>
                    </div>
                    <div class="release-description">
                        ${item.html}
                    </div>
                </div>
            `;
        });
        
        card.innerHTML = `
            <div class="release-group-header">
                <span class="release-date-title">${entry.date}</span>
                <div class="release-header-meta">
                    <a href="${entry.link}" target="_blank" rel="noopener noreferrer" class="external-link-icon" title="View official Google Cloud Release Notes page">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                            <polyline points="15 3 21 3 21 9"></polyline>
                            <line x1="10" y1="14" x2="21" y2="3"></line>
                        </svg>
                    </a>
                </div>
            </div>
            <div class="release-items-container">
                ${itemsHtml}
            </div>
        `;
        
        // Attach click listener for Bookmark buttons dynamically
        card.querySelectorAll('.bookmark-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const button = e.currentTarget;
                const bookmarkId = button.getAttribute('data-bookmark-id');
                // Extract date and index back
                const parts = bookmarkId.split('-');
                const index = parseInt(parts.pop());
                const date = parts.join('-');
                
                // Get corresponding item
                const foundEntry = filteredData.find(e => e.date === date);
                if (foundEntry) {
                    const foundItem = foundEntry.items.find(i => i.originalIndex === index);
                    if (foundItem) {
                        // Create clean item copy without highlights
                        const cleanItem = {
                            type: foundItem.type,
                            // strip highlight tags for saved bookmark if any
                            html: foundItem.html.replace(/<span class="search-highlight">(.*?)<\/span>/g, '$1')
                        };
                        toggleBookmark(date, foundEntry.link, index, cleanItem);
                    }
                }
            });
        });
        
        dom.releaseList.appendChild(card);
    });
}

// Toast notification helper
let toastTimeout;
function showToast(message) {
    clearTimeout(toastTimeout);
    dom.toastMessage.textContent = message;
    dom.toast.classList.add('show');
    
    toastTimeout = setTimeout(() => {
        dom.toast.classList.remove('show');
    }, 3000);
}

// Export parsed notes as JSON
function exportFilteredData() {
    const filtered = getFilteredData();
    if (filtered.length === 0) {
        showToast('Nothing to export!');
        return;
    }
    
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(filtered, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    
    const timestamp = new Date().toISOString().slice(0,10);
    downloadAnchor.setAttribute("download", `bigquery-release-notes-${timestamp}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showToast('Exported JSON file');
}
