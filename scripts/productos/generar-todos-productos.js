const fs = require('fs');
const path = require('path');

// Configuración de categorías
const CATEGORIAS = {
    higiene: {
        archivo: 'productos-higiene-perros.html',
        carpeta: 'productos-higiene-perros',
        nombre: 'Higiene',
        icono: 'sparkles',
        color: '#3498db'
    },
    entrenamiento: {
        archivo: 'entrenamiento-para-perros.html',
        carpeta: 'entrenamiento-para-perros',
        nombre: 'Entrenamiento',
        icono: 'target',
        color: '#e74c3c'
    },
    camas: {
        archivo: 'camas-para-perros.html',
        carpeta: 'camas-para-perros',
        nombre: 'Camas',
        icono: 'bed-double',
        color: '#9b59b6'
    },
    accesorios: {
        archivo: 'accesorios-para-perros.html',
        carpeta: 'accesorios-para-perros',
        nombre: 'Accesorios',
        icono: 'shopping-bag',
        color: '#f39c12'
    },
    dentales: {
        archivo: 'productos-dentales-para-perros.html',
        carpeta: 'productos-dentales-para-perros',
        nombre: 'Dentales',
        icono: 'smile',
        color: '#1abc9c'
    },
    juguetes: {
        archivo: 'juguetes-para-perros.html',
        carpeta: 'juguetes-para-perros',
        nombre: 'Juguetes',
        icono: 'bone',
        color: '#e91e63'
    },
    alimentos: {
        archivo: 'alimentos-para-perros.html',
        carpeta: 'alimentos-para-perros',
        nombre: 'Alimentos',
        icono: 'utensils',
        color: '#27ae60'
    }
};

// Extraer productos de una página de categoría
function extraerProductos(htmlContent, carpeta, categoriaNombre) {
    const productos = [];
    
    // Dividir por cada article
    const articles = htmlContent.split(/<article class="product-card"/);
    
    for (let i = 1; i < articles.length; i++) {
        const articleContent = articles[i];
        
        // Extraer data-id y data-sku
        const dataIdMatch = articleContent.match(/data-id="([^"]*)"/);
        const dataSkuMatch = articleContent.match(/data-sku="([^"]*)"/);
        const dataId = dataIdMatch ? dataIdMatch[1] : `prod-${i}`;
        const dataSku = dataSkuMatch ? dataSkuMatch[1] : dataId;
        
        // Extraer URL del producto - múltiples formatos
        let url = '';
        const urlMatch1 = articleContent.match(/href="([^"]*\.html)"[^>]*class="product-image"/);
        const urlMatch2 = articleContent.match(/class="product-image"[^>]*href="([^"]*\.html)"/);
        const urlMatch3 = articleContent.match(/href="([^"]*\.html)"/);
        url = urlMatch1 ? urlMatch1[1] : (urlMatch2 ? urlMatch2[1] : (urlMatch3 ? urlMatch3[1] : ''));
        
        // Extraer imagen - múltiples formatos
        const imgMatch = articleContent.match(/src="(https?:\/\/[^"]+)"/);
        const imagen = imgMatch ? imgMatch[1] : '';
        
        // Extraer nombre del producto - múltiples formatos
        let nombre = '';
        const nombreMatch1 = articleContent.match(/class="product-title"[^>]*><a[^>]*>([^<]+)<\/a>/);
        const nombreMatch2 = articleContent.match(/<h3[^>]*>\s*<a[^>]*>\s*([^<]+)\s*<\/a>/);
        const nombreMatch3 = articleContent.match(/alt="([^"]+)"/);
        nombre = nombreMatch1 ? nombreMatch1[1].trim() : (nombreMatch2 ? nombreMatch2[1].trim() : (nombreMatch3 ? nombreMatch3[1].trim() : ''));
        
        // Extraer precio - múltiples formatos
        let precio = '';
        const precioMatch1 = articleContent.match(/class="price-current">([^<]+)<\/span>/);
        const precioMatch2 = articleContent.match(/class="price-current">\s*([^<]+)\s*<\/span>/);
        const precioMatch3 = articleContent.match(/\$[\d.,]+/);
        precio = precioMatch1 ? precioMatch1[1].trim() : (precioMatch2 ? precioMatch2[1].trim() : (precioMatch3 ? precioMatch3[0] : ''));
        
        // Verificar si tiene badge
        const badgeMatch = articleContent.match(/class="product-badge[^"]*">\s*([^<]+)\s*<\/span>/);
        const badge = badgeMatch ? badgeMatch[1].trim() : '';
        
        if (nombre && imagen && url) {
            productos.push({
                id: dataId,
                sku: dataSku,
                nombre,
                imagen,
                url,
                precio,
                categoria: categoriaNombre,
                badge
            });
        }
    }
    
    return productos;
}

