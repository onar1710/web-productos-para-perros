/**
 * GENERADOR DE PRODUCTOS - Lee informacion.txt y genera todo
 * Con IA para descripciones SEO usando OpenRouter + Gemini
 * 
 * USO: node generar-producto.js
 */

const fs = require('fs');
const path = require('path');
const https = require('https');
const readline = require('readline');

// Configuración
const CONFIG = {
    sitio: 'productosparaperros.co',
    whatsapp: '573107851074',
    margenGanancia: 0.8,
    openRouterApiKey: process.env.OPENROUTER_API_KEY || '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' // Pon tu API key aquí o en variable de entorno
};

// Mapeo de categorías
const CATEGORIAS = {
    'cepillos': { nombre: 'Cepillos', carpeta: 'cepillos-para-perros', archivo: 'cepillos-para-perros.html' },
    'higiene': { nombre: 'Higiene', carpeta: 'productos-higiene-perros', archivo: 'productos-higiene-perros.html' },
    'camas': { nombre: 'Camas', carpeta: 'camas-para-perros', archivo: 'camas-para-perros.html' },
    'juguetes': { nombre: 'Juguetes', carpeta: 'juguetes-para-perros', archivo: 'juguetes-para-perros.html' },
    'paseo': { nombre: 'Paseo', carpeta: 'productos-paseo-perros', archivo: 'productos-paseo-perros.html' },
    'salud': { nombre: 'Salud', carpeta: 'productos-salud-perros', archivo: 'productos-salud-perros.html' },
    'alimentos': { nombre: 'Alimentos', carpeta: 'alimentos-para-perros', archivo: 'alimentos-para-perros.html' },
    'antipulgas': { nombre: 'Antipulgas', carpeta: 'productos-antipulgas-para-perros', archivo: 'productos-antipulgas-para-perros.html' },
    'dentales': { nombre: 'Dentales', carpeta: 'productos-dentales-para-perros', archivo: 'productos-dentales-para-perros.html' },
    'naturales': { nombre: 'Naturales', carpeta: 'productos-naturales-para-perros', archivo: 'productos-naturales-para-perros.html' },
    'accesorios': { nombre: 'Accesorios', carpeta: 'accesorios-para-perros', archivo: 'accesorios-para-perros.html' },
    'entrenamiento': { nombre: 'Entrenamiento', carpeta: 'entrenamiento-para-perros', archivo: 'entrenamiento-para-perros.html' }
};

// Función para llamar a la IA (OpenRouter + Gemini)
async function generarConIA(prompt) {
    return new Promise((resolve, reject) => {
        const data = JSON.stringify({
            model: 'google/gemini-2.0-flash-lite-001',
            messages: [
                {
                    role: 'user',
                    content: prompt
                }
            ]
        });

        const options = {
            hostname: 'openrouter.ai',
            path: '/api/v1/chat/completions',
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${CONFIG.openRouterApiKey}`,
                'HTTP-Referer': `https://${CONFIG.sitio}`,
                'X-Title': 'Productos Para Perros'
            }
        };

        const req = https.request(options, (res) => {
            let body = '';
            res.on('data', chunk => body += chunk);
            res.on('end', () => {
                try {
                    const json = JSON.parse(body);
                    if (json.choices && json.choices[0]) {
                        resolve(json.choices[0].message.content);
                    } else {
                        console.log('⚠️ Respuesta IA:', body);
                        resolve(null);
                    }
                } catch (e) {
                    console.log('⚠️ Error parseando respuesta IA');
                    resolve(null);
                }
            });
        });

        req.on('error', (e) => {
            console.log('⚠️ Error conectando con IA:', e.message);
            resolve(null);
        });

        req.write(data);
        req.end();
    });
}

