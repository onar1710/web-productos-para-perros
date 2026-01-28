/**
 * DROPI SCRAPER + GENERADOR SEO - Productos Para Perros
 * 
 * INSTRUCCIONES:
 * 1. Abre el producto en Dropi
 * 2. Abre la consola (F12 → Console)
 * 3. Copia TODO este archivo y pégalo en la consola
 * 4. Ejecuta: extraerYCrear(12)  // 12 = categoría Cepillos
 * 
 * ¡El script hace TODO automáticamente!
 */

// ============================================
// CONFIGURACIÓN
// ============================================

const CONFIG = {
    sitio: 'productosparaperros.co',
    whatsapp: '573107851074',
    margenGanancia: 0.8, // 80% de margen sobre precio proveedor
    garantiaDefault: '30 días'
};

// Categorías disponibles
const CATEGORIAS = {
    1: { nombre: 'Antipulgas', carpeta: 'productos-antipulgas-para-perros/', archivo: 'productos-antipulgas-para-perros.html' },
    2: { nombre: 'Naturales', carpeta: 'productos-naturales-para-perros/', archivo: 'productos-naturales-para-perros.html' },
    3: { nombre: 'Alimentos', carpeta: 'alimentos-para-perros/', archivo: 'alimentos-para-perros.html' },
    4: { nombre: 'Accesorios', carpeta: 'accesorios-para-perros/', archivo: 'accesorios-para-perros.html' },
    5: { nombre: 'Higiene', carpeta: 'productos-higiene-perros/', archivo: 'productos-higiene-perros.html' },
    6: { nombre: 'Juguetes', carpeta: 'juguetes-para-perros/', archivo: 'juguetes-para-perros.html' },
    7: { nombre: 'Salud', carpeta: 'productos-salud-perros/', archivo: 'productos-salud-perros.html' },
    8: { nombre: 'Dental', carpeta: 'productos-dentales-para-perros/', archivo: 'productos-dentales-para-perros.html' },
    9: { nombre: 'Entrenamiento', carpeta: 'entrenamiento-para-perros/', archivo: 'entrenamiento-para-perros.html' },
    10: { nombre: 'Camas', carpeta: 'camas-para-perros/', archivo: 'camas-para-perros.html' },
    11: { nombre: 'Paseo', carpeta: 'productos-paseo-perros/', archivo: 'productos-paseo-perros.html' },
    12: { nombre: 'Cepillos', carpeta: 'cepillos-para-perros/', archivo: 'cepillos-para-perros.html' }
};

// ============================================
// EXTRACTOR DE DROPI (ejecutar en página de Dropi)
// ============================================

