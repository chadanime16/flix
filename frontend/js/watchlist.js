checkAuth();
loadNavbar();

async function loadWatchlist() {
    const grid = document.getElementById('watchlist-grid');
    const emptyState = document.getElementById('empty-state');
    
    try {
        const watchlistIds = await apiCall('/api/user/watchlist');
        
        grid.innerHTML = '';
        
        if (!watchlistIds || watchlistIds.length === 0) {
            grid.style.display = 'none';
            emptyState.style.display = 'block';
            return;
        }
        
        // Load all content
        const [bollyData, seriesData, animeData] = await Promise.all([
            loadJSONData('up-bolly.json'),
            loadJSONData('series-data.json'),
            loadJSONData('anime.json')
        ]);
        
        const allItems = [
            ...(bollyData?.movies || []),
            ...(Array.isArray(seriesData) ? seriesData : []),
            ...(animeData?.anime || [])
        ];
        
        const watchlistItems = allItems.filter(item => watchlistIds.includes(item.id));
        
        if (watchlistItems.length === 0) {
            grid.style.display = 'none';
            emptyState.style.display = 'block';
            return;
        }
        
        watchlistItems.forEach(item => {
            grid.appendChild(createMovieCard(item));
        });
        
    } catch (error) {
        console.error('Error loading watchlist:', error);
        grid.innerHTML = '<p style="color: rgba(255,255,255,0.6); text-align: center;">Failed to load watchlist</p>';
    }
}

loadWatchlist();