// Detectar categoría automáticamente con IA
async function detectarCategoria(nombreProducto, descripcion) {
    const prompt = `Analiza este producto para mascotas y determina su categoría principal.

PRODUCTO: ${nombreProducto}
DESCRIPCIÓN: ${descripcion.substring(0, 300)}

CATEGORÍAS DISPONIBLES:
- cepillos: Cepillos, peines, herramientas de aseo
- higiene: Productos de limpieza, champús, toallas
- camas: Camas, colchonetas, mantas para dormir
- juguetes: Juguetes, pelotas, mordedores
- paseo: Correas, arneses, collares, bozales
- salud: Medicamentos, suplementos, primeros auxilios
- alimentos: Comida, snacks, premios comestibles
- antipulgas: Productos contra pulgas y garrapatas
- dentales: Productos para higiene dental
- naturales: Productos naturales u orgánicos
- accesorios: Ropa, bandanas, accesorios varios
- entrenamiento: Productos para entrenar perros

Responde SOLO con la palabra clave de la categoría (ejemplo: camas, cepillos, etc.). No agregues explicaciones.`;

    const respuesta = await generarConIA(prompt);
    if (respuesta) {
        const categoria = respuesta.trim().toLowerCase();
        if (CATEGORIAS[categoria]) {
            return categoria;
        }
    }
    return null;
}

// Generar descripción SEO con IA
async function generarDescripcionSEO(producto, descripcionOriginal, categoriaNombre) {
    const prompt = `Eres un experto en SEO y copywriting para e-commerce de productos para mascotas en Colombia.

PRODUCTO: ${producto.nombre}
CATEGORÍA: ${categoriaNombre}
PRECIO: $${producto.precioVenta.toLocaleString()} COP

INFORMACIÓN DEL PROVEEDOR:
${descripcionOriginal}

GENERA:
1. Una descripción SEO de 150-200 palabras que sea persuasiva, incluya beneficios, y use palabras clave como "perros", "mascotas", "Colombia", "envío gratis". NO incluyas información de navegación web, wallets, o texto basura.
2. 6 características/beneficios en formato de lista (una por línea, sin guiones ni bullets). Deben ser características REALES del producto.

FORMATO DE RESPUESTA (respeta exactamente este formato):
DESCRIPCION:
[Tu descripción aquí]

CARACTERISTICAS:
[Característica 1]
[Característica 2]
[Característica 3]
[Característica 4]
[Característica 5]
[Característica 6]`;

    console.log('\n🤖 Generando contenido con IA...');
    const respuesta = await generarConIA(prompt);
    
    if (respuesta) {
        // Parsear respuesta
        const descMatch = respuesta.match(/DESCRIPCION:\s*([\s\S]*?)(?=CARACTERISTICAS:|$)/i);
        const caracMatch = respuesta.match(/CARACTERISTICAS:\s*([\s\S]*?)$/i);
        
        let descripcion = descMatch ? descMatch[1].trim() : null;
        let caracteristicas = [];
        
        if (caracMatch) {
            caracteristicas = caracMatch[1].trim().split('\n')
                .map(c => c.trim())
                .filter(c => c.length > 10 && !c.startsWith('-') && !c.startsWith('*'))
                .slice(0, 6);
        }
        
        if (descripcion && caracteristicas.length > 0) {
            console.log('✅ Contenido generado con IA');
            return { descripcion, caracteristicas };
        }
    }
    
    console.log('⚠️ Usando descripción por defecto');
    return null;
}