function extraerProducto() {
    console.log('🔍 Extrayendo información del producto...\n');
    
    try {
        // Extraer ID y slug de la URL
        const urlMatch = window.location.href.match(/product-details\/(\d+)\/(.+)/);
        if (!urlMatch) {
            console.error('❌ No estás en una página de producto de Dropi');
            return null;
        }
        
        const productId = urlMatch[1];
        const slug = urlMatch[2];
        
        // Extraer nombre
        const nombre = document.querySelector('h1, .product-title, [class*="title"]')?.textContent?.trim() || '';
        
        // Extraer SKU
        const skuElement = [...document.querySelectorAll('*')].find(el => 
            el.textContent.includes('SKU:') || el.textContent.includes('sku:')
        );
        const sku = skuElement?.textContent?.match(/SKU:\s*(\d+)/i)?.[1] || '';
        
        // Extraer precios
        const precioTextos = [...document.querySelectorAll('*')].filter(el => 
            el.textContent.includes('$') && el.textContent.match(/\$\s*[\d.,]+/)
        );
        const precios = precioTextos.map(el => {
            const match = el.textContent.match(/\$\s*([\d.,]+)/);
            return match ? parseInt(match[1].replace(/[.,]/g, '')) : 0;
        }).filter(p => p > 0);
        
        const precioProveedor = Math.min(...precios) || 0;
        const precioSugerido = Math.max(...precios) || 0;
        
        // Extraer stock
        const stockElement = [...document.querySelectorAll('*')].find(el => 
            el.textContent.includes('Stock') && el.textContent.match(/\d+/)
        );
        const stock = parseInt(stockElement?.textContent?.match(/(\d+)/)?.[1]) || 0;
        
        // Extraer descripción
        const descripcionElement = document.querySelector('.description, [class*="description"], .product-description, p');
        let descripcion = '';
        
        // Buscar el contenedor de descripción más largo
        document.querySelectorAll('p, div').forEach(el => {
            const texto = el.textContent?.trim() || '';
            if (texto.length > descripcion.length && texto.length > 100 && texto.length < 2000) {
                descripcion = texto;
            }
        });
        
        // Extraer características (bullets)
        const caracteristicas = [];
        document.querySelectorAll('li, [class*="feature"], [class*="bullet"]').forEach(el => {
            const texto = el.textContent?.trim();
            if (texto && texto.length > 20 && texto.length < 500 && !texto.includes('$')) {
                caracteristicas.push(texto);
            }
        });
        
        // Extraer imágenes
        const imagenes = [];
        document.querySelectorAll('img').forEach(img => {
            const src = img.src || img.dataset.src;
            if (src && (src.includes('dropi') || src.includes('product') || src.includes('cdn')) 
                && !src.includes('logo') && !src.includes('icon') && !src.includes('avatar')) {
                if (!imagenes.includes(src)) {
                    imagenes.push(src);
                }
            }
        });
        
        // Extraer garantía
        const garantiaElement = [...document.querySelectorAll('*')].find(el => 
            el.textContent.toLowerCase().includes('garantía') || el.textContent.toLowerCase().includes('garantia')
        );
        const garantia = garantiaElement?.textContent?.match(/(\d+)\s*(días|dias|day)/i)?.[0] || '30 días';
        
        const producto = {
            id: productId,
            slug: slug,
            nombre: nombre,
            sku: sku,
            precioProveedor: precioProveedor,
            precioSugerido: precioSugerido,
            precioVenta: Math.round(precioProveedor * (1 + CONFIG.margenGanancia)),
            stock: stock,
            descripcion: descripcion,
            caracteristicas: caracteristicas.slice(0, 6), // Máximo 6 características
            garantia: garantia,
            imagenes: imagenes.slice(0, 5), // Máximo 5 imágenes
            urlDropi: window.location.href
        };
        
        console.log('✅ PRODUCTO EXTRAÍDO:');
        console.log('='.repeat(50));
        console.log(`📦 ID: ${producto.id}`);
        console.log(`📦 Nombre: ${producto.nombre}`);
        console.log(`📦 SKU: ${producto.sku}`);
        console.log(`💰 Precio Proveedor: $${producto.precioProveedor.toLocaleString()}`);
        console.log(`💰 Precio Sugerido: $${producto.precioSugerido.toLocaleString()}`);
        console.log(`💰 Precio Venta (80% margen): $${producto.precioVenta.toLocaleString()}`);
        console.log(`📊 Stock: ${producto.stock}`);
        console.log(`🖼️ Imágenes: ${producto.imagenes.length}`);
        console.log(`📝 Características: ${producto.caracteristicas.length}`);
        console.log('='.repeat(50));
        
        // Generar código para copiar
        const codigo = `
// Copia este código y ejecútalo en tu sitio web:
procesarProducto({
    id: '${producto.id}',
    nombre: '${producto.nombre.replace(/'/g, "\\'")}',
    sku: '${producto.sku}',
    precioProveedor: ${producto.precioProveedor},
    precioSugerido: ${producto.precioSugerido},
    precioVenta: ${producto.precioVenta},
    stock: ${producto.stock},
    descripcion: \`${producto.descripcion.replace(/`/g, "'")}\`,
    caracteristicas: ${JSON.stringify(producto.caracteristicas, null, 8)},
    garantia: '${producto.garantia}',
    imagenes: ${JSON.stringify(producto.imagenes, null, 8)},
    categoria: 12 // Cambiar según categoría: mostrarCategorias()
});
`;
        
        console.log('\n📋 CÓDIGO PARA COPIAR:');
        console.log(codigo);
        
        // Copiar al portapapeles
        navigator.clipboard.writeText(codigo).then(() => {
            console.log('\n✅ ¡Código copiado al portapapeles!');
        }).catch(() => {
            console.log('\n⚠️ No se pudo copiar automáticamente. Copia el código manualmente.');
        });
        
        return producto;
        
    } catch (error) {
        console.error('❌ Error extrayendo producto:', error);
        return null;
    }
}

