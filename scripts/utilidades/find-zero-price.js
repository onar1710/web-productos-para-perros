/**
 * SCRIPT PARA ENCONTRAR PRODUCTOS CON PRECIO $0
 * 
 * Busca en las carpetas de productos scrapeados (productos_dropi, productos_mastershop)
 * los archivos JSON que tengan precio vacío o $0
 * 
 * USO: node find-zero-price.js
 */

const fs = require('fs');
const path = require('path');

// Carpetas a revisar
const CARPETAS = ['productos_dropi', 'productos_mastershop'];

let productosConError = [];

/**
 * Revisa un archivo producto_info.json
 */
function revisarProducto(jsonPath, carpetaProducto) {
    try {
        const data = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));
        
        const precio = data.precio || '';
        const titulo = data.titulo || 'Sin título';
        const url = data.url || '';
        
        // Detectar precios problemáticos
        let esProblematico = false;
        let motivo = '';
        
        // Precio vacío
        if (!precio || precio.trim() === '') {
            esProblematico = true;
            motivo = 'Precio vacío';
        }
        // Precio $0
        else if (precio.includes('$0') || precio === '0' || precio === '$0') {
            esProblematico = true;
            motivo = 'Precio $0';
        }
        // Precio que solo tiene $ sin número
        else if (precio.trim() === '$') {
            esProblematico = true;
            motivo = 'Solo símbolo $';
        }
        // Múltiples precios (producto variable) - detectar si hay varios $
        else if ((precio.match(/\$/g) || []).length > 2) {
            esProblematico = true;
            motivo = 'Múltiples precios (producto variable)';
        }
        
        if (esProblematico) {
            productosConError.push({
                carpeta: path.basename(carpetaProducto),
                titulo,
                precio,
                motivo,
                url,
                jsonPath
            });
        }
        
        return esProblematico;
        
    } catch (e) {
        console.log(`   ⚠️  Error leyendo: ${jsonPath}`);
        return false;
    }
}

/**
 * Procesa una carpeta de productos
 */
function procesarCarpeta(carpeta) {
    const carpetaPath = path.join(__dirname, carpeta);
    
    if (!fs.existsSync(carpetaPath)) {
        console.log(`⚠️  Carpeta no existe: ${carpeta}`);
        return;
    }
    
    console.log(`\n📁 Revisando: ${carpeta}/`);
    
    const subcarpetas = fs.readdirSync(carpetaPath)
        .filter(item => {
            const fullPath = path.join(carpetaPath, item);
            return fs.statSync(fullPath).isDirectory();
        });
    
    let revisados = 0;
    let conError = 0;
    
    for (const subcarpeta of subcarpetas) {
        const subcarpetaPath = path.join(carpetaPath, subcarpeta);
        const jsonPath = path.join(subcarpetaPath, 'producto_info.json');
        
        if (fs.existsSync(jsonPath)) {
            revisados++;
            if (revisarProducto(jsonPath, subcarpetaPath)) {
                conError++;
            }
        }
    }
    
    console.log(`   📊 Revisados: ${revisados} | Con error: ${conError}`);
}

// Ejecutar
console.log('\n🔍 BUSCADOR DE PRODUCTOS CON PRECIO $0 O VACÍO');
console.log('='.repeat(55));

for (const carpeta of CARPETAS) {
    procesarCarpeta(carpeta);
}

console.log('\n' + '='.repeat(55));

if (productosConError.length === 0) {
    console.log('✅ No se encontraron productos con errores de precio');
} else {
    console.log(`❌ PRODUCTOS CON ERRORES DE PRECIO: ${productosConError.length}`);
    console.log('='.repeat(55));
    
    for (const prod of productosConError) {
        console.log(`\n📦 ${prod.carpeta}`);
        console.log(`   Título: ${prod.titulo.substring(0, 50)}...`);
        console.log(`   Precio: "${prod.precio}"`);
        console.log(`   Motivo: ${prod.motivo}`);
        console.log(`   URL: ${prod.url}`);
    }
    
    // Guardar reporte
    const reportePath = path.join(__dirname, 'productos-precio-error.json');
    fs.writeFileSync(reportePath, JSON.stringify(productosConError, null, 2));
    console.log(`\n📄 Reporte guardado en: productos-precio-error.json`);
}

console.log('\n' + '='.repeat(55) + '\n');
