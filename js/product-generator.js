/**
 * GENERADOR DE PRODUCTOS - Productos Para Perros
 * Script para crear tarjetas y páginas de productos desde Dropi
 * 
 * USO:
 * 1. Abre la consola del navegador (F12)
 * 2. Pega los datos del producto de Dropi
 * 3. Ejecuta: generarProducto(datos)
 */

// Categorías disponibles - Estructura: nombre-categoria/
const CATEGORIAS = {
    1: { nombre: 'Antipulgas', carpeta: 'productos-antipulgas-para-perros/', archivo: 'productos-antipulgas-para-perros.html', icon: 'bug-off' },
    2: { nombre: 'Naturales', carpeta: 'productos-naturales-para-perros/', archivo: 'productos-naturales-para-perros.html', icon: 'leaf' },
    3: { nombre: 'Alimentos', carpeta: 'alimentos-para-perros/', archivo: 'alimentos-para-perros.html', icon: 'utensils' },
    4: { nombre: 'Accesorios', carpeta: 'accesorios-para-perros/', archivo: 'accesorios-para-perros.html', icon: 'bone' },
    5: { nombre: 'Higiene', carpeta: 'productos-higiene-perros/', archivo: 'productos-higiene-perros.html', icon: 'sparkles' },
    6: { nombre: 'Juguetes', carpeta: 'juguetes-para-perros/', archivo: 'juguetes-para-perros.html', icon: 'gamepad-2' },
    7: { nombre: 'Salud', carpeta: 'productos-salud-perros/', archivo: 'productos-salud-perros.html', icon: 'heart-pulse' },
    8: { nombre: 'Dental', carpeta: 'productos-dentales-para-perros/', archivo: 'productos-dentales-para-perros.html', icon: 'smile' },
    9: { nombre: 'Entrenamiento', carpeta: 'entrenamiento-para-perros/', archivo: 'entrenamiento-para-perros.html', icon: 'target' },
    10: { nombre: 'Camas', carpeta: 'camas-para-perros/', archivo: 'camas-para-perros.html', icon: 'bed-double' },
    11: { nombre: 'Paseo', carpeta: 'productos-paseo-perros/', archivo: 'productos-paseo-perros.html', icon: 'footprints' },
    12: { nombre: 'Cepillos', carpeta: 'cepillos-para-perros/', archivo: 'cepillos-para-perros.html', icon: 'brush' }
};

// Función para descargar imagen
async function descargarImagen(url, nombreArchivo) {
    try {
        const response = await fetch(url);
        const blob = await response.blob();
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = nombreArchivo;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(link.href);
        return true;
    } catch (error) {
        console.error('❌ Error descargando imagen:', error);
        return false;
    }
}

// Función para descargar múltiples imágenes
async function descargarImagenes(imagenes, productId) {
    console.log('\n📥 DESCARGANDO IMÁGENES...');
    console.log('   Guardar en: assets/images/products/');
    
    for (let i = 0; i < imagenes.length; i++) {
        const url = imagenes[i];
        const extension = url.split('.').pop().split('?')[0] || 'jpg';
        const nombreArchivo = i === 0 ? `${productId}.${extension}` : `${productId}-${i + 1}.${extension}`;
        
        console.log(`   Descargando: ${nombreArchivo}...`);
        await descargarImagen(url, nombreArchivo);
        
        // Esperar un poco entre descargas
        await new Promise(resolve => setTimeout(resolve, 500));
    }
    
    console.log('✅ Imágenes descargadas. Muévelas a: assets/images/products/');
}

// Función para parsear URL de Dropi
function parseDropiUrl(url) {
    const match = url.match(/product-details\/(\d+)\/(.+)/);
    if (match) {
        return {
            id: match[1],
            slug: match[2]
        };
    }
    return null;
}

// Función para formatear precio
function formatPrice(price) {
    return new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: 'COP',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(price).replace('COP', '$');
}

// Función para generar slug SEO
function generateSlug(nombre) {
    return nombre
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
}