// ============================================
// PROCESADOR DE PRODUCTO (ejecutar en tu sitio)
// ============================================

async function procesarProducto(datos) {
    const { id, nombre, sku, precioProveedor, precioSugerido, precioVenta, stock, descripcion, caracteristicas, garantia, imagenes, categoria } = datos;
    
    const categoriaData = CATEGORIAS[categoria];
    if (!categoriaData) {
        console.error('❌ Categoría inválida');
        mostrarCategorias();
        return;
    }
    
    console.log('\n' + '='.repeat(60));
    console.log('🚀 PROCESANDO PRODUCTO');
    console.log('='.repeat(60));
    
    // Generar slug SEO
    const slug = nombre
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    
    // Optimizar descripción para SEO
    const descripcionSEO = optimizarDescripcionSEO(nombre, descripcion, categoriaData.nombre);
    
    // Optimizar características para SEO
    const caracteristicasSEO = optimizarCaracteristicasSEO(caracteristicas, nombre);
    
    console.log('\n📝 DESCRIPCIÓN SEO:');
    console.log(descripcionSEO);
    
    console.log('\n✨ CARACTERÍSTICAS SEO:');
    caracteristicasSEO.forEach((c, i) => console.log(`   ${i+1}. ${c}`));
    
    // Descargar imágenes
    if (imagenes.length > 0) {
        console.log('\n📥 DESCARGANDO IMÁGENES...');
        for (let i = 0; i < imagenes.length; i++) {
            const nombreArchivo = i === 0 ? `${id}.jpg` : `${id}-${i+1}.jpg`;
            console.log(`   Descargando: ${nombreArchivo}`);
            await descargarImagen(imagenes[i], nombreArchivo);
            await sleep(500);
        }
        console.log('✅ Imágenes descargadas. Muévelas a: assets/images/products/');
    }
    
    // Generar producto final
    const producto = {
        id,
        sku,
        nombre,
        slug,
        categoria: categoriaData.nombre,
        categoriaCarpeta: categoriaData.carpeta,
        categoriaArchivo: categoriaData.archivo,
        precioProveedor,
        precioSugerido,
        precioVenta,
        stock,
        descripcion: descripcionSEO,
        caracteristicas: caracteristicasSEO,
        garantia,
        imagenes
    };
    
    // Generar HTML
    console.log('\n🎴 TARJETA HTML (agregar a ' + categoriaData.archivo + '):');
    console.log(generarTarjetaHTML(producto));
    
    console.log('\n📄 PÁGINA HTML (guardar como: ' + categoriaData.carpeta + slug + '.html):');
    console.log(generarPaginaProducto(producto));
    
    // Guardar en localStorage
    guardarProducto(producto);
    
    return producto;
}

// ============================================
// OPTIMIZACIÓN SEO
// ============================================

