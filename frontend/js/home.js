checkAuth();
loadNavbar();

let allMovies = [];
let allSeries = [];
let allAnime = [];

async function loadContent() {
    const loading = document.getElementById('loading');
    const contentRows = document.getElementById('content-rows');
    const heroSection = document.getElementById('hero-section');
    
    try {
        // Load all JSON data
        const [bollyData, seriesData, animeData] = await Promise.all([
            loadJSONData('up-bolly.json'),
            loadJSONData('series-data.json'),
            loadJSONData('anime.json')
        ]);
        
        allMovies = bollyData?.movies || [];
        allSeries = Array.isArray(seriesData) ? seriesData : [];
        allAnime = animeData?.anime || [];
        
        // Set hero movie
        if (allMovies.length > 0) {
            const heroMovie = allMovies[0];
            displayHero(heroMovie);
        }
        
        // Clear loading
        loading.style.display = 'none';
        
        // Create rows
        const trending = [...allMovies, ...allSeries].slice(0, 20);
        contentRows.appendChild(createMovieRow('Trending Now', trending));
        contentRows.appendChild(createMovieRow('Bollywood Movies', allMovies.slice(0, 20)));
        contentRows.appendChild(createMovieRow('Popular Series', allSeries.slice(0, 20)));
        contentRows.appendChild(createMovieRow('Anime Collection', allAnime.slice(0, 20)));
        
    } catch (error) {
        console.error('Error loading content:', error);
        loading.innerHTML = '<p style="color: rgba(255,255,255,0.6);">Failed to load content</p>';
    }
}

function displayHero(movie) {
    const heroSection = document.getElementById('hero-section');
    const heroBg = document.getElementById('hero-bg');
    const heroTitle = document.getElementById('hero-title');
    const heroMeta = document.getElementById('hero-meta');
    const heroGenres = document.getElementById('hero-genres');
    const heroDescription = document.getElementById('hero-description');
    const heroPlayBtn = document.getElementById('hero-play-btn');
    const heroInfoBtn = document.getElementById('hero-info-btn');
    
    heroSection.style.display = 'flex';
    heroBg.style.backgroundImage = `url(${movie.image})`;
    heroTitle.textContent = movie.title;
    
    // Meta
    let metaHTML = '';
    if (movie.year) metaHTML += `<span class="meta-item">${movie.year}</span>`;
    if (movie.rating && movie.rating !== 'N/A') metaHTML += `<span class="meta-item">⭐ ${movie.rating}</span>`;
    if (movie.duration) metaHTML += `<span class="meta-item">${movie.duration}</span>`;
    heroMeta.innerHTML = metaHTML;
    
    // Genres
    if (movie.genres && movie.genres.length > 0) {
        heroGenres.innerHTML = movie.genres.slice(0, 3).map(g => 
            `<span class="genre-tag">${g}</span>`
        ).join('');
    }
    
    // Description
    if (movie.description) {
        heroDescription.textContent = movie.description.slice(0, 250) + '...';
    }
    
    // Buttons
    heroPlayBtn.onclick = () => window.location.href = `/movie-detail.html?id=${movie.id}`;
    heroInfoBtn.onclick = () => window.location.href = `/movie-detail.html?id=${movie.id}`;
}

loadContent();