// Función principal para crear producto
async function crearProducto(config) {
    const {
        dropiUrl,
        nombre,
        sku,
        precioProveedor,
        precioSugerido,
        precioVenta,
        descripcion,
        caracteristicas,
        garantia,
        stock,
        categoria,
        badge = null, // 'new', 'sale', 'popular'
        descuento = null,
        imagenesDropi = [] // URLs de imágenes de Dropi
    } = config;

    // Parsear URL
    const urlData = parseDropiUrl(dropiUrl);
    if (!urlData) {
        console.error('❌ URL de Dropi inválida');
        return null;
    }

    const categoriaData = CATEGORIAS[categoria];
    if (!categoriaData) {
        console.error('❌ Categoría inválida. Usa un número del 1 al 12');
        mostrarCategorias();
        return null;
    }

    const producto = {
        id: urlData.id,
        sku: sku,
        nombre: nombre,
        slug: generateSlug(nombre),
        categoria: categoriaData.nombre,
        categoriaCarpeta: categoriaData.carpeta,
        categoriaArchivo: categoriaData.archivo,
        precioProveedor: precioProveedor,
        precioSugerido: precioSugerido,
        precioVenta: precioVenta || precioSugerido,
        precioAnterior: descuento ? Math.round(precioVenta / (1 - descuento/100)) : null,
        descripcion: descripcion,
        caracteristicas: caracteristicas || [],
        garantia: garantia || '30 días',
        stock: stock || 0,
        badge: badge,
        descuento: descuento,
        imagenesDropi: imagenesDropi,
        dropiUrl: dropiUrl
    };

    // Generar outputs
    console.log('\n' + '='.repeat(60));
    console.log('✅ PRODUCTO GENERADO');
    console.log('='.repeat(60));
    
    console.log('\n📦 DATOS DEL PRODUCTO:');
    console.log(producto);

    // Descargar imágenes si se proporcionaron
    if (imagenesDropi.length > 0) {
        await descargarImagenes(imagenesDropi, producto.id);
    } else {
        console.log('\n⚠️ No se proporcionaron imágenes. Agrega imagenesDropi: ["url1", "url2"]');
    }

    console.log('\n🎴 TARJETA HTML (copiar en: ' + producto.categoriaArchivo + '):');
    console.log(generarTarjetaHTML(producto));

    console.log('\n📄 PÁGINA HTML (guardar en: ' + producto.categoriaCarpeta + producto.slug + '.html):');
    console.log(generarPaginaHTML(producto));

    // Guardar en localStorage para referencia
    guardarProducto(producto);

    return producto;
}

// Generar HTML de tarjeta para grid de categoría
function generarTarjetaHTML(producto) {
    let badgeHTML = '';
    if (producto.badge === 'new') {
        badgeHTML = '<span class="product-badge new">Nuevo</span>';
    } else if (producto.badge === 'sale' && producto.descuento) {
        badgeHTML = `<span class="product-badge sale">-${producto.descuento}%</span>`;
    } else if (producto.badge === 'popular') {
        badgeHTML = '<span class="product-badge">Popular</span>';
    }

    let precioHTML = `<span class="price-current">${formatPrice(producto.precioVenta)}</span>`;
    if (producto.precioAnterior) {
        precioHTML += `<span class="price-old">${formatPrice(producto.precioAnterior)}</span>`;
    }

    return `
<!-- Producto ID: ${producto.id} | SKU: ${producto.sku} -->
<article class="product-card" data-id="${producto.id}" data-sku="${producto.sku}">
    ${badgeHTML}
    <a href="${producto.slug}.html" class="product-image">
        <img src="../../assets/images/products/${producto.id}.jpg" alt="${producto.nombre}" width="300" height="300" loading="lazy">
    </a>
    <div class="product-info">
        <span class="product-category">${producto.categoria}</span>
        <h3><a href="${producto.slug}.html">${producto.nombre}</a></h3>
        <div class="product-rating">
            <div class="stars">★★★★★</div>
            <span>(0)</span>
        </div>
        <div class="product-price">
            ${precioHTML}
        </div>
        <button class="btn btn-primary btn-sm add-to-cart" data-id="${producto.id}">
            <i data-lucide="shopping-cart"></i> Agregar
        </button>
    </div>
</article>`;
}