// Generar HTML de tarjeta de producto
function generarTarjetaProducto(producto, index) {
    const badgeHtml = producto.badge ? 
        `<span class="product-badge${producto.badge.includes('%') ? ' sale' : producto.badge === 'Nuevo' ? ' new' : ''}">${producto.badge}</span>` : 
        (index === 0 ? '<span class="product-badge">Más Vendido</span>' : '');
    
    return `
                    <article class="product-card" data-id="${producto.id}" data-sku="${producto.sku}">
                        <button class="btn-favorite" title="Agregar a favoritos"><i data-lucide="heart"></i></button>
                        ${badgeHtml}
                        <a href="${producto.url}" class="product-image">
                            <img src="${producto.imagen}" alt="${producto.nombre}" width="300" height="300" loading="lazy">
                        </a>
                        <div class="product-info">
                            <span class="product-category">${producto.categoria}</span>
                            <h3 class="product-title"><a href="${producto.url}">${producto.nombre}</a></h3>
                            <div class="product-rating"><div class="stars">★★★★★</div><span>(${Math.floor(Math.random() * 150) + 20})</span></div>
                            <div class="product-price"><span class="price-current">${producto.precio}</span></div>
                            <button class="btn btn-primary btn-sm add-to-cart" data-id="${producto.id}"><i data-lucide="shopping-cart"></i> Agregar</button>
                        </div>
                    </article>`;
}

// Generar sección de categoría
function generarSeccionCategoria(key, config, productos) {
    const productosHtml = productos.map((p, i) => generarTarjetaProducto(p, i)).join('\n');
    
    return `
        <!-- Sección ${config.nombre} -->
        <section class="category-products" id="${key}" data-category="${key}">
            <div class="container">
                <div class="section-category-header">
                    <h2><i data-lucide="${config.icono}"></i> Productos de ${config.nombre}</h2>
                    <a href="${config.archivo}" class="view-all-link">Ver todos <i data-lucide="arrow-right"></i></a>
                </div>
                <div class="products-grid">
${productosHtml}
                </div>
            </div>
        </section>`;
}

// Función principal
async function main() {
    console.log('\n🐕 GENERADOR DE PÁGINA TODOS LOS PRODUCTOS');
    console.log('='.repeat(60));
    
    const baseDir = __dirname;
    let seccionesHtml = '';
    let totalProductos = 0;
    
    // Procesar cada categoría
    for (const [key, config] of Object.entries(CATEGORIAS)) {
        const archivoPath = path.join(baseDir, config.archivo);
        
        if (!fs.existsSync(archivoPath)) {
            console.log(`⚠️ No existe: ${config.archivo}`);
            continue;
        }
        
        console.log(`\n📂 Procesando: ${config.nombre}`);
        
        const htmlContent = fs.readFileSync(archivoPath, 'utf8');
        const productos = extraerProductos(htmlContent, config.carpeta, config.nombre);
        
        console.log(`   ✅ ${productos.length} productos extraídos`);
        
        if (productos.length > 0) {
            seccionesHtml += generarSeccionCategoria(key, config, productos);
            totalProductos += productos.length;
        }
    }
    
    // Leer template de todos-los-productos.html
    const todosPath = path.join(baseDir, 'todos-los-productos.html');
    let todosHtml = fs.readFileSync(todosPath, 'utf8');
    
    // Encontrar y reemplazar las secciones de productos
    // Buscar desde la primera sección category-products hasta el CTA final
    const inicioRegex = /<!-- Sección Higiene -->[\s\S]*?<!-- CTA Final -->/;
    
    const nuevoContenido = `${seccionesHtml}

        <!-- CTA Final -->`;
    
    todosHtml = todosHtml.replace(inicioRegex, nuevoContenido);
    
    // Actualizar contador de productos
    todosHtml = todosHtml.replace(/<strong>150\+<\/strong>/, `<strong>${totalProductos}+</strong>`);
    todosHtml = todosHtml.replace(/<strong id="product-count">0<\/strong>/, `<strong id="product-count">${totalProductos}</strong>`);
    
    // Guardar archivo actualizado
    fs.writeFileSync(todosPath, todosHtml, 'utf8');
    
    console.log('\n' + '='.repeat(60));
    console.log(`✅ Página actualizada con ${totalProductos} productos`);
    console.log(`📄 Archivo: todos-los-productos.html`);
}

main().catch(console.error);
