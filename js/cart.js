/**
 * SISTEMA DE CARRITO DE COMPRAS
 * Carrito funcional con sidebar y persistencia en localStorage
 */

const Cart = {
    STORAGE_KEY: 'ppp_cart',
    
    // Obtener carrito
    getItems() {
        return JSON.parse(localStorage.getItem(this.STORAGE_KEY)) || [];
    },
    
    // Guardar carrito
    saveItems(items) {
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(items));
        this.updateUI();
    },
    
    // Agregar producto
    addItem(product) {
        const items = this.getItems();
        
        // Verificar si ya existe (por SKU o nombre)
        const existingIndex = items.findIndex(item => 
            item.sku === product.sku || item.name === product.name
        );
        
        if (existingIndex > -1) {
            items[existingIndex].quantity += 1;
        } else {
            items.push({
                id: Date.now(),
                sku: product.sku || '',
                name: product.name,
                price: product.price,
                priceNum: this.parsePrice(product.price),
                image: product.image,
                url: product.url || '',
                quantity: 1
            });
        }
        
        this.saveItems(items);
        return { success: true, message: '¡Producto agregado al carrito!' };
    },
    
    // Remover producto
    removeItem(itemId) {
        let items = this.getItems();
        items = items.filter(item => item.id !== itemId);
        this.saveItems(items);
        return { success: true, message: 'Producto eliminado' };
    },
    
    // Actualizar cantidad
    updateQuantity(itemId, quantity) {
        const items = this.getItems();
        const item = items.find(i => i.id === itemId);
        
        if (item) {
            if (quantity <= 0) {
                return this.removeItem(itemId);
            }
            item.quantity = quantity;
            this.saveItems(items);
        }
        
        return { success: true };
    },
    
    // Vaciar carrito
    clear() {
        localStorage.removeItem(this.STORAGE_KEY);
        this.updateUI();
        return { success: true, message: 'Carrito vaciado' };
    },
    
    // Obtener total de items
    getItemCount() {
        const items = this.getItems();
        return items.reduce((total, item) => total + item.quantity, 0);
    },
    
    // Obtener subtotal
    getSubtotal() {
        const items = this.getItems();
        return items.reduce((total, item) => total + (item.priceNum * item.quantity), 0);
    },
    
    // Parsear precio de string a número
    parsePrice(priceStr) {
        if (typeof priceStr === 'number') return priceStr;
        return parseInt(priceStr.replace(/[^\d]/g, '')) || 0;
    },
    
    // Formatear precio
    formatPrice(num) {
        return '$' + num.toLocaleString('es-CO');
    },
    
    // Actualizar UI del carrito
    updateUI() {
        // Actualizar contador en header
        const cartCount = document.querySelector('.cart-count');
        const count = this.getItemCount();
        
        if (cartCount) {
            cartCount.textContent = count;
            cartCount.style.display = count > 0 ? 'flex' : 'none';
        }
        
        // Actualizar sidebar si está abierto
        this.renderCartSidebar();
    }
};

// Crear sidebar del carrito
function createCartSidebar() {
    if (document.getElementById('cart-sidebar')) return;
    
    const sidebar = document.createElement('div');
    sidebar.id = 'cart-sidebar';
    sidebar.className = 'cart-sidebar';
    sidebar.innerHTML = `
        <div class="cart-sidebar-overlay" onclick="closeCartSidebar()"></div>
        <div class="cart-sidebar-content">
            <div class="cart-sidebar-header">
                <h3><i data-lucide="shopping-cart"></i> Tu Carrito</h3>
                <button class="cart-sidebar-close" onclick="closeCartSidebar()">
                    <i data-lucide="x"></i>
                </button>
            </div>
            <div class="cart-sidebar-items" id="cart-items-container">
                <!-- Items se renderizan aquí -->
            </div>
            <div class="cart-sidebar-footer">
                <div class="cart-subtotal">
                    <span>Subtotal:</span>
                    <strong id="cart-subtotal">$0</strong>
                </div>
                <div class="cart-shipping-note">
                    <i data-lucide="truck"></i>
                    <span>Envío GRATIS en compras mayores a $100.000</span>
                </div>
                <button class="cart-checkout-btn" onclick="proceedToCheckout()">
                    <i data-lucide="credit-card"></i>
                    Finalizar Compra
                </button>
                <button class="cart-whatsapp-btn" onclick="orderByWhatsApp()">
                    <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                    Pedir por WhatsApp
                </button>
                <button class="cart-clear-btn" onclick="clearCart()">
                    <i data-lucide="trash-2"></i>
                    Vaciar Carrito
                </button>
            </div>
        </div>
    `;
    
    document.body.appendChild(sidebar);
}