// Leer archivo informacion.txt
function leerInformacion() {
    const contenido = fs.readFileSync('informacion.txt', 'utf-8');
    
    const producto = {
        nombre: '',
        id: '',
        sku: '',
        tipo: 'simple',
        variaciones: [],
        precioProveedor: 0,
        precioSugerido: 0,
        precioVenta: 0,
        precioMinimo: 0,
        precioMaximo: 0,
        stock: 0,
        descripcion: '',
        caracteristicas: [],
        imagenes: [],
        categoriaKey: null,
        categoriaNombre: '',
        categoriaCarpeta: '',
        categoriaArchivo: ''
    };
    
    // Extraer nombre
    const nombreMatch = contenido.match(/Nombre:\s*(.+)/i);
    if (nombreMatch) producto.nombre = nombreMatch[1].trim();
    
    // Extraer ID
    const idMatch = contenido.match(/ID:\s*(\d+)/i);
    if (idMatch) producto.id = idMatch[1];
    
    // Extraer SKU
    const skuMatch = contenido.match(/SKU:\s*(.+)/i);
    if (skuMatch) producto.sku = skuMatch[1].trim();
    
    // Extraer tipo de producto
    const tipoMatch = contenido.match(/Tipo:\s*(.+)/i);
    if (tipoMatch) producto.tipo = tipoMatch[1].trim().toLowerCase();
    
    // Si es producto variable, extraer variaciones
    if (producto.tipo === 'variable') {
        const preciosSection = contenido.match(/PRECIOS:[\s\S]*?(?=Ubicación:|DESCRIPCIÓN:|$)/i);
        if (preciosSection) {
            const lineas = preciosSection[0].split('\n');
            let variacionActual = null;
            let contadorPrecios = 0;
            
            for (let i = 0; i < lineas.length; i++) {
                const linea = lineas[i].replace(/\t/g, ' ').trim();
                
                // Detectar descripción de variación (Peso:, Talla:, Tamaño:, Color:)
                if (linea.match(/^(Peso|Talla|Tamaño|Color):/i)) {
                    // Guardar variación anterior si existe
                    if (variacionActual && variacionActual.precio > 0) {
                        producto.variaciones.push(variacionActual);
                    }
                    // Crear nueva variación
                    variacionActual = { 
                        id: '', 
                        talla: linea.trim(), 
                        stock: 0, 
                        precioProveedor: 0, 
                        precio: 0 
                    };
                    contadorPrecios = 0;
                }
                // Detectar ID de variación (número de 3-7 dígitos después de la descripción)
                else if (variacionActual && !variacionActual.id && /^\d{3,7}$/.test(linea)) {
                    variacionActual.id = linea;
                    variacionActual.stock = parseInt(linea); // El ID también es el stock en algunos casos
                }
                // Detectar precios (líneas que empiezan con $)
                else if (variacionActual && linea.startsWith('$')) {
                    const precioMatch = linea.match(/\$\s*([\d.,]+)/);
                    if (precioMatch) {
                        const precio = parseInt(precioMatch[1].replace(/[.,]/g, ''));
                        contadorPrecios++;
                        
                        // Primer precio = precio proveedor, segundo precio = precio venta
                        if (contadorPrecios === 1) {
                            variacionActual.precioProveedor = precio;
                        } else if (contadorPrecios === 2) {
                            variacionActual.precio = precio;
                        }
                    }
                }
                // Detectar stock explícito (si no se detectó antes)
                else if (variacionActual && variacionActual.talla && !variacionActual.stock && /^\d{1,4}$/.test(linea)) {
                    variacionActual.stock = parseInt(linea);
                }
            }
            
            // Guardar última variación
            if (variacionActual && variacionActual.precio > 0) {
                producto.variaciones.push(variacionActual);
            }
            
            // Calcular precios mínimo y máximo
            if (producto.variaciones.length > 0) {
                const precios = producto.variaciones.map(v => v.precio).filter(p => p > 0);
                producto.precioMinimo = Math.min(...precios);
                producto.precioMaximo = Math.max(...precios);
                producto.precioVenta = producto.precioMinimo;
                producto.precioTachado = Math.round(producto.precioMaximo * 1.20);
                producto.stock = producto.variaciones.reduce((sum, v) => sum + v.stock, 0);
            }
        }
    }
    
    // Extraer precio proveedor (solo para referencia)
    const precioProvMatch = contenido.match(/Precio del proveedor:\s*\$?([\d.,]+)/i);
    if (precioProvMatch) producto.precioProveedor = parseInt(precioProvMatch[1].replace(/[.,]/g, ''));
    
    // Extraer precio sugerido - ESTE ES EL PRECIO DE VENTA
    const precioSugMatch = contenido.match(/Precio sugerido:\s*\$?([\d.,]+)/i);
    if (precioSugMatch) producto.precioSugerido = parseInt(precioSugMatch[1].replace(/[.,]/g, ''));
    
    // Usar precio sugerido como precio de venta
    producto.precioVenta = producto.precioSugerido || Math.round(producto.precioProveedor * (1 + CONFIG.margenGanancia));
    
    // Generar precio tachado (20% más que el precio de venta)
    producto.precioTachado = Math.round(producto.precioVenta * 1.20);
    
    // Extraer stock
    const stockMatch = contenido.match(/Stock:\s*(\d+)/i);
    if (stockMatch) producto.stock = parseInt(stockMatch[1]);
    
    // Extraer descripción (todo entre DESCRIPCIÓN y IMÁGENES)
    const descMatch = contenido.match(/DESCRIPCIÓN:[\s\S]*?={3,}([\s\S]*?)(?=IMÁGENES:|$)/i);
    if (descMatch) {
        const descTexto = descMatch[1].trim();
        
        // Extraer características (líneas que empiezan con -)
        const lineas = descTexto.split('\n');
        const caracteristicas = [];
        let descripcionTexto = [];
        
        lineas.forEach(linea => {
            linea = linea.trim();
            if (linea.startsWith('-')) {
                caracteristicas.push(linea.substring(1).trim());
            } else if (linea.length > 20 && !linea.includes('©') && !linea.includes('Creado con')) {
                descripcionTexto.push(linea);
            }
        });
        
        producto.caracteristicas = caracteristicas.slice(0, 6);
        producto.descripcion = descripcionTexto.join(' ').substring(0, 500);
    }
    
    // Extraer imágenes - TODAS las URLs que están en la sección IMÁGENES
    const imagenesMatch = contenido.match(/IMÁGENES:[\s\S]*?={3,}([\s\S]*?)(?=URL del Producto:|Extraído:|$)/i);
    if (imagenesMatch) {
        const urlMatches = imagenesMatch[1].matchAll(/https?:\/\/[^\s\n]+/g);
        for (const match of urlMatches) {
            let url = match[0].trim();
            // Limpiar caracteres finales
            url = url.replace(/[,\s]+$/, '');
            const urlLower = url.toLowerCase();
            // Solo imágenes de productos (filtrar logos y avatars)
            if (url && 
                (urlLower.includes('.png') || urlLower.includes('.jpg') || urlLower.includes('.webp') || urlLower.includes('.jpeg') || urlLower.includes('.jfif')) &&
                (urlLower.includes('/products/') || urlLower.includes('product')) &&
                !urlLower.includes('logo') && !urlLower.includes('avatar') && !urlLower.includes('brand')) {
                producto.imagenes.push(url);
            }
        }
    }
    
    // Si no hay imágenes de productos, usar todas las que tengan extensión de imagen
    if (producto.imagenes.length === 0 && imagenesMatch) {
        const urlMatches = imagenesMatch[1].matchAll(/https?:\/\/[^\s\n]+/g);
        for (const match of urlMatches) {
            let url = match[0].trim();
            url = url.replace(/[,\s]+$/, '');
            const urlLower = url.toLowerCase();
            if (url && (urlLower.includes('.png') || urlLower.includes('.jpg') || urlLower.includes('.webp') || urlLower.includes('.jpeg') || urlLower.includes('.jfif'))) {
                producto.imagenes.push(url);
            }
        }
    }
    
    // Generar slug
    producto.slug = producto.nombre
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    
    return producto;
}

