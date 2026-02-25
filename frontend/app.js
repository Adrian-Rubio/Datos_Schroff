document.addEventListener('DOMContentLoaded', async () => {
    const productGrid = document.getElementById('productGrid');
    const searchInput = document.getElementById('searchInput');
    const loadMoreBtn = document.getElementById('loadMoreBtn');
    const productCount = document.getElementById('productCount');
    const currentCategoryTitle = document.getElementById('currentCategoryTitle');

    // Sidebar filters
    const categoryFilter = document.getElementById('categoryFilter');
    const uFilter = document.getElementById('uFilter');
    const dFilter = document.getElementById('dFilter');
    const hFilter = document.getElementById('hFilter');
    const wFilter = document.getElementById('wFilter');

    // Modal elements
    const modalOverlay = document.getElementById('productModal');
    const modalClose = document.getElementById('modalClose');
    const modalContent = document.getElementById('modalContent');

    let allProducts = [];
    let filteredProducts = [];
    let categories = []; // Not really used anymore, generic_categories are calculated dynamically

    let currentPage = 1;
    const itemsPerPage = 40;

    // Default filter states
    let currentFilters = {
        category: 'all',
        q: '',
        u: 'all',
        d: 'all',
        h: 'all',
        w: 'all'
    };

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

            initFilters();
            renderProducts(true);
            updateCount();

        } catch (error) {
            console.error("Error loading data:", error);
            productGrid.innerHTML = '<div class="error">Error al cargar el catálogo. Asegúrate de ejecutarlo en un servidor web local y no como protocolo file://.</div>';
        }
    }

    // Initialize Filters
    function initFilters() {
        const uniqueCategories = new Set();
        const uniqueU = new Set();
        const uniqueH = new Set();
        const uniqueW = new Set();
        const uniqueD = new Set();

        allProducts.forEach(prod => {
            if (prod.generic_category) uniqueCategories.add(prod.generic_category);

            const u = prod.attributes['Units (U)'];
            if (u && u !== '-') uniqueU.add(u);

            const h = prod.attributes['Height (H)'] || prod.attributes['Rack Height'];
            if (h && h !== '-') uniqueH.add(h);

            const w = prod.attributes['Width (W)'] || prod.attributes['Rack Width'];
            if (w && w !== '-') uniqueW.add(w);

            const d = prod.attributes['Depth (D)'] || prod.attributes['Rack Depth'];
            if (d && d !== '-') uniqueD.add(d);
        });

        const populateSelect = (selectEl, setObj, suffix = '') => {
            const sorted = Array.from(setObj).sort((a, b) => {
                const numA = parseFloat(a);
                const numB = parseFloat(b);
                if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
                return String(a).localeCompare(String(b));
            });
            sorted.forEach(val => {
                const opt = document.createElement('option');
                opt.value = val;
                opt.textContent = val + suffix;
                selectEl.appendChild(opt);
            });
        };

        populateSelect(categoryFilter, uniqueCategories);
        populateSelect(uFilter, uniqueU, ' U');
        populateSelect(hFilter, uniqueH, ' mm');
        populateSelect(wFilter, uniqueW, ' mm');
        populateSelect(dFilter, uniqueD, ' mm');

        // Add event listeners
        const filtersMap = {
            'categoryFilter': 'category',
            'uFilter': 'u',
            'hFilter': 'h',
            'wFilter': 'w',
            'dFilter': 'd'
        };

        const selects = [categoryFilter, uFilter, dFilter, hFilter, wFilter];
        selects.forEach(sel => {
            sel.addEventListener('change', () => {
                currentFilters[filtersMap[sel.id]] = sel.value;
                if (sel.id === 'categoryFilter') {
                    currentCategoryTitle.textContent = sel.options[sel.selectedIndex].text;
                }
                applyFilters();
            });
        });
    }

    // Filter Logic
    function applyFilters() {
        currentPage = 1;

        filteredProducts = allProducts.filter(prod => {
            // Category generic filter
            const matchCategory = currentFilters.category === 'all' || prod.generic_category === currentFilters.category;

            // Dimensions filters
            const pU = prod.attributes['Units (U)'] || '-';
            const pH = prod.attributes['Height (H)'] || prod.attributes['Rack Height'] || '-';
            const pW = prod.attributes['Width (W)'] || prod.attributes['Rack Width'] || '-';
            const pD = prod.attributes['Depth (D)'] || prod.attributes['Rack Depth'] || '-';

            const matchU = currentFilters.u === 'all' || pU === currentFilters.u;
            const matchH = currentFilters.h === 'all' || pH === currentFilters.h;
            const matchW = currentFilters.w === 'all' || pW === currentFilters.w;
            const matchD = currentFilters.d === 'all' || pD === currentFilters.d;

            // Search filter
            const q = currentFilters.q.toLowerCase();
            let matchSearch = true;
            if (q !== '') {
                matchSearch = (prod.sku && prod.sku.toLowerCase().includes(q)) ||
                    (prod.name && prod.name.toLowerCase().includes(q)) ||
                    (prod.gtin && String(prod.gtin).toLowerCase().includes(q)) ||
                    (prod.full_description && prod.full_description.toLowerCase().includes(q));

                if (!matchSearch) {
                    for (const key in prod.attributes) {
                        if (prod.attributes[key] && String(prod.attributes[key]).toLowerCase().includes(q)) {
                            matchSearch = true;
                            break;
                        }
                    }
                }
            }

            return matchCategory && matchU && matchH && matchW && matchD && matchSearch;
        });

        renderProducts(true);
        updateCount();
    }

    // Search Input Listener
    searchInput.addEventListener('input', (e) => {
        currentFilters.q = e.target.value;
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
            productGrid.innerHTML = '<div class="no-results">No se encontraron productos que coincidan con tu búsqueda.</div>';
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
                    imgHTML = `<div class="product-image-placeholder">Sin Imagen</div>`;
                }
            } else {
                imgHTML = `<div class="product-image-placeholder">Sin Imagen</div>`;
            }

            // Dimensions layout
            let dimHTML = '';

            // Collect dimensions from either the parsed extraction or the old Technical attributes
            const u = prod.attributes['Units (U)'] || '-';
            const h = prod.attributes['Height (H)'] || prod.attributes['Rack Height'] || '-';
            const w = prod.attributes['Width (W)'] || prod.attributes['Rack Width'] || '-';
            const d = prod.attributes['Depth (D)'] || prod.attributes['Rack Depth'] || '-';

            // Generate rows
            if (d !== '-') dimHTML += `<div class="dim-row">D - ${d} mm</div>`;
            if (h !== '-') dimHTML += `<div class="dim-row">H - ${h} mm</div>`;
            if (w !== '-') dimHTML += `<div class="dim-row">W - ${w} mm</div>`;
            if (u !== '-') dimHTML += `<div class="dim-row">U - ${u} U</div>`;

            card.innerHTML = `
                <div class="product-sku-top">${prod.sku}</div>
                <div class="product-image-wrap">
                    ${imgHTML}
                </div>
                <div class="product-info-new">
                    <div class="product-name-new" title="${prod.name}">${prod.name}</div>
                    <div class="product-dims-new">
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
        productCount.textContent = `${total} producto${total !== 1 ? 's' : ''}`;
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
                ${hasImages ? `<img src="${mainImgUrl}" class="ficha-img-main" id="fichaMainImg">` : '<div class="ficha-img-main" style="display:flex;align-items:center;justify-content:center;color:#999;background:#eee;">Sin Imagen</div>'}
                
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
            attrsHTML = '<p style="color:#666">No hay especificaciones técnicas disponibles.</p>';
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
                            <button class="btn-primary" style="margin:0;">Solicitar Oferta</button>
                            <button class="btn-secondary">Descargar Ficha Técnica</button>
                        </div>
                    </div>
                    
                    <div class="ficha-section">
                        <h4>Especificaciones Técnicas</h4>
                        ${attrsHTML}
                    </div>
                    
                    <div class="ficha-section">
                        <h4>Categorías</h4>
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
