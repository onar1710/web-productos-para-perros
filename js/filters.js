/**
 * FILTROS DE PRODUCTOS
 * Funciona en todas las páginas de categorías y todos-los-productos
 */

// Inicializar filtros cuando carga la página
document.addEventListener('DOMContentLoaded', function() {
    initFilters();
    updateProductCount();
});

// Inicializar filtros
function initFilters() {
    const categoryFilter = document.getElementById('category-filter');
    const sortFilter = document.getElementById('sort-filter');
    const typeFilter = document.getElementById('type-filter');
    
    // Filtro de categoría
    if (categoryFilter) {
        categoryFilter.addEventListener('change', function() {
            filterByCategory(this.value);
        });
    }
    
    // Filtro de ordenamiento
    if (sortFilter) {
        sortFilter.addEventListener('change', function() {
            sortProducts(this.value);
        });
    }
    
    // Filtro de tipo (para páginas de categoría individual)
    if (typeFilter) {
        typeFilter.addEventListener('change', function() {
            filterByType(this.value);
        });
    }
}

// Contar productos visibles
function updateProductCount() {
    const countElement = document.getElementById('product-count');
    if (!countElement) return;
    
    // Contar productos visibles
    const allProducts = document.querySelectorAll('.product-card');
    let visibleCount = 0;
    
    allProducts.forEach(product => {
        if (product.style.display !== 'none' && !product.closest('section[style*="display: none"]')) {
            visibleCount++;
        }
    });
    
    countElement.textContent = visibleCount;
}

// Filtrar por categoría (para página todos-los-productos)
function filterByCategory(category) {
    const sections = document.querySelectorAll('.category-products[data-category]');
    
    if (sections.length === 0) {
        // Si no hay secciones, filtrar tarjetas individuales
        filterProductCards(category);
        return;
    }
    
    if (category === 'all' || category === '') {
        sections.forEach(section => {
            section.style.display = '';
        });
    } else {
        sections.forEach(section => {
            if (section.dataset.category === category) {
                section.style.display = '';
            } else {
                section.style.display = 'none';
            }
        });
    }
    
    updateProductCount();
}

// Filtrar tarjetas de producto individuales
function filterProductCards(category) {
    const products = document.querySelectorAll('.product-card');
    
    products.forEach(product => {
        const productCategory = product.querySelector('.product-category');
        if (!productCategory) {
            product.style.display = '';
            return;
        }
        
        const categoryText = productCategory.textContent.toLowerCase().trim();
        
        if (category === 'all' || category === '') {
            product.style.display = '';
        } else if (categoryText.includes(category.toLowerCase())) {
            product.style.display = '';
        } else {
            product.style.display = 'none';
        }
    });
    
    updateProductCount();
}

// Filtrar por tipo (subcategoría)
function filterByType(type) {
    const products = document.querySelectorAll('.product-card');
    
    products.forEach(product => {
        if (type === 'all' || type === '' || type === 'Todos') {
            product.style.display = '';
        } else {
            const title = product.querySelector('.product-title a');
            if (title && title.textContent.toLowerCase().includes(type.toLowerCase())) {
                product.style.display = '';
            } else {
                product.style.display = 'none';
            }
        }
    });
    
    updateProductCount();
}

// Ordenar productos
function sortProducts(sortType) {
    const grids = document.querySelectorAll('.products-grid');
    
    grids.forEach(grid => {
        const products = Array.from(grid.querySelectorAll('.product-card'));
        
        products.sort((a, b) => {
            const priceA = extractPrice(a);
            const priceB = extractPrice(b);
            
            switch(sortType) {
                case 'Precio: menor a mayor':
                case 'price-asc':
                    return priceA - priceB;
                case 'Precio: mayor a menor':
                case 'price-desc':
                    return priceB - priceA;
                case 'Más vendidos':
                case 'best-selling':
                default:
                    return 0; // Mantener orden original
            }
        });
        
        // Reordenar en el DOM
        products.forEach(product => grid.appendChild(product));
    });
}

// Extraer precio de una tarjeta de producto
function extractPrice(productCard) {
    const priceElement = productCard.querySelector('.price-current');
    if (!priceElement) return 0;
    
    const priceText = priceElement.textContent;
    // Extraer números del precio (ej: "$90.000" -> 90000)
    const price = parseInt(priceText.replace(/[^0-9]/g, '')) || 0;
    return price;
}

// Búsqueda de productos
function searchProducts(query) {
    const products = document.querySelectorAll('.product-card');
    const searchTerm = query.toLowerCase().trim();
    
    if (!searchTerm) {
        products.forEach(product => product.style.display = '');
        updateProductCount();
        return;
    }
    
    products.forEach(product => {
        const title = product.querySelector('.product-title a');
        const category = product.querySelector('.product-category');
        
        const titleText = title ? title.textContent.toLowerCase() : '';
        const categoryText = category ? category.textContent.toLowerCase() : '';
        
        if (titleText.includes(searchTerm) || categoryText.includes(searchTerm)) {
            product.style.display = '';
        } else {
            product.style.display = 'none';
        }
    });
    
    updateProductCount();
}

// Resetear todos los filtros
function resetFilters() {
    // Resetear selects
    const categoryFilter = document.getElementById('category-filter');
    const sortFilter = document.getElementById('sort-filter');
    const typeFilter = document.getElementById('type-filter');
    
    if (categoryFilter) categoryFilter.value = 'all';
    if (sortFilter) sortFilter.selectedIndex = 0;
    if (typeFilter) typeFilter.value = 'Todos';
    
    // Mostrar todos los productos
    const products = document.querySelectorAll('.product-card');
    products.forEach(product => product.style.display = '');
    
    // Mostrar todas las secciones
    const sections = document.querySelectorAll('.category-products');
    sections.forEach(section => section.style.display = '');
    
    updateProductCount();
}
