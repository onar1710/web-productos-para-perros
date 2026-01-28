/**
 * SCRIPT PARA ACTUALIZAR EL CONTEO DE PRODUCTOS EN PÁGINAS DE CATEGORÍA
 * 
 * Cuenta las tarjetas <article class="product-card"> en cada página
 * y actualiza los números en:
 * - Hero stats: <strong>XX</strong><span>Productos</span>
 * - Filter results: Mostrando <strong>XX</strong> productos
 * 
 * USO: node update-product-count.js
 */

const fs = require('fs');
const path = require('path');

// Páginas de categoría a actualizar
const PAGINAS_CATEGORIA = [
    'productos-higiene-perros.html',
    'productos-dentales-para-perros.html',
    'juguetes-para-perros.html',
    'camas-para-perros.html',
    'alimentos-para-perros.html',
    'entrenamiento-para-perros.html',
    'accesorios-para-perros.html'
];

let paginasActualizadas = 0;

/**
 * Cuenta las tarjetas de producto en una página
 */
function contarProductos(contenido) {
    // Contar <article class="product-card"
    const matches = contenido.match(/<article\s+class="product-card"/g);
    return matches ? matches.length : 0;
}

/**
 * Actualiza el conteo en una página de categoría
 */
function actualizarPagina(archivo) {
    const filePath = path.join(__dirname, archivo);
    
    if (!fs.existsSync(filePath)) {
        console.log(`   ⚠️  No existe: ${archivo}`);
        return null;
    }
    
    let contenido = fs.readFileSync(filePath, 'utf-8');
    const contenidoOriginal = contenido;
    
    // Contar productos
    const totalProductos = contarProductos(contenido);
    
    // Actualizar hero stats: <strong>XX</strong><span>Productos</span>
    contenido = contenido.replace(
        /<div class="stat"><strong>\d+<\/strong><span>Productos<\/span><\/div>/g,
        `<div class="stat"><strong>${totalProductos}</strong><span>Productos</span></div>`
    );
    
    // Actualizar filter results: Mostrando <strong>XX</strong> productos
    contenido = contenido.replace(
        /Mostrando <strong>\d+<\/strong> productos/g,
        `Mostrando <strong>${totalProductos}</strong> productos`
    );
    
    if (contenido !== contenidoOriginal) {
        fs.writeFileSync(filePath, contenido, 'utf-8');
        paginasActualizadas++;
        return totalProductos;
    }
    
    return totalProductos;
}

// Ejecutar
console.log('\n📊 ACTUALIZADOR DE CONTEO DE PRODUCTOS');
console.log('='.repeat(50));

for (const archivo of PAGINAS_CATEGORIA) {
    const total = actualizarPagina(archivo);
    if (total !== null) {
        console.log(`   ✅ ${archivo}: ${total} productos`);
    }
}

console.log('\n' + '='.repeat(50));
console.log('✨ ACTUALIZACIÓN COMPLETADA');
console.log('='.repeat(50));
console.log(`📄 Páginas actualizadas: ${paginasActualizadas}`);
console.log('='.repeat(50) + '\n');