// Renderizar items del carrito
Cart.renderCartSidebar = function() {
    const container = document.getElementById('cart-items-container');
    const subtotalEl = document.getElementById('cart-subtotal');
    
    if (!container) return;
    
    const items = this.getItems();
    
    if (items.length === 0) {
        container.innerHTML = `
            <div class="cart-empty">
                <i data-lucide="shopping-bag"></i>
                <p>Tu carrito está vacío</p>
                <a href="/" class="cart-continue-btn">Ver productos</a>
            </div>
        `;
    } else {
        container.innerHTML = items.map(item => `
            <div class="cart-item" data-id="${item.id}">
                <div class="cart-item-image">
                    <img src="${item.image}" alt="${item.name}" loading="lazy">
                </div>
                <div class="cart-item-details">
                    <h4>${item.name}</h4>
                    <p class="cart-item-price">${item.price}</p>
                    <div class="cart-item-quantity">
                        <button onclick="updateCartQuantity(${item.id}, ${item.quantity - 1})">-</button>
                        <span>${item.quantity}</span>
                        <button onclick="updateCartQuantity(${item.id}, ${item.quantity + 1})">+</button>
                    </div>
                </div>
                <button class="cart-item-remove" onclick="removeFromCart(${item.id})">
                    <i data-lucide="x"></i>
                </button>
            </div>
        `).join('');
    }
    
    // Actualizar subtotal
    if (subtotalEl) {
        subtotalEl.textContent = this.formatPrice(this.getSubtotal());
    }
    
    // Reinicializar iconos
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }
};

// Abrir sidebar
function openCartSidebar() {
    createCartSidebar();
    Cart.renderCartSidebar();
    
    setTimeout(() => {
        document.getElementById('cart-sidebar').classList.add('active');
        document.body.style.overflow = 'hidden';
        
        if (typeof lucide !== 'undefined') {
            lucide.createIcons();
        }
    }, 10);
}

// Cerrar sidebar
function closeCartSidebar() {
    const sidebar = document.getElementById('cart-sidebar');
    if (sidebar) {
        sidebar.classList.remove('active');
        document.body.style.overflow = '';
    }
}

// Agregar al carrito (función global)
function addToCart(productData) {
    const result = Cart.addItem(productData);
    
    if (result.success) {
        showNotification(result.message, 'success');
        openCartSidebar();
    }
    
    return result;
}

// Remover del carrito
function removeFromCart(itemId) {
    Cart.removeItem(itemId);
    showNotification('Producto eliminado', 'info');
}

// Actualizar cantidad
function updateCartQuantity(itemId, quantity) {
    Cart.updateQuantity(itemId, quantity);
}

// Vaciar carrito - con modal de confirmación personalizado
function clearCart() {
    showConfirmModal(
        '¿Vaciar carrito?',
        'Se eliminarán todos los productos de tu carrito. Esta acción no se puede deshacer.',
        () => {
            Cart.clear();
            showNotification('Carrito vaciado', 'info');
        }
    );
}

