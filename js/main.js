/**
 * PRODUCTOS PARA PERROS - JavaScript Principal
 * productosparaperros.co
 */

document.addEventListener('DOMContentLoaded', function() {
    // Initialize all components
    initMobileMenu();
    initStickyHeader();
    initCartFunctionality();
    initNewsletterForm();
    initScrollAnimations();
    initSearchFunctionality();
});

/**
 * Mobile Menu Toggle
 */
function initMobileMenu() {
    const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
    const navCategories = document.querySelector('.nav-categories');
    
    if (mobileMenuBtn && navCategories) {
        mobileMenuBtn.addEventListener('click', function() {
            const isExpanded = this.getAttribute('aria-expanded') === 'true';
            this.setAttribute('aria-expanded', !isExpanded);
            navCategories.classList.toggle('mobile-open');
            
            // Toggle icon
            const icon = this.querySelector('svg');
            if (icon) {
                if (isExpanded) {
                    icon.setAttribute('data-lucide', 'menu');
                } else {
                    icon.setAttribute('data-lucide', 'x');
                }
                lucide.createIcons();
            }
        });
    }
}

/**
 * Sticky Header with shadow on scroll
 */
function initStickyHeader() {
    const header = document.getElementById('header');
    let lastScrollY = window.scrollY;
    
    if (header) {
        window.addEventListener('scroll', function() {
            const currentScrollY = window.scrollY;
            
            if (currentScrollY > 100) {
                header.classList.add('scrolled');
            } else {
                header.classList.remove('scrolled');
            }
            
            // Hide/show header on scroll direction
            if (currentScrollY > lastScrollY && currentScrollY > 200) {
                header.style.transform = 'translateY(-100%)';
            } else {
                header.style.transform = 'translateY(0)';
            }
            
            lastScrollY = currentScrollY;
        }, { passive: true });
    }
}

/**
 * Cart Functionality
 */
function initCartFunctionality() {
    const addToCartButtons = document.querySelectorAll('.add-to-cart');
    const cartCount = document.querySelector('.cart-count');
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    
    // Update cart count on load
    updateCartCount();
    
    addToCartButtons.forEach(button => {
        button.addEventListener('click', function(e) {
            e.preventDefault();
            
            const productCard = this.closest('.product-card');
            const productName = productCard.querySelector('h3 a').textContent;
            const productPrice = productCard.querySelector('.price-current').textContent;
            const productImage = productCard.querySelector('.product-image img').src;
            
            // Add to cart
            const product = {
                id: Date.now(),
                name: productName,
                price: productPrice,
                image: productImage,
                quantity: 1
            };
            
            cart.push(product);
            localStorage.setItem('cart', JSON.stringify(cart));
            
            // Update UI
            updateCartCount();
            showNotification('¡Producto agregado al carrito!', 'success');
            
            // Button animation
            this.innerHTML = '<svg class="check-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg> ¡Agregado!';
            this.classList.add('added');
            
            setTimeout(() => {
                this.innerHTML = '<i data-lucide="shopping-cart"></i> Agregar al Carrito';
                this.classList.remove('added');
                lucide.createIcons();
            }, 2000);
        });
    });
    
    function updateCartCount() {
        if (cartCount) {
            cartCount.textContent = cart.length;
            cartCount.style.display = cart.length > 0 ? 'flex' : 'none';
        }
    }
}

/**
 * Newsletter Form
 */
function initNewsletterForm() {
    const newsletterForm = document.querySelector('.newsletter-form');
    
    if (newsletterForm) {
        newsletterForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const emailInput = this.querySelector('input[type="email"]');
            const email = emailInput.value.trim();
            
            if (validateEmail(email)) {
                // Simulate API call
                const button = this.querySelector('button');
                const originalText = button.textContent;
                button.textContent = 'Enviando...';
                button.disabled = true;
                
                setTimeout(() => {
                    showNotification('¡Gracias por suscribirte! Revisa tu correo para el código de descuento.', 'success');
                    emailInput.value = '';
                    button.textContent = originalText;
                    button.disabled = false;
                }, 1500);
            } else {
                showNotification('Por favor ingresa un correo electrónico válido.', 'error');
            }
        });
    }
}

/**
 * Scroll Animations using Intersection Observer
 */
function initScrollAnimations() {
    const animatedElements = document.querySelectorAll('.category-card, .product-card, .feature-card, .testimonial-card, .blog-card');
    
    const observerOptions = {
        root: null,
        rootMargin: '0px',
        threshold: 0.1
    };
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('animate-in');
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);
    
    animatedElements.forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(30px)';
        observer.observe(el);
    });
}

/**
 * Search Functionality
 */