function optimizarDescripcionSEO(nombre, descripcion, categoria) {
    // Limpiar descripción
    let desc = descripcion.trim();
    
    // Si está vacía, generar una básica
    if (!desc || desc.length < 50) {
        desc = `${nombre} de alta calidad para el cuidado de tu mascota. Producto de la categoría ${categoria} con envío a todo Colombia.`;
    }
    
    // Asegurar que mencione palabras clave
    const keywords = ['perro', 'mascota', 'Colombia', 'calidad'];
    let tieneKeyword = keywords.some(k => desc.toLowerCase().includes(k.toLowerCase()));
    
    if (!tieneKeyword) {
        desc += ` Ideal para perros de todas las razas. Envío a todo Colombia.`;
    }
    
    // Limitar longitud
    if (desc.length > 500) {
        desc = desc.substring(0, 497) + '...';
    }
    
    return desc;
}

function optimizarCaracteristicasSEO(caracteristicas, nombreProducto) {
    if (!caracteristicas || caracteristicas.length === 0) {
        return [
            `${nombreProducto} de alta calidad`,
            'Material resistente y duradero',
            'Fácil de usar y limpiar',
            'Ideal para todas las razas de perros',
            'Envío gratis en compras mayores a $100.000',
            'Garantía de satisfacción'
        ];
    }
    
    // Limpiar y optimizar cada característica
    return caracteristicas.map(c => {
        let texto = c.trim();
        // Capitalizar primera letra
        texto = texto.charAt(0).toUpperCase() + texto.slice(1);
        // Remover puntos finales duplicados
        texto = texto.replace(/\.+$/, '');
        return texto;
    }).filter(c => c.length > 10);
}

// ============================================
// GENERADORES HTML
// ============================================

function generarTarjetaHTML(producto) {
    const precioFormateado = formatPrice(producto.precioVenta);
    
    return `
<!-- Producto ID: ${producto.id} | SKU: ${producto.sku} -->
<article class="product-card" data-id="${producto.id}" data-sku="${producto.sku}">
    <span class="product-badge new">Nuevo</span>
    <a href="${producto.categoriaCarpeta}${producto.slug}.html" class="product-image">
        <img src="assets/images/products/${producto.id}.jpg" alt="${producto.nombre}" width="300" height="300" loading="lazy">
    </a>
    <div class="product-info">
        <span class="product-category">${producto.categoria}</span>
        <h3><a href="${producto.categoriaCarpeta}${producto.slug}.html">${producto.nombre}</a></h3>
        <div class="product-rating">
            <div class="stars">★★★★★</div>
            <span>(0)</span>
        </div>
        <div class="product-price">
            <span class="price-current">${precioFormateado}</span>
        </div>
        <button class="btn btn-primary btn-sm add-to-cart" data-id="${producto.id}">
            <i data-lucide="shopping-cart"></i> Agregar
        </button>
    </div>
</article>`;
}