// Generar página HTML completa del producto
function generarPaginaHTML(producto) {
    const caracteristicasHTML = producto.caracteristicas.map(c => `<li>${c}</li>`).join('\n                        ');
    
    return `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${producto.nombre} | Productos Para Perros Colombia</title>
    <meta name="description" content="${producto.descripcion.substring(0, 155)}...">
    <meta name="keywords" content="${producto.nombre.toLowerCase()}, productos para perros, ${producto.categoria.toLowerCase()} perros Colombia">
    <meta name="robots" content="index, follow">
    <link rel="canonical" href="https://productosparaperros.co/${producto.categoriaCarpeta}${producto.slug}">
    
    <meta property="og:type" content="product">
    <meta property="og:url" content="https://productosparaperros.co/${producto.categoriaCarpeta}${producto.slug}">
    <meta property="og:title" content="${producto.nombre}">
    <meta property="og:description" content="${producto.descripcion.substring(0, 100)}">
    <meta property="og:image" content="https://productosparaperros.co/${producto.imagenes[0]}">
    <meta property="product:price:amount" content="${producto.precioVenta}">
    <meta property="product:price:currency" content="COP">
    
    <link rel="icon" type="image/svg+xml" href="../../assets/images/favicon.svg">
    <link rel="icon" type="image/png" href="../../assets/images/favicon.png">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
    <script src="https://unpkg.com/lucide@latest"></script>
    <link rel="stylesheet" href="../../css/styles.css">
    <link rel="stylesheet" href="../../css/category.css">
    <link rel="stylesheet" href="../../css/product.css">

    <script type="application/ld+json">
    {
        "@context": "https://schema.org",
        "@type": "Product",
        "name": "${producto.nombre}",
        "description": "${producto.descripcion.replace(/"/g, '\\"')}",
        "sku": "${producto.sku}",
        "image": "https://productosparaperros.co/${producto.imagenes[0]}",
        "brand": {
            "@type": "Brand",
            "name": "Productos Para Perros"
        },
        "offers": {
            "@type": "Offer",
            "url": "https://productosparaperros.co/${producto.categoriaCarpeta}${producto.slug}",
            "priceCurrency": "COP",
            "price": "${producto.precioVenta}",
            "availability": "https://schema.org/${producto.stock > 0 ? 'InStock' : 'OutOfStock'}",
            "seller": {
                "@type": "Organization",
                "name": "Productos Para Perros Colombia"
            }
        }
    }
    </script>
</head>
<body>
    <header class="header-category">
        <div class="container">
            <a href="../../index.html" class="logo"><img src="../../assets/images/logo.svg" alt="Productos Para Perros" width="180" height="50"></a>
            <nav class="breadcrumb" aria-label="Breadcrumb">
                <ol>
                    <li><a href="../../index.html">Inicio</a></li>
                    <li><a href="index.html">${producto.categoria}</a></li>
                    <li aria-current="page">${producto.nombre}</li>
                </ol>
            </nav>
            <a href="index.html" class="back-link"><i data-lucide="arrow-left"></i> Volver</a>
        </div>
    </header>

    <main>
        <section class="product-detail">
            <div class="container">
                <div class="product-grid">
                    <!-- Galería de imágenes -->
                    <div class="product-gallery">
                        <div class="main-image">
                            <img src="../../assets/images/products/${producto.id}.jpg" alt="${producto.nombre}" id="mainImage">
                        </div>
                        <div class="thumbnail-list">
                            <img src="../../assets/images/products/${producto.id}.jpg" alt="${producto.nombre}" class="active">
                        </div>
                    </div>

                    <!-- Información del producto -->
                    <div class="product-info-detail">
                        <span class="product-category-badge">${producto.categoria}</span>
                        <h1>${producto.nombre}</h1>
                        
                        <div class="product-meta">
                            <span class="sku">SKU: ${producto.sku}</span>
                            <span class="stock ${producto.stock > 0 ? 'in-stock' : 'out-stock'}">
                                ${producto.stock > 0 ? `✓ ${producto.stock} disponibles` : '✗ Agotado'}
                            </span>
                        </div>

                        <div class="product-rating-detail">
                            <div class="stars">★★★★★</div>
                            <span>(0 reseñas)</span>
                        </div>

                        <div class="product-price-detail">
                            <span class="price-current">${formatPrice(producto.precioVenta)}</span>
                            ${producto.precioAnterior ? `<span class="price-old">${formatPrice(producto.precioAnterior)}</span>` : ''}
                            ${producto.descuento ? `<span class="discount-badge">-${producto.descuento}%</span>` : ''}
                        </div>

                        <div class="product-description">
                            <p>${producto.descripcion}</p>
                        </div>

                        <div class="product-actions">
                            <div class="quantity-selector">
                                <button class="qty-btn minus">-</button>
                                <input type="number" value="1" min="1" max="${producto.stock}" id="quantity">
                                <button class="qty-btn plus">+</button>
                            </div>
                            <button class="btn btn-primary btn-lg add-to-cart-main" data-id="${producto.id}">
                                <i data-lucide="shopping-cart"></i> Agregar al Carrito
                            </button>
                        </div>

                        <a href="https://wa.me/573107851074?text=Hola,%20me%20interesa%20el%20producto:%20${encodeURIComponent(producto.nombre)}%20(ID:%20${producto.id})" class="btn btn-whatsapp btn-lg" target="_blank">
                            <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/></svg>
                            Comprar por WhatsApp
                        </a>

                        <div class="product-guarantees">
                            <div class="guarantee"><i data-lucide="truck"></i> Envío gratis +$100.000</div>
                            <div class="guarantee"><i data-lucide="shield-check"></i> Garantía ${producto.garantia}</div>
                            <div class="guarantee"><i data-lucide="refresh-cw"></i> Devolución fácil</div>
                        </div>
                    </div>
                </div>

                <!-- Características -->
                <div class="product-features">
                    <h2>Características del Producto</h2>
                    <ul class="features-list">
                        ${caracteristicasHTML}
                    </ul>
                </div>
            </div>
        </section>

        <!-- CTA -->
        <section class="category-cta">
            <div class="container">
                <h2>¿Tienes dudas sobre este producto?</h2>
                <p>Nuestros expertos te asesoran gratis por WhatsApp</p>
                <a href="https://wa.me/573107851074?text=Hola,%20tengo%20una%20pregunta%20sobre:%20${encodeURIComponent(producto.nombre)}" class="btn btn-primary btn-lg"><i data-lucide="message-circle"></i> Asesoría Gratis</a>
            </div>
        </section>
    </main>

    <footer class="footer-simple">
        <div class="container">
            <div class="footer-links"><a href="../../sobre-nosotros.html">Sobre Nosotros</a><a href="../../contacto.html">Contacto</a><a href="../../envios.html">Envíos</a><a href="../../devoluciones.html">Devoluciones</a><a href="../../preguntas-frecuentes.html">FAQ</a></div>
            <div class="footer-legal-links"><a href="../../politica-privacidad.html">Privacidad</a><a href="../../terminos-condiciones.html">Términos</a><a href="../../politica-cookies.html">Cookies</a><a href="../../aviso-legal.html">Aviso Legal</a></div>
            <p>&copy; 2024 Productos Para Perros Colombia. Todos los derechos reservados.</p>
        </div>
    </footer>

    <a href="https://wa.me/573107851074" class="whatsapp-btn" aria-label="Contactar por WhatsApp" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg></a>

    <script src="../../js/main.js"></script>
    <script>
        lucide.createIcons();
        
        // Cambiar imagen principal
        function changeImage(src) {
            document.getElementById('mainImage').src = src;
        }
        
        // Selector de cantidad
        document.querySelector('.qty-btn.minus')?.addEventListener('click', () => {
            const input = document.getElementById('quantity');
            if (input.value > 1) input.value = parseInt(input.value) - 1;
        });
        
        document.querySelector('.qty-btn.plus')?.addEventListener('click', () => {
            const input = document.getElementById('quantity');
            const max = parseInt(input.max);
            if (parseInt(input.value) < max) input.value = parseInt(input.value) + 1;
        });
    </script>
</body>
</html>`;
}

