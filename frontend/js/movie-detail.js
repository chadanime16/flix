checkAuth();
loadNavbar();

const urlParams = new URLSearchParams(window.location.search);
const movieId = urlParams.get('id');

if (!movieId) {
    window.location.href = '/home.html';
}

async function loadMovieDetail() {
    const container = document.getElementById('movie-container');
    
    try {
        // Load all data to find the movie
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
        
        const movie = allItems.find(m => m.id === movieId);
        
        if (!movie) {
            container.innerHTML = '<p style="color: rgba(255,255,255,0.6); text-align: center; padding: 100px 20px;">Movie not found</p>';
            return;
        }
        
        displayMovieDetail(movie);
        
    } catch (error) {
        console.error('Error loading movie:', error);
        container.innerHTML = '<p style="color: rgba(255,255,255,0.6); text-align: center; padding: 100px 20px;">Failed to load movie details</p>';
    }
}

function displayMovieDetail(movie) {
    const container = document.getElementById('movie-container');
    
    const genres = Array.isArray(movie.genres) ? movie.genres : [];
    const cast = Array.isArray(movie.cast) ? movie.cast : [];
    const urls = movie.urls || {};
    const downloadLinks = movie.download_links || {};
    
    let html = `
        <div class="detail-hero">
            <div class="detail-hero-bg" style="background-image: url(${movie.image})"></div>
            <div class="detail-content">
                <div class="detail-info">
                    <h1 class="detail-title">${movie.title}</h1>
                    <div class="detail-meta">
                        ${movie.year ? `<span class="meta-badge">${movie.year}</span>` : ''}
                        ${movie.rating && movie.rating !== 'N/A' ? `
                            <span class="meta-badge">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="#fbbf24" stroke="#fbbf24" stroke-width="2">
                                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                                </svg>
                                ${movie.rating}
                            </span>
                        ` : ''}
                        ${movie.duration ? `<span class="meta-badge">${movie.duration}</span>` : ''}
                    </div>
                    
                    ${genres.length > 0 ? `
                        <div class="detail-genres">
                            ${genres.map(g => `<span class="genre-badge">${g}</span>`).join('')}
                        </div>
                    ` : ''}
                    
                    ${movie.description ? `<p class="detail-description">${movie.description}</p>` : ''}
                    
                    <div class="detail-actions">
                        <button class="btn btn-primary action-btn" id="add-watchlist-btn">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
                            </svg>
                            Add to Watchlist
                        </button>
                    </div>
                    
                    ${cast.length > 0 ? `
                        <div class="detail-cast">
                            <div class="cast-label">Cast</div>
                            <div class="cast-list">${cast.slice(0, 5).join(', ')}</div>
                        </div>
                    ` : ''}
                    
                    ${movie.director ? `
                        <div class="detail-cast">
                            <div class="cast-label">Director</div>
                            <div class="cast-list">${movie.director}</div>
                        </div>
                    ` : ''}
                </div>
            </div>
        </div>
    `;
    
    // Streaming section
    if (Object.keys(urls).length > 0) {
        html += `
            <div class="streaming-section">
                <h2 class="section-title">Watch Online</h2>
                <div class="streaming-options">
                    ${Object.entries(urls).map(([platform, url]) => `
                        <a href="${url}" target="_blank" class="stream-btn" data-testid="stream-${platform}">
                            ${platform.toUpperCase()}
                        </a>
                    `).join('')}
                </div>
                
                ${Object.keys(downloadLinks).length > 0 ? `
                    <div class="download-section">
                        <h3 class="section-title" style="font-size: 24px;">Download</h3>
                        <div class="download-links">
                            ${Object.entries(downloadLinks).map(([quality, url]) => `
                                <a href="${url}" target="_blank" class="download-btn" data-testid="download-${quality}">
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                                        <polyline points="7 10 12 15 17 10"></polyline>
                                        <line x1="12" y1="15" x2="12" y2="3"></line>
                                    </svg>
                                    ${quality.toUpperCase()}
                                </a>
                            `).join('')}
                        </div>
                    </div>
                ` : ''}
            </div>
        `;
    }
    
    container.innerHTML = html;
    
    // Add to watchlist handler
    const watchlistBtn = document.getElementById('add-watchlist-btn');
    if (watchlistBtn) {
        watchlistBtn.addEventListener('click', async () => {
            try {
                await apiCall('/api/user/watchlist', {
                    method: 'POST',
                    body: JSON.stringify({ movieId: movie.id })
                });
                watchlistBtn.innerHTML = `
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="white" stroke="currentColor" stroke-width="2">
                        <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
                    </svg>
                    Added to Watchlist
                `;
                watchlistBtn.disabled = true;
            } catch (error) {
                alert('Failed to add to watchlist');
            }
        });
    }
}

loadMovieDetail();
