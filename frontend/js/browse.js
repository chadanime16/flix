checkAuth();
loadNavbar();

let allContent = [];
let currentCategory = 'all';

async function loadAllContent() {
    const browseGrid = document.getElementById('browse-grid');
    
    try {
        const [bollyData, seriesData, animeData] = await Promise.all([
            loadJSONData('up-bolly.json'),
            loadJSONData('series-data.json'),
            loadJSONData('anime.json')
        ]);
        
        const movies = (bollyData?.movies || []).map(m => ({ ...m, category: 'bollywood' }));
        const series = (Array.isArray(seriesData) ? seriesData : []).map(s => ({ ...s, category: 'series' }));
        const anime = (animeData?.anime || []).map(a => ({ ...a, category: 'anime' }));
        
        allContent = [...movies, ...series, ...anime];
        
        browseGrid.innerHTML = '';
        displayContent(allContent);
        
    } catch (error) {
        console.error('Error loading content:', error);
        browseGrid.innerHTML = '<p style="color: rgba(255,255,255,0.6); text-align: center;">Failed to load content</p>';
    }
}

function displayContent(content) {
    const browseGrid = document.getElementById('browse-grid');
    browseGrid.innerHTML = '';
    
    content.forEach(item => {
        browseGrid.appendChild(createMovieCard(item));
    });
}

function filterContent(category) {
    currentCategory = category;
    
    // Update active button
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.category === category) {
            btn.classList.add('active');
        }
    });
    
    // Filter and display
    if (category === 'all') {
        displayContent(allContent);
    } else {
        const filtered = allContent.filter(item => item.category === category);
        displayContent(filtered);
    }
}

// Setup filter buttons
document.getElementById('category-filters').addEventListener('click', (e) => {
    if (e.target.classList.contains('filter-btn')) {
        filterContent(e.target.dataset.category);
    }
});

loadAllContent();