function initSearchFunctionality() {
    const searchForm = document.querySelector('.nav-search form');
    const searchInput = document.querySelector('.nav-search input');
    
    if (searchForm && searchInput) {
        // Search suggestions (placeholder for future implementation)
        searchInput.addEventListener('input', debounce(function() {
            const query = this.value.trim();
            if (query.length >= 3) {
                // Here you would fetch search suggestions from API
                console.log('Searching for:', query);
            }
        }, 300));
        
        searchForm.addEventListener('submit', function(e) {
            const query = searchInput.value.trim();
            if (query.length < 2) {
                e.preventDefault();
                showNotification('Por favor ingresa al menos 2 caracteres para buscar.', 'warning');
            }
        });
    }
}

/**
 * Utility Functions
 */

// Email validation
function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

// Debounce function
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func.apply(this, args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Show notification toast
function showNotification(message, type = 'info') {
    // Remove existing notifications
    const existingNotification = document.querySelector('.notification-toast');
    if (existingNotification) {
        existingNotification.remove();
    }
    
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification-toast notification-${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <span class="notification-icon">${getNotificationIcon(type)}</span>
            <p>${message}</p>
            <button class="notification-close" aria-label="Cerrar">&times;</button>
        </div>
    `;
    
    // Add styles
    notification.style.cssText = `
        position: fixed;
        top: 100px;
        right: 20px;
        max-width: 400px;
        padding: 16px 20px;
        background: ${type === 'success' ? '#48BB78' : type === 'error' ? '#F56565' : type === 'warning' ? '#ECC94B' : '#4299E1'};
        color: white;
        border-radius: 12px;
        box-shadow: 0 10px 25px rgba(0,0,0,0.2);
        z-index: 9999;
        animation: slideIn 0.3s ease;
    `;
    
    // Add animation keyframes if not exists
    if (!document.querySelector('#notification-styles')) {
        const style = document.createElement('style');
        style.id = 'notification-styles';
        style.textContent = `
            @keyframes slideIn {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
            @keyframes slideOut {
                from { transform: translateX(0); opacity: 1; }
                to { transform: translateX(100%); opacity: 0; }
            }
            .notification-content {
                display: flex;
                align-items: center;
                gap: 12px;
            }
            .notification-content p {
                margin: 0;
                flex: 1;
                font-size: 14px;
            }
            .notification-close {
                background: none;
                border: none;
                color: white;
                font-size: 24px;
                cursor: pointer;
                padding: 0;
                line-height: 1;
                opacity: 0.8;
            }
            .notification-close:hover {
                opacity: 1;
            }
            .notification-icon {
                font-size: 20px;
            }
        `;
        document.head.appendChild(style);
    }
    
    document.body.appendChild(notification);
    
    // Close button functionality
    notification.querySelector('.notification-close').addEventListener('click', () => {
        notification.style.animation = 'slideOut 0.3s ease forwards';
        setTimeout(() => notification.remove(), 300);
    });
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        if (notification.parentNode) {
            notification.style.animation = 'slideOut 0.3s ease forwards';
            setTimeout(() => notification.remove(), 300);
        }
    }, 5000);
}

function getNotificationIcon(type) {
    switch(type) {
        case 'success': return '✓';
        case 'error': return '✕';
        case 'warning': return '⚠';
        default: return 'ℹ';
    }
}

// Smooth scroll for anchor links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

// Lazy loading for images (fallback for browsers without native support)
if ('loading' in HTMLImageElement.prototype) {
    // Native lazy loading supported
    console.log('Native lazy loading supported');
} else {
    // Fallback for older browsers
    const lazyImages = document.querySelectorAll('img[loading="lazy"]');
    const imageObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const img = entry.target;
                img.src = img.dataset.src || img.src;
                imageObserver.unobserve(img);
            }
        });
    });
    
    lazyImages.forEach(img => imageObserver.observe(img));
}

// Add CSS for animated elements
const animationStyles = document.createElement('style');
animationStyles.textContent = `
    .animate-in {
        opacity: 1 !important;
        transform: translateY(0) !important;
        transition: opacity 0.6s ease, transform 0.6s ease;
    }
    
    .add-to-cart.added {
        background: #48BB78 !important;
    }
    
    .add-to-cart .check-icon {
        width: 18px;
        height: 18px;
    }
    
    .header {
        transition: transform 0.3s ease, box-shadow 0.3s ease;
    }
    
    .header.scrolled {
        box-shadow: 0 4px 20px rgba(0,0,0,0.1);
    }
    
    .nav-categories.mobile-open {
        display: block !important;
    }
    
    @media (max-width: 1023px) {
        .nav-categories {
            display: none;
            position: absolute;
            top: 100%;
            left: 0;
            right: 0;
            background: white;
            box-shadow: 0 10px 20px rgba(0,0,0,0.1);
        }
        
        .nav-categories .categories-list {
            flex-direction: column;
            padding: 16px;
        }
        
        .nav-categories .categories-list a {
            width: 100%;
            text-align: center;
            padding: 12px;
        }
    }
`;
document.head.appendChild(animationStyles);
