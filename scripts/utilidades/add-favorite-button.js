/**
 * Script para agregar el botón de favoritos a todas las tarjetas de productos existentes
 */

const fs = require('fs');
const path = require('path');

// Categorías a procesar
const CATEGORIAS = [
    'alimentos-para-perros.html',
    'productos-higiene-perros.html',
    'productos-dentales-para-perros.html',
    'juguetes-para-perros.html',
    'entrenamiento-para-perros.html',
    'camas-para-perros.html',
    'accesorios-para-perros.html'
];

let totalModificados = 0;

CATEGORIAS.forEach(archivo => {
    const filePath = path.join(__dirname, archivo);
    
    if (!fs.existsSync(filePath)) {
        console.log(`⚠️ No existe: ${archivo}`);
        return;
    }
    
    let contenido = fs.readFileSync(filePath, 'utf8');
    
    // Verificar si ya tiene el botón de favoritos
    if (contenido.includes('btn-favorite')) {
        console.log(`✓ Ya tiene botón: ${archivo}`);
        return;
    }
    
    // Agregar botón de favoritos después de <article class="product-card"...>
    // Patrón: buscar el inicio de product-card y agregar el botón después
    const regex = /(<article class="product-card"[^>]*>)\s*(\n\s*<span class="product-badge)/g;
    
    const nuevoContenido = contenido.replace(regex, (match, articleTag, badge) => {
        return `${articleTag}
    <button class="btn-favorite" title="Agregar a favoritos">
        <i data-lucide="heart"></i>
    </button>${badge}`;
    });
    
    // También agregar class="product-title" al h3 si no lo tiene
    const contenidoFinal = nuevoContenido.replace(
        /<h3>(<a href="[^"]*">[^<]*<\/a>)<\/h3>/g,
        '<h3 class="product-title">$1</h3>'
    );
    
    if (contenidoFinal !== contenido) {
        fs.writeFileSync(filePath, contenidoFinal, 'utf8');
        console.log(`✅ Modificado: ${archivo}`);
        totalModificados++;
    } else {
        console.log(`- Sin cambios: ${archivo}`);
    }
});

// También agregar favorites.js a las páginas de categoría si no lo tienen
CATEGORIAS.forEach(archivo => {
    const filePath = path.join(__dirname, archivo);
    
    if (!fs.existsSync(filePath)) return;
    
    let contenido = fs.readFileSync(filePath, 'utf8');
    
    // Verificar si ya tiene favorites.js
    if (contenido.includes('favorites.js')) {
        return;
    }
    
    // Agregar favorites.js después de cart.js
    const nuevoContenido = contenido.replace(
        /<script src="js\/cart\.js"><\/script>/g,
        '<script src="js/cart.js"></script>\n    <script src="js/favorites.js"></script>'
    );
    
    if (nuevoContenido !== contenido) {
        fs.writeFileSync(filePath, nuevoContenido, 'utf8');
        console.log(`📜 Agregado favorites.js a: ${archivo}`);
    }
});

console.log(`\n✅ Total archivos modificados: ${totalModificados}`);
console.log('🎉 Proceso completado');