function generarPaginaProducto(producto) {
    const caracteristicasHTML = producto.caracteristicas.map(c => `<li>${c}</li>`).join('\n                        ');
    const precioFormateado = formatPrice(producto.precioVenta);
    
    return `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${producto.nombre} | Comprar en Colombia - Productos Para Perros</title>
    <meta name="description" content="${producto.descripcion.substring(0, 155)}">
    <meta name="keywords" content="${producto.nombre.toLowerCase()}, ${producto.categoria.toLowerCase()} para perros, productos para perros Colombia">
    <meta name="robots" content="index, follow">
    <link rel="canonical" href="https://${CONFIG.sitio}/${producto.categoriaCarpeta}${producto.slug}">
    
    <meta property="og:type" content="product">
    <meta property="og:title" content="${producto.nombre}">
    <meta property="og:description" content="${producto.descripcion.substring(0, 100)}">
    <meta property="og:image" content="https://${CONFIG.sitio}/assets/images/products/${producto.id}.jpg">
    <meta property="product:price:amount" content="${producto.precioVenta}">
    <meta property="product:price:currency" content="COP">
    
    <link rel="icon" type="image/svg+xml" href="../assets/images/favicon.svg">
    <link rel="icon" type="image/png" href="../assets/images/favicon.png">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
    <script src="https://unpkg.com/lucide@latest"></script>
    <link rel="stylesheet" href="../css/styles.css">
    <link rel="stylesheet" href="../css/category.css">
    <link rel="stylesheet" href="../css/product.css">

    <script type="application/ld+json">
    {
        "@context": "https://schema.org",
        "@type": "Product",
        "name": "${producto.nombre}",
        "description": "${producto.descripcion.replace(/"/g, '\\"')}",
        "sku": "${producto.sku}",
        "image": "https://${CONFIG.sitio}/assets/images/products/${producto.id}.jpg",
        "brand": {"@type": "Brand", "name": "Productos Para Perros"},
        "offers": {
            "@type": "Offer",
            "url": "https://${CONFIG.sitio}/${producto.categoriaCarpeta}${producto.slug}",
            "priceCurrency": "COP",
            "price": "${producto.precioVenta}",
            "availability": "https://schema.org/${producto.stock > 0 ? 'InStock' : 'OutOfStock'}"
        }
    }
    </script>
</head>
<body>
    <header class="header-category">
        <div class="container">
            <a href="../index.html" class="logo"><img src="../assets/images/logo.svg" alt="Productos Para Perros" width="180" height="50"></a>
            <nav class="breadcrumb" aria-label="Breadcrumb">
                <ol>
                    <li><a href="../index.html">Inicio</a></li>
                    <li><a href="../${producto.categoriaArchivo}">${producto.categoria}</a></li>
                    <li aria-current="page">${producto.nombre}</li>
                </ol>
            </nav>
            <a href="../${producto.categoriaArchivo}" class="back-link"><i data-lucide="arrow-left"></i> Volver</a>
        </div>
    </header>

    <main>
        <section class="product-detail">
            <div class="container">
                <div class="product-grid">
                    <div class="product-gallery">
                        <div class="main-image">
                            <img src="../assets/images/products/${producto.id}.jpg" alt="${producto.nombre}" id="mainImage">
                        </div>
                    </div>

                    <div class="product-info-detail">
                        <span class="product-category-badge">${producto.categoria}</span>
                        <h1>${producto.nombre}</h1>
                        
                        <div class="product-meta">
                            <span class="sku">SKU: ${producto.sku}</span>
                            <span class="stock ${producto.stock > 0 ? 'in-stock' : 'out-stock'}">
                                ${producto.stock > 0 ? '✓ ' + producto.stock + ' disponibles' : '✗ Agotado'}
                            </span>
                        </div>

                        <div class="product-rating-detail">
                            <div class="stars">★★★★★</div>
                            <span>(0 reseñas)</span>
                        </div>

                        <div class="product-price-detail">
                            <span class="price-current">${precioFormateado}</span>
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

                        <a href="https://wa.me/${CONFIG.whatsapp}?text=Hola,%20me%20interesa:%20${encodeURIComponent(producto.nombre)}%20(ID:%20${producto.id})" class="btn btn-whatsapp btn-lg" target="_blank">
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

                <div class="product-features">
                    <h2>Características del Producto</h2>
                    <ul class="features-list">
                        ${caracteristicasHTML}
                    </ul>
                </div>
            </div>
        </section>

        <section class="category-cta">
            <div class="container">
                <h2>¿Tienes dudas sobre este producto?</h2>
                <p>Nuestros expertos te asesoran gratis por WhatsApp</p>
                <a href="https://wa.me/${CONFIG.whatsapp}?text=Hola,%20tengo%20una%20pregunta%20sobre:%20${encodeURIComponent(producto.nombre)}" class="btn btn-primary btn-lg"><i data-lucide="message-circle"></i> Asesoría Gratis</a>
            </div>
        </section>
    </main>

    <footer class="footer-simple">
        <div class="container">
            <div class="footer-links"><a href="../sobre-nosotros.html">Sobre Nosotros</a><a href="../contacto.html">Contacto</a><a href="../envios.html">Envíos</a><a href="../devoluciones.html">Devoluciones</a><a href="../preguntas-frecuentes.html">FAQ</a></div>
            <div class="footer-legal-links"><a href="../politica-privacidad.html">Privacidad</a><a href="../terminos-condiciones.html">Términos</a><a href="../politica-cookies.html">Cookies</a><a href="../aviso-legal.html">Aviso Legal</a></div>
            <p>&copy; 2024 Productos Para Perros Colombia. Todos los derechos reservados.</p>
        </div>
    </footer>

    <a href="https://wa.me/${CONFIG.whatsapp}" class="whatsapp-btn" aria-label="Contactar por WhatsApp" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg></a>

    <script src="../js/main.js"></script>
    <script>
        lucide.createIcons();
        document.querySelector('.qty-btn.minus')?.addEventListener('click', () => {
            const input = document.getElementById('quantity');
            if (input.value > 1) input.value = parseInt(input.value) - 1;
        });
        document.querySelector('.qty-btn.plus')?.addEventListener('click', () => {
            const input = document.getElementById('quantity');
            if (parseInt(input.value) < parseInt(input.max)) input.value = parseInt(input.value) + 1;
        });
    </script>
</body>
</html>`;
}

