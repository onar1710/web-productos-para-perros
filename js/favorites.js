/**
 * SISTEMA DE FAVORITOS
 * Permite guardar productos favoritos en localStorage
 */

const Favorites = {
    STORAGE_KEY: 'ppp_favorites',
    
    // Obtener favoritos
    getAll() {
        return JSON.parse(localStorage.getItem(this.STORAGE_KEY)) || [];
    },
    
    // Guardar favoritos
    save(favorites) {
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(favorites));
    },
    
    // Agregar a favoritos
    add(product) {
        const favorites = this.getAll();
        
        // Verificar si ya existe
        if (favorites.find(f => f.id === product.id)) {
            return { success: false, message: 'Ya está en favoritos' };
        }
        
        favorites.push({
            id: product.id,
            name: product.name,
            price: product.price,
            image: product.image,
            url: product.url,
            category: product.category || '',
            addedAt: new Date().toISOString()
        });
        
        this.save(favorites);
        this.updateCount();
        return { success: true, message: 'Agregado a favoritos' };
    },
    
    // Quitar de favoritos
    remove(productId) {
        let favorites = this.getAll();
        favorites = favorites.filter(f => f.id !== productId);
        this.save(favorites);
        this.updateCount();
        return { success: true, message: 'Eliminado de favoritos' };
    },
    
    // Verificar si está en favoritos
    isFavorite(productId) {
        const favorites = this.getAll();
        return favorites.some(f => f.id === productId);
    },
    
    // Toggle favorito
    toggle(product) {
        if (this.isFavorite(product.id)) {
            this.remove(product.id);
            return { added: false, message: 'Eliminado de favoritos' };
        } else {
            this.add(product);
            return { added: true, message: 'Agregado a favoritos' };
        }
    },
    
    // Obtener cantidad
    getCount() {
        return this.getAll().length;
    },
    
    // Actualizar contador en UI
    updateCount() {
        const countElements = document.querySelectorAll('.favorites-count');
        const count = this.getCount();
        
        countElements.forEach(el => {
            el.textContent = count;
            el.style.display = count > 0 ? 'flex' : 'none';
        });
    },
    
    // Vaciar favoritos
    clear() {
        this.save([]);
        this.updateCount();
    }
};

// Inicializar botones de favoritos en tarjetas de productos
function initFavoriteButtons() {
    // Buscar todos los botones de favoritos que no han sido inicializados
    const favoriteButtons = document.querySelectorAll('.btn-favorite:not([data-initialized]), .favorite-btn:not([data-initialized])');
    
    favoriteButtons.forEach(btn => {
        // Marcar como inicializado para evitar duplicados
        btn.setAttribute('data-initialized', 'true');
        
        const card = btn.closest('.product-card');
        if (!card) return;
        
        // Obtener ID único del producto - usar data-id o data-product-id o SKU
        const productId = card.dataset.id || card.dataset.productId || card.dataset.sku || card.querySelector('a')?.href?.split('/').pop()?.replace('.html', '') || Math.random().toString(36).substr(2, 9);
        
        // Verificar estado inicial
        if (Favorites.isFavorite(productId)) {
            btn.classList.add('active');
        }
        
        // Evento click
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            
            // Obtener datos frescos del producto en el momento del click
            const productName = card.querySelector('.product-title a, .product-name, h3 a, h3')?.textContent?.trim() || 'Producto';
            const priceEl = card.querySelector('.price-current, .product-price span, .product-price');
            const productPrice = priceEl?.textContent?.trim() || '$0';
            const productImage = card.querySelector('.product-image img, img')?.src || '';
            const productUrl = card.querySelector('.product-image, a')?.href || '#';
            
            const product = {
                id: productId,
                name: productName,
                price: productPrice,
                image: productImage,
                url: productUrl
            };
            
            const result = Favorites.toggle(product);
            
            if (result.added) {
                btn.classList.add('active');
                showNotification('❤️ ' + result.message, 'success');
            } else {
                btn.classList.remove('active');
                showNotification(result.message, 'info');
            }
        });
    });
}

