document.addEventListener('DOMContentLoaded', async () => {
    const productGrid = document.getElementById('productGrid');
    const categoryList = document.getElementById('categoryList');
    const searchInput = document.getElementById('searchInput');
    const loadMoreBtn = document.getElementById('loadMoreBtn');
    const productCount = document.getElementById('productCount');
    const currentCategoryTitle = document.getElementById('currentCategoryTitle');

    // Modal elements
    const modalOverlay = document.getElementById('productModal');
    const modalClose = document.getElementById('modalClose');
    const modalContent = document.getElementById('modalContent');

    let allProducts = [];
    let filteredProducts = [];
    let categories = [];

    let currentPage = 1;
    const itemsPerPage = 40;
    let currentCategory = 'all';
    let currentSearchQuery = '';

    // Initialize
    async function init() {
        try {
            // Load data parallelly
            const [productsRes, categoriesRes] = await Promise.all([
                fetch('../catalog_data/products.json'),
                fetch('../catalog_data/categories.json')
            ]);

            allProducts = await productsRes.json();
            categories = await categoriesRes.json();

            filteredProducts = [...allProducts];

            renderCategories();
            renderProducts(true);
            updateCount();

        } catch (error) {
            console.error("Error loading data:", error);
            productGrid.innerHTML = '<div class="error">Failed to load catalog data. Ensure you are running this on a web server, not a file:// protocol.</div>';
        }
    }

    // Render Sidebar Categories
    function renderCategories() {
        // Clear except 'All'
        categoryList.innerHTML = '<li class="cat-item active" data-category="all">All Products</li>';

        // Take top 50 categories so UI isn't overwhelmed, or just render all
        categories.slice(0, 100).forEach(cat => {
            const li = document.createElement('li');
            li.className = 'cat-item';
            li.dataset.category = cat;
            li.textContent = cat;
            categoryList.appendChild(li);
        });

        // Category click listener
        categoryList.addEventListener('click', (e) => {
            if (e.target.classList.contains('cat-item')) {
                // Update active state
                document.querySelectorAll('.cat-item').forEach(el => el.classList.remove('active'));
                e.target.classList.add('active');

                currentCategory = e.target.dataset.category;
                currentCategoryTitle.textContent = e.target.textContent;

                applyFilters();
            }
        });
    }

    // Filter Logic
    function applyFilters() {
        currentPage = 1; // reset pagination

        filteredProducts = allProducts.filter(prod => {
            // Category filter
            const matchCategory = currentCategory === 'all' || prod.categories.includes(currentCategory);

            // Search filter (SKU, Name, GTIN)
            const q = currentSearchQuery.toLowerCase();
            const matchSearch = q === '' ||
                (prod.sku && prod.sku.toLowerCase().includes(q)) ||
                (prod.name && prod.name.toLowerCase().includes(q)) ||
                (prod.gtin && String(prod.gtin).toLowerCase().includes(q));

            return matchCategory && matchSearch;
        });

        renderProducts(true);
        updateCount();
    }

    // Search Input Listener
    searchInput.addEventListener('input', (e) => {
        currentSearchQuery = e.target.value;
        applyFilters();
    });

    // Load More Listener
    loadMoreBtn.addEventListener('click', () => {
        currentPage++;
        renderProducts(false);
    });

    // Render Product Grid
    function renderProducts(clearGrid = false) {
        if (clearGrid) {
            productGrid.innerHTML = '';
            // Scroll to top of content
            document.querySelector('.main-content').scrollTop = 0;
        }

        const start = (currentPage - 1) * itemsPerPage;
        const end = start + itemsPerPage;
        const pageProducts = filteredProducts.slice(start, end);

        if (pageProducts.length === 0 && clearGrid) {
            productGrid.innerHTML = '<div class="no-results">No products found matching your criteria.</div>';
            loadMoreBtn.style.display = 'none';
            return;
        }

        const fragment = document.createDocumentFragment();

        pageProducts.forEach(prod => {
            const card = document.createElement('div');
            card.className = 'product-card';
            card.onclick = () => openModal(prod);

            // Image logic
            let imgHTML = '';
            if (prod.images && prod.images.length > 0) {
                // Grab first valid image URL
                const img = prod.images.find(i => i.webp_card || i.webp || i.original);
                if (img) {
                    const src = img.webp_card || img.webp || img.original;
                    imgHTML = `<img src="${src}" alt="${prod.name}">`;
                } else {
                    imgHTML = `<div class="product-image-placeholder">No Image Available</div>`;
                }
            } else {
                imgHTML = `<div class="product-image-placeholder">No Image Available</div>`;
            }

            // Dimensions if available
            let dimHTML = '';
            if (prod.attributes['Rack Height'] || prod.attributes['Rack Width']) {
                const h = prod.attributes['Rack Height'] || '-';
                const w = prod.attributes['Rack Width'] || '-';
                dimHTML = `<span class="pill">${h} x ${w}</span>`;
            }

            card.innerHTML = `
                <div class="product-image-wrap">
                    ${imgHTML}
                </div>
                <div class="product-info">
                    <div class="product-sku">${prod.sku}</div>
                    <div class="product-name" title="${prod.name}">${prod.name}</div>
                    <div class="product-meta">
                        <span>${prod.sap ? 'Ref: ' + prod.sap : ''}</span>
                        ${dimHTML}
                    </div>
                </div>
            `;
            fragment.appendChild(card);
        });

        productGrid.appendChild(fragment);

        // Hide load more button if we reached the end
        if (end >= filteredProducts.length) {
            loadMoreBtn.style.display = 'none';
        } else {
            loadMoreBtn.style.display = 'block';
        }
    }

    function updateCount() {
        const total = filteredProducts.length;
        productCount.textContent = `${total} product${total !== 1 ? 's' : ''}`;
    }

    // --- Modal Logic ---

    function openModal(prod) {
        modalOverlay.classList.add('active');
        document.body.style.overflow = 'hidden'; // avoid background scroll

        // Get all valid image URLs
        const validImages = [];
        if (prod.images && prod.images.length > 0) {
            prod.images.forEach(img => {
                const url = img.original || img.webp || img.webp_card;
                if (url) validImages.push(url);
            });
        }

        const mainImgUrl = validImages.length > 0 ? validImages[0] : '';
        const hasImages = validImages.length > 0;

        let galleryHTML = `
            <div class="ficha-gallery">
                ${hasImages ? `<img src="${mainImgUrl}" class="ficha-img-main" id="fichaMainImg">` : '<div class="ficha-img-main" style="display:flex;align-items:center;justify-content:center;color:#999;background:#eee;">No Image</div>'}
                
                ${validImages.length > 1 ? `
                    <div class="ficha-thumbnails">
                        ${validImages.map((img, i) => `<img src="${img}" class="ficha-thumb ${i === 0 ? 'active' : ''}" data-src="${img}" onclick="updateMainImg(this)">`).join('')}
                    </div>
                ` : ''}
            </div>
        `;

        // Attrs Table
        const attrKeys = Object.keys(prod.attributes).sort();
        let attrsHTML = '';
        if (attrKeys.length > 0) {
            attrsHTML = `
                <table class="specs-table">
                    <tbody>
                        ${attrKeys.map(k => {
                // Only show if value exists
                if (prod.attributes[k]) {
                    return `<tr><td>${escapeHTML(k)}</td><td>${escapeHTML(prod.attributes[k])}</td></tr>`;
                }
                return '';
            }).join('')}
                    </tbody>
                </table>
            `;
        } else {
            attrsHTML = '<p style="color:#666">No technical specifications available.</p>';
        }

        modalContent.innerHTML = `
            <div class="ficha">
                ${galleryHTML}
                <div class="ficha-details">
                    <div class="ficha-header">
                        <div class="ficha-sku">
                            ${prod.sku}
                            ${prod.sap ? `<span>SAP: ${prod.sap}</span>` : ''}
                            ${prod.gtin ? `<span>GTIN: ${prod.gtin}</span>` : ''}
                        </div>
                        <h2 class="ficha-title">${prod.name}</h2>
                        
                        <div class="ficha-actions">
                            <button class="btn-primary" style="margin:0;">Request Quote</button>
                            <button class="btn-secondary">Download Datasheet</button>
                        </div>
                    </div>
                    
                    <div class="ficha-section">
                        <h4>Technical Specifications</h4>
                        ${attrsHTML}
                    </div>
                    
                    <div class="ficha-section">
                        <h4>Categories</h4>
                        <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
                            ${prod.categories.map(c => `<span class="pill" style="border-color:#0070f3; color:#0070f3">${c}</span>`).join('')}
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Allow updating main image clicking thumbs
        window.updateMainImg = function (el) {
            const main = document.getElementById('fichaMainImg');
            main.src = el.dataset.src;
            document.querySelectorAll('.ficha-thumb').forEach(t => t.classList.remove('active'));
            el.classList.add('active');
        }
    }

    function closeModal() {
        modalOverlay.classList.remove('active');
        document.body.style.overflow = '';
        setTimeout(() => {
            modalContent.innerHTML = '';
        }, 300); // Wait for transition
    }

    modalClose.addEventListener('click', closeModal);
    modalOverlay.addEventListener('click', (e) => {
        if (e.target === modalOverlay) closeModal();
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modalOverlay.classList.contains('active')) {
            closeModal();
        }
    });

    // Helper to prevent XSS
    function escapeHTML(str) {
        if (!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    // Start
    init();
});
