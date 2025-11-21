checkAuth();
loadNavbar();

let allContent = [];
let searchTimeout;

const searchInput = document.getElementById('search-input');
const searchResults = document.getElementById('search-results');

async function loadAllContent() {
    try {
        const [bollyData, seriesData, animeData] = await Promise.all([
            loadJSONData('up-bolly.json'),
            loadJSONData('series-data.json'),
            loadJSONData('anime.json')
        ]);
        
        allContent = [
            ...(bollyData?.movies || []),
            ...(Array.isArray(seriesData) ? seriesData : []),
            ...(animeData?.anime || [])
        ];
    } catch (error) {
        console.error('Error loading content:', error);
    }
}

function performSearch(query) {
    if (!query || query.trim().length === 0) {
        searchResults.innerHTML = `
            <div class="search-placeholder">
                <svg width="100" height="100" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <circle cx="11" cy="11" r="8"></circle>
                    <path d="m21 21-4.35-4.35"></path>
                </svg>
                <h2>Find your next favorite</h2>
                <p>Search for movies, series, and anime from our vast collection</p>
            </div>
        `;
        return;
    }
    
    const lowerQuery = query.toLowerCase();
    const results = allContent.filter(item => {
        const titleMatch = item.title?.toLowerCase().includes(lowerQuery);
        const genreMatch = Array.isArray(item.genres) && item.genres.some(g => g.toLowerCase().includes(lowerQuery));
        const yearMatch = item.year?.includes(lowerQuery);
        return titleMatch || genreMatch || yearMatch;
    });
    
    if (results.length === 0) {
        searchResults.innerHTML = `
            <div class="search-placeholder">
                <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <circle cx="11" cy="11" r="8"></circle>
                    <path d="m21 21-4.35-4.35"></path>
                </svg>
                <h2>No results found</h2>
                <p>Try searching with different keywords</p>
            </div>
        `;
        return;
    }
    
    const resultsGrid = document.createElement('div');
    resultsGrid.className = 'results-grid';
    results.forEach(item => {
        resultsGrid.appendChild(createMovieCard(item));
    });
    
    searchResults.innerHTML = '';
    searchResults.appendChild(resultsGrid);
}

searchInput.addEventListener('input', (e) => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
        performSearch(e.target.value);
    }, 300);
});

loadAllContent();