// ============================================
// UTILIDADES
// ============================================

function formatPrice(price) {
    return '$' + price.toLocaleString('es-CO');
}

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
    } catch (error) {
        console.error('Error descargando:', nombreArchivo, error);
    }
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function guardarProducto(producto) {
    let productos = JSON.parse(localStorage.getItem('productos_dropi') || '[]');
    const index = productos.findIndex(p => p.id === producto.id);
    if (index >= 0) {
        productos[index] = producto;
    } else {
        productos.push(producto);
    }
    localStorage.setItem('productos_dropi', JSON.stringify(productos));
    console.log(`\n💾 Producto guardado (${productos.length} total)`);
}

function mostrarCategorias() {
    console.log('\n📂 CATEGORÍAS DISPONIBLES:');
    Object.entries(CATEGORIAS).forEach(([num, cat]) => {
        console.log(`   ${num}. ${cat.nombre} → ${cat.archivo}`);
    });
}

// ============================================
// FUNCIÓN PRINCIPAL - TODO EN UNO
// ============================================

async function extraerYCrear(categoria = 12) {
    console.log('\n🚀 INICIANDO EXTRACCIÓN Y CREACIÓN AUTOMÁTICA...\n');
    
    // Validar que estamos en Dropi
    if (!window.location.href.includes('dropi.co')) {
        console.error('❌ Este script debe ejecutarse en la página de Dropi');
        return;
    }
    
    const categoriaData = CATEGORIAS[categoria];
    if (!categoriaData) {
        console.error('❌ Categoría inválida');
        mostrarCategorias();
        return;
    }
    
    // Extraer ID de la URL
    const urlMatch = window.location.href.match(/product-details\/(\d+)\/(.+)/);
    if (!urlMatch) {
        console.error('❌ No estás en una página de producto de Dropi');
        return;
    }
    
    const productId = urlMatch[1];
    
    // Esperar a que cargue la página
    console.log('⏳ Esperando que cargue la página...');
    await sleep(2000);
    
    // Extraer nombre del producto
    let nombre = '';
    document.querySelectorAll('h1, h2, h3, [class*="title"], [class*="name"]').forEach(el => {
        const texto = el.textContent?.trim();
        if (texto && texto.length > 10 && texto.length < 200 && !nombre) {
            nombre = texto;
        }
    });
    
    if (!nombre) {
        nombre = urlMatch[2].replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    }
    
    console.log(`📦 Producto: ${nombre}`);
    console.log(`🆔 ID: ${productId}`);
    
    // Extraer SKU
    let sku = productId;
    const textoCompleto = document.body.innerText;
    const skuMatch = textoCompleto.match(/SKU[:\s]*(\d+)/i);
    if (skuMatch) sku = skuMatch[1];
    console.log(`🏷️ SKU: ${sku}`);
    
    // Extraer precios - buscar en todo el texto
    const preciosEncontrados = [];
    const precioMatches = textoCompleto.matchAll(/\$\s*([\d.,]+)/g);
    for (const match of precioMatches) {
        const precio = parseInt(match[1].replace(/[.,]/g, ''));
        if (precio > 1000 && precio < 10000000) {
            preciosEncontrados.push(precio);
        }
    }
    
    const precioProveedor = preciosEncontrados.length > 0 ? Math.min(...preciosEncontrados) : 25000;
    const precioSugerido = preciosEncontrados.length > 1 ? Math.max(...preciosEncontrados) : precioProveedor * 2;
    const precioVenta = Math.round(precioProveedor * (1 + CONFIG.margenGanancia));
    
    console.log(`💰 Precio Proveedor: $${precioProveedor.toLocaleString()}`);
    console.log(`💰 Precio Venta: $${precioVenta.toLocaleString()}`);
    
    // Extraer stock
    let stock = 100;
    const stockMatch = textoCompleto.match(/Stock[:\s]*(\d+)/i) || textoCompleto.match(/(\d+)\s*disponible/i);
    if (stockMatch) stock = parseInt(stockMatch[1]);
    console.log(`📊 Stock: ${stock}`);
    
    // Extraer imágenes
    const imagenes = [];
    document.querySelectorAll('img').forEach(img => {
        const src = img.src || img.dataset?.src || '';
        if (src && 
            (src.includes('cdn') || src.includes('dropi') || src.includes('product') || src.includes('s3')) &&
            !src.includes('logo') && !src.includes('icon') && !src.includes('avatar') && !src.includes('brand') &&
            (src.includes('.jpg') || src.includes('.png') || src.includes('.webp') || src.includes('.jpeg'))) {
            if (!imagenes.includes(src) && imagenes.length < 5) {
                imagenes.push(src);
            }
        }
    });
    console.log(`🖼️ Imágenes encontradas: ${imagenes.length}`);
    
    // Generar slug SEO
    const slug = nombre
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    
    // Generar descripción SEO
    const descripcionSEO = `${nombre} de alta calidad para el cuidado de tu mascota. Producto de la categoría ${categoriaData.nombre} con envío a todo Colombia. Compra segura y garantía de satisfacción.`;
    
    // Generar características
    const caracteristicasSEO = [
        `${nombre} de alta calidad`,
        'Material resistente y duradero',
        'Fácil de usar y limpiar',
        'Ideal para todas las razas de perros',
        'Envío gratis en compras mayores a $100.000',
        'Garantía de satisfacción 30 días'
    ];
    
    // Crear objeto producto
    const producto = {
        id: productId,
        sku: sku,
        nombre: nombre,
        slug: slug,
        categoria: categoriaData.nombre,
        categoriaCarpeta: categoriaData.carpeta,
        categoriaArchivo: categoriaData.archivo,
        precioProveedor: precioProveedor,
        precioSugerido: precioSugerido,
        precioVenta: precioVenta,
        stock: stock,
        descripcion: descripcionSEO,
        caracteristicas: caracteristicasSEO,
        garantia: '30 días',
        imagenes: imagenes
    };
    
    console.log('\n' + '='.repeat(60));
    console.log('✅ PRODUCTO PROCESADO');
    console.log('='.repeat(60));
    
    // Descargar imágenes
    if (imagenes.length > 0) {
        console.log('\n📥 DESCARGANDO IMÁGENES...');
        console.log('   (Acepta las descargas en tu navegador)');
        for (let i = 0; i < imagenes.length; i++) {
            const nombreArchivo = i === 0 ? `${productId}.jpg` : `${productId}-${i+1}.jpg`;
            console.log(`   Descargando: ${nombreArchivo}`);
            await descargarImagen(imagenes[i], nombreArchivo);
            await sleep(800);
        }
        console.log('✅ Imágenes descargadas');
        console.log('📁 Muévelas a: assets/images/products/');
    }
    
    // Generar HTML de tarjeta
    const tarjetaHTML = `
<!-- Producto ID: ${producto.id} | SKU: ${producto.sku} -->
<article class="product-card" data-id="${producto.id}" data-sku="${producto.sku}">
    <span class="product-badge new">Nuevo</span>
    <a href="${producto.categoriaCarpeta}${producto.slug}.html" class="product-image">
        <img src="assets/images/products/${producto.id}.jpg" alt="${producto.nombre}" width="300" height="300" loading="lazy">
    </a>
    <div class="product-info">
        <span class="product-category">${producto.categoria}</span>
        <h3><a href="${producto.categoriaCarpeta}${producto.slug}.html">${producto.nombre}</a></h3>
        <div class="product-rating">
            <div class="stars">★★★★★</div>
            <span>(0)</span>
        </div>
        <div class="product-price">
            <span class="price-current">$${producto.precioVenta.toLocaleString('es-CO')}</span>
        </div>
        <button class="btn btn-primary btn-sm add-to-cart" data-id="${producto.id}">
            <i data-lucide="shopping-cart"></i> Agregar
        </button>
    </div>
</article>`;

    // Generar página completa
    const paginaHTML = generarPaginaProducto(producto);
    
    console.log('\n' + '='.repeat(60));
    console.log('📋 ARCHIVOS GENERADOS');
    console.log('='.repeat(60));
    
    console.log(`\n🎴 TARJETA HTML → Agregar a: ${producto.categoriaArchivo}`);
    console.log('─'.repeat(50));
    console.log(tarjetaHTML);
    
    console.log(`\n📄 PÁGINA HTML → Guardar como: ${producto.categoriaCarpeta}${producto.slug}.html`);
    console.log('─'.repeat(50));
    console.log(paginaHTML);
    
    // Copiar tarjeta al portapapeles
    try {
        await navigator.clipboard.writeText(tarjetaHTML);
        console.log('\n✅ ¡Tarjeta HTML copiada al portapapeles!');
    } catch(e) {
        console.log('\n⚠️ No se pudo copiar automáticamente');
    }
    
    // Guardar en localStorage
    guardarProducto(producto);
    
    console.log('\n' + '='.repeat(60));
    console.log('🎉 ¡LISTO! Pasos siguientes:');
    console.log('='.repeat(60));
    console.log(`1. Mueve las imágenes a: assets/images/products/`);
    console.log(`2. Pega la tarjeta en: ${producto.categoriaArchivo}`);
    console.log(`3. Crea el archivo: ${producto.categoriaCarpeta}${producto.slug}.html`);
    console.log('='.repeat(60));
    
    return producto;
}