// Descargar imagen
function descargarImagen(url, destino) {
    return new Promise((resolve, reject) => {
        const protocolo = url.startsWith('https') ? https : http;
        const archivo = fs.createWriteStream(destino);
        
        protocolo.get(url, (response) => {
            if (response.statusCode === 301 || response.statusCode === 302) {
                descargarImagen(response.headers.location, destino).then(resolve).catch(reject);
                return;
            }
            response.pipe(archivo);
            archivo.on('finish', () => {
                archivo.close();
                resolve();
            });
        }).on('error', (err) => {
            fs.unlink(destino, () => {});
            reject(err);
        });
    });
}

// Generar tarjeta HTML - USA URL DIRECTA DE IMAGEN
function generarTarjeta(producto) {
    const categoriaCarpeta = producto.categoriaCarpeta + '/';
    const imagenPrincipal = producto.imagenes[0] || `assets/images/products/${producto.id}.png`;
    
    // Generar precio según tipo de producto
    let precioHTML;
    if (producto.tipo === 'variable' && producto.variaciones.length > 0) {
        precioHTML = `<span class="price-current">$${producto.precioMinimo.toLocaleString('es-CO')} - $${producto.precioMaximo.toLocaleString('es-CO')}</span>`;
    } else {
        precioHTML = `<span class="price-current">$${producto.precioVenta.toLocaleString('es-CO')}</span>`;
    }
    
    return `
<!-- Producto ID: ${producto.id} | SKU: ${producto.sku} -->
<article class="product-card" data-id="${producto.id}" data-sku="${producto.sku}">
    <span class="product-badge new">Nuevo</span>
    <a href="${categoriaCarpeta}${producto.slug}.html" class="product-image">
        <img src="${imagenPrincipal}" alt="${producto.nombre}" width="300" height="300" loading="lazy">
    </a>
    <div class="product-info">
        <span class="product-category">${producto.categoriaNombre}</span>
        <h3><a href="${categoriaCarpeta}${producto.slug}.html">${producto.nombre}</a></h3>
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

// Generar página del producto - USA URLs DIRECTAS DE IMÁGENES
function generarPagina(producto) {
    const caracteristicasHTML = producto.caracteristicas.map(c => `                        <li>${c}</li>`).join('\n');
    const categoriaCarpeta = producto.categoriaCarpeta + '/';
    const categoriaArchivo = producto.categoriaArchivo;
    const imagenPrincipal = producto.imagenes[0] || `../assets/images/products/${producto.id}.png`;
    
    // Generar galería de imágenes con URLs directas
    let galeriaHTML = '';
    if (producto.imagenes.length > 1) {
        galeriaHTML = `
                        <div class="gallery-thumbs">
${producto.imagenes.map((img, i) => `                            <img src="${img}" alt="${producto.nombre} ${i+1}" onclick="document.getElementById('mainImage').src=this.src" class="${i === 0 ? 'active' : ''}">`).join('\n')}
                        </div>`;
    }
    
    return `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${producto.nombre} | Comprar en Colombia - Productos Para Perros</title>
    <meta name="description" content="${producto.descripcion.substring(0, 155)}">
    <meta name="keywords" content="${producto.nombre.toLowerCase()}, ${producto.categoriaNombre.toLowerCase()} para perros, productos para perros Colombia">
    <meta name="robots" content="index, follow">
    <link rel="canonical" href="https://${CONFIG.sitio}/${categoriaCarpeta}${producto.slug}.html">
    
    <meta property="og:type" content="product">
    <meta property="og:title" content="${producto.nombre}">
    <meta property="og:description" content="${producto.descripcion.substring(0, 100)}">
    <meta property="og:image" content="${imagenPrincipal}">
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
        "description": "${producto.descripcion.replace(/"/g, '\\"').substring(0, 200)}",
        "sku": "${producto.sku}",
        "image": "${imagenPrincipal}",
        "brand": {"@type": "Brand", "name": "Productos Para Perros"},
        "offers": {
            "@type": "Offer",
            "url": "https://${CONFIG.sitio}/${categoriaCarpeta}${producto.slug}.html",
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
                    <li><a href="../${categoriaArchivo}">${producto.categoriaNombre}</a></li>
                    <li aria-current="page">${producto.nombre}</li>
                </ol>
            </nav>
            <a href="../${categoriaArchivo}" class="back-link"><i data-lucide="arrow-left"></i> Volver</a>
        </div>
    </header>

    <main>
        <section class="product-detail">
            <div class="container">
                <div class="product-grid">
                    <div class="product-gallery">
                        <div class="main-image">
                            <img src="${imagenPrincipal}" alt="${producto.nombre}" id="mainImage">
                        </div>${galeriaHTML}
                    </div>

                    <div class="product-info-detail">
                        <span class="product-category-badge">${producto.categoriaNombre}</span>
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
                            <span class="price-current" id="productPrice">$${(producto.tipo === 'variable' ? producto.precioMinimo : producto.precioVenta).toLocaleString('es-CO')}</span>
                            ${producto.tipo !== 'variable' ? `<span class="price-old">$${producto.precioTachado.toLocaleString('es-CO')}</span>` : ''}
                            ${producto.tipo === 'variable' ? `<span style="font-size: 14px; color: #666; display: block; margin-top: 5px;">Desde $${producto.precioMinimo.toLocaleString('es-CO')} hasta $${producto.precioMaximo.toLocaleString('es-CO')}</span>` : ''}
                        </div>

                        <div class="product-description">
                            <p>${producto.descripcion}</p>
                        </div>

                        ${producto.tipo === 'variable' && producto.variaciones.length > 0 ? `
                        <div class="product-variations" style="margin: 20px 0;">
                            <label style="display: block; margin-bottom: 10px; font-weight: 600;">Selecciona la talla:</label>
                            <select id="sizeSelector" style="width: 100%; padding: 12px; border: 2px solid #e0e0e0; border-radius: 8px; font-size: 16px; cursor: pointer;" onchange="updatePrice()">
                                <option value="">Elige una talla</option>
${producto.variaciones.map(v => `                                <option value="${v.id}" data-price="${v.precio}" data-stock="${v.stock}">Talla ${v.talla} - $${v.precio.toLocaleString('es-CO')} ${v.stock > 0 ? `(${v.stock} disponibles)` : '(Agotado)'}</option>`).join('\n')}
                            </select>
                        </div>
                        ` : ''}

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
                            <div class="guarantee"><i data-lucide="shield-check"></i> Garantía 30 días</div>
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
            <p>&copy; 2024 Productos Para Perros Colombia. Todos los derechos reservados.</p>
        </div>
    </footer>

    <a href="https://wa.me/${CONFIG.whatsapp}" class="whatsapp-btn" aria-label="Contactar por WhatsApp" target="_blank" rel="noopener">
        <svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
    </a>

    <script src="../js/main.js"></script>
    <script>
        lucide.createIcons();
        
        ${producto.tipo === 'variable' ? `
        // Actualizar precio según talla seleccionada
        function updatePrice() {
            const selector = document.getElementById('sizeSelector');
            const selectedOption = selector.options[selector.selectedIndex];
            const priceElement = document.getElementById('productPrice');
            const quantityInput = document.getElementById('quantity');
            
            if (selectedOption.value) {
                const price = parseInt(selectedOption.dataset.price);
                const stock = parseInt(selectedOption.dataset.stock);
                priceElement.textContent = '$' + price.toLocaleString('es-CO');
                quantityInput.max = stock;
                if (parseInt(quantityInput.value) > stock) {
                    quantityInput.value = Math.max(1, stock);
                }
            }
        }
        ` : ''}
        
        document.querySelector('.qty-btn.minus')?.addEventListener('click', () => {
            const input = document.getElementById('quantity');
            if (input.value > 1) input.value = parseInt(input.value) - 1;
        });
        document.querySelector('.qty-btn.plus')?.addEventListener('click', () => {
            const input = document.getElementById('quantity');
            if (parseInt(input.value) < parseInt(input.max)) input.value = parseInt(input.value) + 1;
        });
        // Galería
        document.querySelectorAll('.gallery-thumbs img').forEach(thumb => {
            thumb.addEventListener('click', function() {
                document.querySelectorAll('.gallery-thumbs img').forEach(t => t.classList.remove('active'));
                this.classList.add('active');
            });
        });
    </script>
</body>
</html>`;
}

// Función para preguntar al usuario
function preguntarUsuario(pregunta) {
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });
    
    return new Promise(resolve => {
        rl.question(pregunta, (respuesta) => {
            rl.close();
            resolve(respuesta.trim());
        });
    });
}

// Función principal
async function main() {
    console.log('\n🐕 GENERADOR DE PRODUCTOS');
    console.log('='.repeat(50));
    
    // Leer información
    console.log('\n📖 Leyendo informacion.txt...');
    const producto = leerInformacion();
    
    console.log(`\n✅ Producto: ${producto.nombre}`);
    console.log(`   ID: ${producto.id}`);
    console.log(`   SKU: ${producto.sku}`);
    console.log(`   Tipo: ${producto.tipo}`);
    
    if (producto.tipo === 'variable' && producto.variaciones.length > 0) {
        console.log(`\n📏 Variaciones detectadas: ${producto.variaciones.length}`);
        producto.variaciones.forEach(v => {
            console.log(`   - Talla ${v.talla}: $${v.precio.toLocaleString()} (Stock: ${v.stock})`);
        });
        console.log(`   Rango de precios: $${producto.precioMinimo.toLocaleString()} - $${producto.precioMaximo.toLocaleString()}`);
    } else {
        console.log(`   Precio Venta: $${producto.precioVenta.toLocaleString()}`);
        console.log(`   Precio Tachado: $${producto.precioTachado.toLocaleString()}`);
    }
    
    console.log(`   Stock Total: ${producto.stock}`);
    console.log(`   Imágenes: ${producto.imagenes.length}`);
    
    // Mostrar URLs de imágenes
    console.log('\n🖼️ URLs de imágenes:');
    producto.imagenes.forEach((img, i) => console.log(`   ${i+1}. ${img}`));
    
    // Guardar descripción original para la IA
    const descripcionOriginal = producto.descripcion;
    
    // Detectar categoría automáticamente
    console.log('\n🤖 Detectando categoría con IA...');
    let categoriaDetectada = null;
    if (CONFIG.openRouterApiKey && CONFIG.openRouterApiKey !== 'TU_API_KEY_AQUI') {
        categoriaDetectada = await detectarCategoria(producto.nombre, descripcionOriginal);
        if (categoriaDetectada) {
            console.log(`   ✅ Categoría detectada: ${CATEGORIAS[categoriaDetectada].nombre}`);
        }
    }
    
    // Preguntar al usuario por la categoría
    console.log('\n📂 SELECCIONAR CATEGORÍA');
    console.log('='.repeat(50));
    console.log('\nCategorías disponibles:');
    Object.entries(CATEGORIAS).forEach(([key, cat]) => {
        const marca = categoriaDetectada === key ? ' ⭐ (sugerida)' : '';
        console.log(`  ${key.padEnd(15)} → ${cat.nombre}${marca}`);
    });
    
    let categoriaSeleccionada = null;
    while (!categoriaSeleccionada) {
        const respuesta = await preguntarUsuario(`\n¿Qué categoría? ${categoriaDetectada ? `[${categoriaDetectada}]` : ''}: `);
        const categoria = respuesta.toLowerCase() || categoriaDetectada;
        
        if (CATEGORIAS[categoria]) {
            categoriaSeleccionada = categoria;
            producto.categoriaKey = categoria;
            producto.categoriaNombre = CATEGORIAS[categoria].nombre;
            producto.categoriaCarpeta = CATEGORIAS[categoria].carpeta;
            producto.categoriaArchivo = CATEGORIAS[categoria].archivo;
            console.log(`\n✅ Categoría seleccionada: ${producto.categoriaNombre}`);
        } else {
            console.log('❌ Categoría no válida. Intenta de nuevo.');
        }
    }
    
    // Generar contenido con IA
    if (CONFIG.openRouterApiKey && CONFIG.openRouterApiKey !== 'TU_API_KEY_AQUI') {
        const contenidoIA = await generarDescripcionSEO(producto, descripcionOriginal, producto.categoriaNombre);
        if (contenidoIA) {
            producto.descripcion = contenidoIA.descripcion;
            producto.caracteristicas = contenidoIA.caracteristicas;
            console.log('\n📝 Descripción IA:');
            console.log(producto.descripcion.substring(0, 200) + '...');
        }
    } else {
        console.log('\n⚠️ API Key de OpenRouter no configurada. Usando descripción original.');
        console.log('   Configura: CONFIG.openRouterApiKey en el script');
    }
    
    // Crear carpeta del producto si no existe
    const productDir = path.join(__dirname, producto.categoriaCarpeta);
    if (!fs.existsSync(productDir)) {
        fs.mkdirSync(productDir, { recursive: true });
    }
    
    // Generar y guardar página del producto
    console.log('\n📄 Generando página del producto...');
    const paginaHTML = generarPagina(producto);
    const paginaPath = path.join(productDir, `${producto.slug}.html`);
    fs.writeFileSync(paginaPath, paginaHTML);
    console.log(`   ✅ Guardado: ${producto.categoriaCarpeta}/${producto.slug}.html`);
    
    // Generar tarjeta
    console.log('\n🎴 Generando tarjeta HTML...');
    const tarjetaHTML = generarTarjeta(producto);
    
    // Guardar tarjeta en archivo temporal
    fs.writeFileSync('tarjeta-generada.html', tarjetaHTML);
    console.log('   ✅ Guardado: tarjeta-generada.html');
    
    // Mostrar tarjeta
    console.log('\n' + '='.repeat(50));
    console.log('🎴 TARJETA HTML (agregar a cepillos-para-perros.html):');
    console.log('='.repeat(50));
    console.log(tarjetaHTML);
    
    console.log('\n' + '='.repeat(50));
    console.log('🎉 ¡LISTO!');
    console.log('='.repeat(50));
    console.log(`\n1. Página creada: ${producto.categoriaCarpeta}/${producto.slug}.html`);
    console.log(`2. Las imágenes usan URLs directas de Dropi`);
    console.log(`3. Tarjeta en: tarjeta-generada.html`);
    console.log(`\n📌 Para agregar la tarjeta a la categoría:`);
    console.log(`   node agregar-tarjeta.js ${producto.categoriaKey}`);
    console.log(`\n   Categorías disponibles: ${Object.keys(CATEGORIAS).join(', ')}`);
}

main().catch(console.error);
