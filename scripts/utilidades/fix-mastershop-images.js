/**
 * SCRIPT PARA CORREGIR URLs DE IMÁGENES DE MASTERSHOP
 * 
 * Reemplaza URLs de img.master.la con formato incorrecto:
 * https://img.master.la/mastershop/media/images/products/productImage-XXX.jpeg?format=WebP&width=150
 * 
 * Por el formato correcto de cdn.bemaster.com:
 * https://cdn.bemaster.com/mastershop/media/images/products/productImage-XXX.jpeg
 * 
 * USO: node fix-mastershop-images.js
 */

const fs = require('fs');
const path = require('path');

// Carpetas a procesar
const CARPETAS = [
    'productos-higiene-perros',      // Carpeta de artículos de higiene
    '.'                               // Raíz (para productos-higiene-perros.html)
];

// Archivos específicos en la raíz
const ARCHIVOS_RAIZ = [
    'productos-higiene-perros.html'
];

let archivosModificados = 0;
let reemplazosTotal = 0;

/**
 * Corrige las URLs de imágenes en un archivo HTML
 */
function corregirArchivo(filePath) {
    if (!fs.existsSync(filePath)) {
        return { modificado: false, reemplazos: 0 };
    }
    
    let contenido = fs.readFileSync(filePath, 'utf-8');
    let contenidoOriginal = contenido;
    let reemplazos = 0;
    
    // Patrón 1: img.master.la con parámetros de formato
    // https://img.master.la/mastershop/media/images/products/productImage-1758813789019.jpeg?format=WebP&width=150
    const patron1 = /https?:\/\/img\.master\.la\/mastershop\/media\/images\/products\/(productImage-\d+\.jpeg)\?[^"'\s]*/gi;
    
    contenido = contenido.replace(patron1, (match, filename) => {
        reemplazos++;
        return `https://cdn.bemaster.com/mastershop/media/images/products/${filename}`;
    });
    
    // Patrón 2: img.master.la sin parámetros (por si acaso)
    const patron2 = /https?:\/\/img\.master\.la\/mastershop\/media\/images\/products\/(productImage-\d+\.jpeg)/gi;
    
    contenido = contenido.replace(patron2, (match, filename) => {
        // Solo contar si no fue reemplazado antes
        if (!match.includes('?')) {
            reemplazos++;
        }
        return `https://cdn.bemaster.com/mastershop/media/images/products/${filename}`;
    });
    
    // Patrón 3: Cualquier otra URL de img.master.la con productos
    const patron3 = /https?:\/\/img\.master\.la(\/mastershop\/media\/images\/products\/[^"'\s?]+)/gi;
    
    contenido = contenido.replace(patron3, (match, path) => {
        reemplazos++;
        return `https://cdn.bemaster.com${path}`;
    });
    
    if (contenido !== contenidoOriginal) {
        fs.writeFileSync(filePath, contenido, 'utf-8');
        return { modificado: true, reemplazos };
    }
    
    return { modificado: false, reemplazos: 0 };
}

/**
 * Procesa todos los archivos HTML en una carpeta
 */
function procesarCarpeta(carpeta) {
    const carpetaPath = path.join(__dirname, carpeta);
    
    if (!fs.existsSync(carpetaPath)) {
        console.log(`⚠️  Carpeta no existe: ${carpeta}`);
        return;
    }
    
    // Si es la raíz, solo procesar archivos específicos
    if (carpeta === '.') {
        console.log(`\n📁 Procesando archivos en raíz...`);
        for (const archivo of ARCHIVOS_RAIZ) {
            const filePath = path.join(__dirname, archivo);
            if (fs.existsSync(filePath)) {
                const resultado = corregirArchivo(filePath);
                if (resultado.modificado) {
                    archivosModificados++;
                    reemplazosTotal += resultado.reemplazos;
                    console.log(`   ✅ ${archivo} - ${resultado.reemplazos} URLs corregidas`);
                } else {
                    console.log(`   ⏭️  ${archivo} - Sin cambios`);
                }
            }
        }
        return;
    }
    
    // Procesar todos los HTML en la carpeta
    console.log(`\n📁 Procesando carpeta: ${carpeta}/`);
    
    const archivos = fs.readdirSync(carpetaPath)
        .filter(f => f.endsWith('.html'));
    
    for (const archivo of archivos) {
        const filePath = path.join(carpetaPath, archivo);
        const resultado = corregirArchivo(filePath);
        
        if (resultado.modificado) {
            archivosModificados++;
            reemplazosTotal += resultado.reemplazos;
            console.log(`   ✅ ${archivo} - ${resultado.reemplazos} URLs corregidas`);
        }
    }
}

// Ejecutar
console.log('\n🔧 CORRECTOR DE URLs DE IMÁGENES MASTERSHOP');
console.log('='.repeat(50));
console.log('Reemplazando: img.master.la → cdn.bemaster.com');
console.log('='.repeat(50));

for (const carpeta of CARPETAS) {
    procesarCarpeta(carpeta);
}

console.log('\n' + '='.repeat(50));
console.log('✨ PROCESO COMPLETADO');
console.log('='.repeat(50));
console.log(`📄 Archivos modificados: ${archivosModificados}`);
console.log(`🔗 URLs corregidas: ${reemplazosTotal}`);
console.log('='.repeat(50) + '\n');