function ayuda() {
    console.log(`
╔═══════════════════════════════════════════════════════════════════╗
║        DROPI SCRAPER - Productos Para Perros                      ║
╠═══════════════════════════════════════════════════════════════════╣
║                                                                   ║
║  USO RÁPIDO:                                                      ║
║  1. Abre el producto en Dropi                                     ║
║  2. Abre la consola (F12)                                         ║
║  3. Pega este script                                              ║
║  4. Ejecuta: extraerYCrear(12)                                    ║
║                                                                   ║
║  CATEGORÍAS:                                                      ║
║   1=Antipulgas  2=Naturales   3=Alimentos   4=Accesorios          ║
║   5=Higiene     6=Juguetes    7=Salud       8=Dental              ║
║   9=Entrenamiento 10=Camas   11=Paseo      12=Cepillos            ║
║                                                                   ║
║  COMANDOS:                                                        ║
║  - extraerYCrear(categoria) : Extrae y genera TODO                ║
║  - mostrarCategorias()      : Ver categorías                      ║
║  - ayuda()                  : Esta ayuda                          ║
║                                                                   ║
╚═══════════════════════════════════════════════════════════════════╝
    `);
}

// Inicialización
console.log('🐕 Dropi Scraper cargado!');
console.log('📌 Ejecuta: extraerYCrear(12) para categoría Cepillos');
console.log('📌 O escribe: ayuda() para ver todas las opciones');
