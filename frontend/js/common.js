const BACKEND_URL = window.location.origin;

// Check authentication
function checkAuth() {
    const token = localStorage.getItem('token');
    if (!token) {
        if (!window.location.pathname.includes('index.html') && window.location.pathname !== '/') {
            window.location.href = '/index.html';
        }
        return null;
    }
    return token;
}

// API Helper
async function apiCall(endpoint, options = {}) {
    const token = localStorage.getItem('token');
    const headers = {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` }),
        ...options.headers
    };

    try {
        const response = await fetch(`${BACKEND_URL}${endpoint}`, {
            ...options,
            headers
        });
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || 'Something went wrong');
        }
        
        return data;
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
}

// Load user info and create navbar
async function loadNavbar() {
    const navbarEl = document.getElementById('navbar');
    if (!navbarEl) return;

    const token = checkAuth();
    if (!token) return;

    try {
        const user = await apiCall('/api/auth/verify');
        
        navbarEl.innerHTML = `
            <div class="navbar-container">
                <a href="/home.html" class="navbar-brand" data-testid="navbar-brand">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <rect x="2" y="7" width="20" height="15" rx="2" ry="2"></rect>
                        <polyline points="7 2 12 7 17 2"></polyline>
                    </svg>
                    <span>FlixWave</span>
                </a>

                <div class="navbar-links" id="navbar-links">
                    <a href="/home.html" class="nav-link ${window.location.pathname.includes('home') ? 'active' : ''}" data-testid="nav-home">Home</a>
                    <a href="/browse.html" class="nav-link ${window.location.pathname.includes('browse') ? 'active' : ''}" data-testid="nav-browse">Browse</a>
                    <a href="/watchlist.html" class="nav-link ${window.location.pathname.includes('watchlist') ? 'active' : ''}" data-testid="nav-watchlist">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
                        </svg>
                        Watchlist
                    </a>
                    <a href="/search.html" class="nav-link ${window.location.pathname.includes('search') ? 'active' : ''}" data-testid="nav-search">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <circle cx="11" cy="11" r="8"></circle>
                            <path d="m21 21-4.35-4.35"></path>
                        </svg>
                        Search
                    </a>
                </div>

                <div class="navbar-actions">
                    <div class="user-profile" data-testid="user-profile">
                        <div class="user-avatar">${user.username?.[0]?.toUpperCase() || 'U'}</div>
                        <span class="user-name">${user.username || 'User'}</span>
                    </div>
                    <button class="btn-icon" id="logout-btn" data-testid="logout-button" title="Logout">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                            <polyline points="16 17 21 12 16 7"></polyline>
                            <line x1="21" y1="12" x2="9" y2="12"></line>
                        </svg>
                    </button>
                </div>

                <button class="mobile-menu-toggle" id="mobile-toggle" data-testid="mobile-menu-toggle">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <line x1="3" y1="12" x2="21" y2="12"></line>
                        <line x1="3" y1="6" x2="21" y2="6"></line>
                        <line x1="3" y1="18" x2="21" y2="18"></line>
                    </svg>
                </button>
            </div>
        `;

        // Logout handler
        document.getElementById('logout-btn').addEventListener('click', () => {
            localStorage.removeItem('token');
            window.location.href = '/index.html';
        });

        // Mobile menu toggle
        const mobileToggle = document.getElementById('mobile-toggle');
        const navbarLinks = document.getElementById('navbar-links');
        mobileToggle.addEventListener('click', () => {
            navbarLinks.classList.toggle('mobile-open');
        });
    } catch (error) {
        console.error('Failed to load user:', error);
        localStorage.removeItem('token');
        window.location.href = '/index.html';
    }
}

// Create horizontal movie card
function createMovieCard(movie) {
    const card = document.createElement('div');
    card.className = 'movie-card';
    card.setAttribute('data-testid', `movie-card-${movie.id}`);
    
    const genres = Array.isArray(movie.genres) ? movie.genres : [];
    const genresHTML = genres.slice(0, 2).map(g => 
        `<span class="movie-card-genre">${g}</span>`
    ).join('');
    
    card.innerHTML = `
        <img src="${movie.image}" alt="${movie.title}" class="movie-card-image" loading="lazy">
        <div class="movie-card-overlay">
            <div>
                <h3 class="movie-card-title" data-testid="card-title-${movie.id}">${movie.title}</h3>
                <div class="movie-card-meta">
                    ${movie.year ? `<span class="movie-card-year">${movie.year}</span>` : ''}
                    ${movie.rating && movie.rating !== 'N/A' ? `
                        <span class="movie-card-rating">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="#fbbf24" stroke="#fbbf24" stroke-width="2">
                                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                            </svg>
                            ${movie.rating}
                        </span>
                    ` : ''}
                </div>
                ${genresHTML ? `<div class="movie-card-genres">${genresHTML}</div>` : ''}
            </div>
        </div>
        <div class="movie-card-play" data-testid="play-button-${movie.id}">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="white" stroke="currentColor" stroke-width="2">
                <polygon points="5 3 19 12 5 21 5 3"></polygon>
            </svg>
        </div>
    `;
    
    card.addEventListener('click', () => {
        window.location.href = `/movie-detail.html?id=${movie.id}`;
    });
    
    return card;
}

// Create movie row
function createMovieRow(title, movies) {
    if (!movies || movies.length === 0) return null;
    
    const row = document.createElement('div');
    row.className = 'movie-row';
    row.setAttribute('data-testid', `movie-row-${title.toLowerCase().replace(/\s+/g, '-')}`);
    
    const rowTitle = document.createElement('h2');
    rowTitle.className = 'row-title';
    rowTitle.textContent = title;
    
    const container = document.createElement('div');
    container.className = 'row-container';
    
    const scrollLeft = document.createElement('button');
    scrollLeft.className = 'scroll-btn scroll-left';
    scrollLeft.setAttribute('data-testid', 'scroll-left-button');
    scrollLeft.innerHTML = `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"></polyline></svg>`;
    
    const movieList = document.createElement('div');
    movieList.className = 'movie-list';
    movies.forEach(movie => {
        movieList.appendChild(createMovieCard(movie));
    });
    
    const scrollRight = document.createElement('button');
    scrollRight.className = 'scroll-btn scroll-right';
    scrollRight.setAttribute('data-testid', 'scroll-right-button');
    scrollRight.innerHTML = `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"></polyline></svg>`;
    
    scrollLeft.addEventListener('click', () => {
        movieList.scrollBy({ left: -800, behavior: 'smooth' });
    });
    
    scrollRight.addEventListener('click', () => {
        movieList.scrollBy({ left: 800, behavior: 'smooth' });
    });
    
    container.appendChild(scrollLeft);
    container.appendChild(movieList);
    container.appendChild(scrollRight);
    
    row.appendChild(rowTitle);
    row.appendChild(container);
    
    return row;
}

// Load JSON data
async function loadJSONData(filename) {
    try {
        const response = await fetch(`/data/${filename}`);
        const data = await response.json();
        return data;
    } catch (error) {
        console.error(`Error loading ${filename}:`, error);
        return null;
    }
}
