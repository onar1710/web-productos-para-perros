/**
 * SCRIPT PARA AGREGAR auth.js Y cart.js A TODAS LAS PÁGINAS HTML
 * 
 * USO: node add-scripts-to-pages.js
 */

const fs = require('fs');
const path = require('path');

// Archivos HTML a actualizar
const PAGINAS_RAIZ = [
    'index.html',
    'productos-higiene-perros.html',
    'productos-dentales-para-perros.html',
    'juguetes-para-perros.html',
    'camas-para-perros.html',
    'alimentos-para-perros.html',
    'entrenamiento-para-perros.html',
    'accesorios-para-perros.html'
];

// Carpetas con páginas de producto
const CARPETAS_PRODUCTOS = [
    'productos-higiene-perros',
    'productos-dentales-para-perros',
    'juguetes-para-perros',
    'camas-para-perros',
    'alimentos-para-perros',
    'entrenamiento-para-perros',
    'accesorios-para-perros'
];

let actualizados = 0;
let yaActualizados = 0;

function agregarScripts(filePath, isSubfolder = false) {
    if (!fs.existsSync(filePath)) return;
    
    let contenido = fs.readFileSync(filePath, 'utf-8');
    
    // Verificar si ya tiene los scripts
    if (contenido.includes('js/auth.js') || contenido.includes('auth.js')) {
        yaActualizados++;
        return;
    }
    
    // Determinar la ruta relativa
    const jsPath = isSubfolder ? '../js' : 'js';
    
    // Buscar donde insertar (antes de </body> o después de main.js)
    const scriptsToAdd = `
    <script src="${jsPath}/auth.js"></script>
    <script src="${jsPath}/cart.js"></script>`;
    
    // Intentar insertar después de main.js
    if (contenido.includes('main.js"></script>')) {
        contenido = contenido.replace(
            /main\.js"><\/script>/,
            `main.js"></script>${scriptsToAdd}`
        );
    } else if (contenido.includes('</body>')) {
        // Si no hay main.js, insertar antes de </body>
        contenido = contenido.replace(
            '</body>',
            `${scriptsToAdd}\n</body>`
        );
    } else {
        return; // No se puede actualizar
    }
    
    fs.writeFileSync(filePath, contenido, 'utf-8');
    actualizados++;
    console.log(`   ✅ ${path.basename(filePath)}`);
}

console.log('\n📜 AGREGANDO SCRIPTS DE AUTH Y CART A PÁGINAS HTML');
console.log('='.repeat(55));

// Páginas en raíz
console.log('\n📁 Páginas en raíz:');
for (const pagina of PAGINAS_RAIZ) {
    agregarScripts(path.join(__dirname, pagina), false);
}

// Páginas de producto en subcarpetas
console.log('\n📁 Páginas de producto:');
for (const carpeta of CARPETAS_PRODUCTOS) {
    const carpetaPath = path.join(__dirname, carpeta);
    
    if (!fs.existsSync(carpetaPath)) continue;
    
    const archivos = fs.readdirSync(carpetaPath)
        .filter(f => f.endsWith('.html'));
    
    for (const archivo of archivos) {
        agregarScripts(path.join(carpetaPath, archivo), true);
    }
}

console.log('\n' + '='.repeat(55));
console.log('✨ COMPLETADO');
console.log('='.repeat(55));
console.log(`📄 Actualizados: ${actualizados}`);
console.log(`⏭️  Ya tenían scripts: ${yaActualizados}`);
console.log('='.repeat(55) + '\n');