// Renderizar favoritos en la página de favoritos
function renderFavorites() {
    const container = document.getElementById('favorites-container');
    if (!container) return;
    
    const favorites = Favorites.getAll();
    
    if (favorites.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i data-lucide="heart"></i>
                <h3>No tienes favoritos aún</h3>
                <p>Guarda los productos que te gusten para comprarlos después</p>
                <a href="index.html" class="btn-explore">Explorar productos</a>
                <div class="categories-links">
                    <a href="alimentos-para-perros.html">Alimentos</a>
                    <a href="productos-higiene-perros.html">Higiene</a>
                    <a href="productos-dentales-para-perros.html">Dentales</a>
                    <a href="juguetes-para-perros.html">Juguetes</a>
                    <a href="entrenamiento-para-perros.html">Entrenamiento</a>
                    <a href="camas-para-perros.html">Camas</a>
                    <a href="accesorios-para-perros.html">Accesorios</a>
                </div>
            </div>
        `;
        if (typeof lucide !== 'undefined') lucide.createIcons();
        return;
    }
    
    container.innerHTML = `
        <div class="favorites-header">
            <p>${favorites.length} producto${favorites.length > 1 ? 's' : ''} en favoritos</p>
            <button class="btn-clear-favorites" onclick="clearAllFavorites()">
                <i data-lucide="trash-2"></i> Vaciar favoritos
            </button>
        </div>
        <div class="favorites-grid">
            ${favorites.map(product => `
                <div class="favorite-card" data-id="${product.id}">
                    <button class="btn-remove-favorite" onclick="removeFavorite('${product.id}')" title="Quitar de favoritos">
                        <i data-lucide="x"></i>
                    </button>
                    <a href="${product.url}" class="favorite-image">
                        <img src="${product.image}" alt="${product.name}" loading="lazy">
                    </a>
                    <div class="favorite-info">
                        <a href="${product.url}" class="favorite-name">${product.name}</a>
                        <span class="favorite-price">${product.price}</span>
                    </div>
                    <button class="btn-add-cart" onclick="addFavoriteToCart('${product.id}')">
                        <i data-lucide="shopping-cart"></i> Agregar al carrito
                    </button>
                </div>
            `).join('')}
        </div>
    `;
    
    if (typeof lucide !== 'undefined') lucide.createIcons();
}

// Quitar de favoritos desde la página
function removeFavorite(productId) {
    Favorites.remove(productId);
    renderFavorites();
    showNotification('Eliminado de favoritos', 'info');
}

// Vaciar todos los favoritos
function clearAllFavorites() {
    showConfirmModal(
        '¿Vaciar favoritos?',
        'Se eliminarán todos los productos de tu lista de favoritos.',
        () => {
            Favorites.clear();
            renderFavorites();
            showNotification('Favoritos vaciados', 'info');
        }
    );
}

// Modal de confirmación personalizado
function showConfirmModal(title, message, onConfirm) {
    // Remover modal anterior si existe
    const existingModal = document.getElementById('favorites-confirm-modal');
    if (existingModal) existingModal.remove();
    
    const modal = document.createElement('div');
    modal.id = 'favorites-confirm-modal';
    modal.className = 'confirm-modal active';
    modal.innerHTML = `
        <div class="confirm-modal-content">
            <h3>${title}</h3>
            <p>${message}</p>
            <div class="confirm-modal-buttons">
                <button class="confirm-btn-cancel" onclick="closeConfirmModal()">Cancelar</button>
                <button class="confirm-btn-confirm" id="confirm-action-btn">Sí, vaciar</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    document.body.style.overflow = 'hidden';
    
    // Evento confirmar
    document.getElementById('confirm-action-btn').addEventListener('click', () => {
        closeConfirmModal();
        onConfirm();
    });
    
    // Cerrar al hacer clic fuera
    modal.addEventListener('click', (e) => {
        if (e.target === modal) closeConfirmModal();
    });
}

// Cerrar modal de confirmación
function closeConfirmModal() {
    const modal = document.getElementById('favorites-confirm-modal');
    if (modal) {
        modal.remove();
        document.body.style.overflow = '';
    }
}

// Agregar favorito al carrito
function addFavoriteToCart(productId) {
    const favorites = Favorites.getAll();
    const product = favorites.find(f => f.id === productId);
    
    if (product && typeof Cart !== 'undefined') {
        Cart.addItem({
            id: product.id,
            name: product.name,
            price: product.price,
            image: product.image,
            quantity: 1
        });
        showNotification('¡Producto agregado al carrito!', 'success');
    }
}

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', function() {
    Favorites.updateCount();
    initFavoriteButtons();
    
    // Si estamos en la página de favoritos, renderizar
    if (document.getElementById('favorites-container')) {
        renderFavorites();
    }
});

// Observar cambios en el DOM para nuevas tarjetas
const favoritesObserver = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
        if (mutation.addedNodes.length) {
            initFavoriteButtons();
        }
    });
});

document.addEventListener('DOMContentLoaded', () => {
    favoritesObserver.observe(document.body, { childList: true, subtree: true });
});