// Guardar producto en localStorage
function guardarProducto(producto) {
    let productos = JSON.parse(localStorage.getItem('productos') || '[]');
    const index = productos.findIndex(p => p.id === producto.id);
    if (index >= 0) {
        productos[index] = producto;
    } else {
        productos.push(producto);
    }
    localStorage.setItem('productos', JSON.stringify(productos));
    console.log(`\n💾 Producto guardado en localStorage (${productos.length} productos total)`);
}

// Mostrar categorías disponibles
function mostrarCategorias() {
    console.log('\n📂 CATEGORÍAS DISPONIBLES:');
    Object.entries(CATEGORIAS).forEach(([num, cat]) => {
        console.log(`   ${num}. ${cat.nombre}`);
    });
}

// Función de ayuda
function ayuda() {
    console.log(`
╔═══════════════════════════════════════════════════════════════════╗
║           GENERADOR DE PRODUCTOS - Productos Para Perros          ║
╠═══════════════════════════════════════════════════════════════════╣
║                                                                   ║
║  USO:                                                             ║
║  crearProducto({                                                  ║
║      dropiUrl: 'https://app.dropi.co/dashboard/product-details/...',║
║      nombre: 'Nombre del Producto',                               ║
║      sku: '12345',                                                ║
║      precioProveedor: 10000,                                      ║
║      precioSugerido: 20000,                                       ║
║      precioVenta: 35900,                                          ║
║      descripcion: 'Descripción del producto...',                  ║
║      caracteristicas: ['Característica 1', 'Característica 2'],   ║
║      garantia: '30 días',                                         ║
║      stock: 100,                                                  ║
║      categoria: 12,  // Ver categorías con: mostrarCategorias()   ║
║      badge: 'new',   // 'new', 'sale', 'popular' o null           ║
║      descuento: 20,  // Porcentaje de descuento (opcional)        ║
║      imagenesDropi: [  // URLs de imágenes de Dropi               ║
║          'https://dropi.co/imagen1.jpg',                          ║
║          'https://dropi.co/imagen2.jpg'                           ║
║      ]                                                            ║
║  });                                                              ║
║                                                                   ║
║  📥 Las imágenes se descargan automáticamente.                    ║
║     Muévelas a: assets/images/products/                           ║
║                                                                   ║
║  COMANDOS:                                                        ║
║  - mostrarCategorias() : Ver lista de categorías                  ║
║  - ayuda()             : Mostrar esta ayuda                       ║
║  - verProductos()      : Ver productos guardados                  ║
║                                                                   ║
╚═══════════════════════════════════════════════════════════════════╝
    `);
}

// Ver productos guardados
function verProductos() {
    const productos = JSON.parse(localStorage.getItem('productos') || '[]');
    if (productos.length === 0) {
        console.log('📦 No hay productos guardados');
        return;
    }
    console.log(`\n📦 PRODUCTOS GUARDADOS (${productos.length}):`);
    productos.forEach(p => {
        console.log(`   ID: ${p.id} | ${p.nombre} | ${formatPrice(p.precioVenta)} | ${p.categoria}`);
    });
}

// Inicialización
console.log('🐕 Generador de Productos cargado. Escribe ayuda() para ver instrucciones.');