// Modal de confirmación personalizado
function showConfirmModal(title, message, onConfirm) {
    // Remover modal existente si hay
    const existing = document.getElementById('confirm-modal');
    if (existing) existing.remove();
    
    const modal = document.createElement('div');
    modal.id = 'confirm-modal';
    modal.className = 'confirm-modal';
    modal.innerHTML = `
        <div class="confirm-modal-overlay"></div>
        <div class="confirm-modal-content">
            <div class="confirm-modal-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="12" y1="8" x2="12" y2="12"></line>
                    <line x1="12" y1="16" x2="12.01" y2="16"></line>
                </svg>
            </div>
            <h3>${title}</h3>
            <p>${message}</p>
            <div class="confirm-modal-buttons">
                <button class="confirm-btn-cancel" onclick="closeConfirmModal()">Cancelar</button>
                <button class="confirm-btn-confirm" id="confirm-action-btn">Sí, vaciar</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    // Animar entrada
    requestAnimationFrame(() => {
        modal.classList.add('active');
    });
    
    // Cerrar al hacer clic en overlay
    modal.querySelector('.confirm-modal-overlay').addEventListener('click', closeConfirmModal);
    
    // Botón de confirmar
    modal.querySelector('#confirm-action-btn').addEventListener('click', () => {
        closeConfirmModal();
        if (onConfirm) onConfirm();
    });
    
    // Cerrar con Escape
    const handleEscape = (e) => {
        if (e.key === 'Escape') {
            closeConfirmModal();
            document.removeEventListener('keydown', handleEscape);
        }
    };
    document.addEventListener('keydown', handleEscape);
}

function closeConfirmModal() {
    const modal = document.getElementById('confirm-modal');
    if (modal) {
        modal.classList.remove('active');
        setTimeout(() => modal.remove(), 300);
    }
}

// Proceder al checkout
function proceedToCheckout() {
    const items = Cart.getItems();
    
    if (items.length === 0) {
        showNotification('Tu carrito está vacío', 'warning');
        return;
    }
    
    // Cerrar sidebar y redirigir al checkout con ePayco
    closeCartSidebar();
    
    // Determinar la ruta correcta al checkout
    const currentPath = window.location.pathname;
    let checkoutUrl = 'pagos/checkout.html';
    
    // Si estamos en una subcarpeta de productos, ajustar la ruta
    if (currentPath.includes('/productos-') || 
        currentPath.includes('/alimentos-') || 
        currentPath.includes('/juguetes-') ||
        currentPath.includes('/camas-') ||
        currentPath.includes('/accesorios-') ||
        currentPath.includes('/entrenamiento-')) {
        checkoutUrl = '../pagos/checkout.html';
    }
    
    window.location.href = checkoutUrl;
}

// Pedir por WhatsApp
function orderByWhatsApp() {
    const items = Cart.getItems();
    
    if (items.length === 0) {
        showNotification('Tu carrito está vacío', 'warning');
        return;
    }
    
    // Construir mensaje
    let message = '¡Hola! 🐕 Quiero hacer un pedido:\n\n';
    
    items.forEach((item, index) => {
        message += `${index + 1}. ${item.name}\n`;
        message += `   Cantidad: ${item.quantity}\n`;
        message += `   Precio: ${item.price}\n\n`;
    });
    
    message += `📦 *Subtotal: ${Cart.formatPrice(Cart.getSubtotal())}*\n\n`;
    message += '¿Me pueden confirmar disponibilidad y costo de envío?';
    
    // Obtener datos del usuario si está logueado
    if (typeof Auth !== 'undefined' && Auth.isLoggedIn()) {
        const user = Auth.getCurrentUser();
        if (user) {
            message += `\n\n👤 *Datos del cliente:*\n`;
            message += `Nombre: ${user.nombre}\n`;
            message += `Email: ${user.email}\n`;
            if (user.telefono) message += `Teléfono: ${user.telefono}\n`;
        }
    }
    
    const whatsappNumber = '573107851074';
    const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
    
    window.open(whatsappUrl, '_blank');
}

// Inicializar carrito
function initCart() {
    // Crear sidebar
    createCartSidebar();
    
    // Actualizar UI
    Cart.updateUI();
    
    // Conectar botón del header
    const cartBtn = document.querySelector('.cart-btn');
    if (cartBtn) {
        cartBtn.addEventListener('click', (e) => {
            e.preventDefault();
            openCartSidebar();
        });
    }
    
    // Conectar botones "Agregar al carrito" en tarjetas de producto
    initAddToCartButtons();
}

// Inicializar botones de agregar al carrito
function initAddToCartButtons() {
    // Botones en tarjetas de producto (páginas de categoría e inicio)
    document.querySelectorAll('.product-card .add-to-cart, .product-card .btn-primary').forEach(btn => {
        // Evitar duplicar listeners
        if (btn.dataset.cartInit) return;
        btn.dataset.cartInit = 'true';
        
        btn.addEventListener('click', function(e) {
            e.preventDefault();
            
            const card = this.closest('.product-card');
            if (!card) return;
            
            // Extraer datos del producto
            const nameEl = card.querySelector('h3 a, h3');
            const priceEl = card.querySelector('.price-current, .product-price');
            const imageEl = card.querySelector('.product-image img, img');
            const linkEl = card.querySelector('a[href*=".html"]');
            
            const product = {
                sku: card.dataset.sku || card.dataset.id || '',
                name: nameEl ? nameEl.textContent.trim() : 'Producto',
                price: priceEl ? priceEl.textContent.trim() : '$0',
                image: imageEl ? imageEl.src : '',
                url: linkEl ? linkEl.href : ''
            };
            
            addToCart(product);
            animateAddToCartButton(this);
        });
    });
    
    // Botón en página de artículo/producto individual
    document.querySelectorAll('.add-to-cart-main, .product-actions .btn-primary').forEach(btn => {
        if (btn.dataset.cartInit) return;
        btn.dataset.cartInit = 'true';
        
        btn.addEventListener('click', function(e) {
            e.preventDefault();
            
            // Extraer datos de la página de producto
            const nameEl = document.querySelector('.product-info-detail h1, .product-detail h1, h1');
            const priceEl = document.querySelector('.product-price-detail .price-current, .price-current');
            const imageEl = document.querySelector('.main-image img, .product-gallery img, #mainImage');
            const skuEl = document.querySelector('.sku');
            const quantityEl = document.getElementById('quantity');
            
            const quantity = quantityEl ? parseInt(quantityEl.value) || 1 : 1;
            
            const product = {
                sku: skuEl ? skuEl.textContent.replace('SKU:', '').trim() : '',
                name: nameEl ? nameEl.textContent.trim() : 'Producto',
                price: priceEl ? priceEl.textContent.trim() : '$0',
                image: imageEl ? imageEl.src : '',
                url: window.location.href
            };
            
            // Agregar según cantidad seleccionada
            for (let i = 0; i < quantity; i++) {
                Cart.addItem(product);
            }
            
            showNotification(`¡${quantity > 1 ? quantity + ' productos agregados' : 'Producto agregado'} al carrito!`, 'success');
            openCartSidebar();
            animateAddToCartButton(this);
        });
    });
}

// Animación del botón de agregar al carrito
function animateAddToCartButton(btn) {
    const originalHTML = btn.innerHTML;
    btn.innerHTML = '<i data-lucide="check"></i> ¡Agregado!';
    btn.style.background = '#48BB78';
    
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }
    
    setTimeout(() => {
        btn.innerHTML = originalHTML;
        btn.style.background = '';
        if (typeof lucide !== 'undefined') {
            lucide.createIcons();
        }
    }, 2000);
}

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', initCart);

// Re-inicializar botones cuando se cargue contenido dinámico
const cartObserver = new MutationObserver(() => {
    initAddToCartButtons();
});

document.addEventListener('DOMContentLoaded', () => {
    cartObserver.observe(document.body, { childList: true, subtree: true });
});
