/**
 * SCRIPT PARA ENCONTRAR PRODUCTOS CON PRECIO $0 EN TODO EL SISTEMA
 * 
 * Busca en:
 * 1. JSON scrapeados (productos_dropi, productos_mastershop)
 * 2. HTML generados (todas las categorías)
 * 3. Registro de productos procesados
 * 
 * USO: node find-zero-price-all.js
 */

const fs = require('fs');
const path = require('path');

// Carpetas de productos scrapeados
const CARPETAS_SCRAPING = ['productos_dropi', 'productos_mastershop'];

// Carpetas de categorías con HTML generados
const CARPETAS_CATEGORIAS = [
    'productos-higiene-perros',
    'productos-dentales-para-perros',
    'juguetes-para-perros',
    'camas-para-perros',
    'alimentos-para-perros',
    'entrenamiento-para-perros',
    'productos-paseo-perros',
    'accesorios-para-perros'
];

let erroresJSON = [];
let erroresHTML = [];

/**
 * Revisa un archivo producto_info.json
 */
function revisarJSON(jsonPath, carpetaProducto) {
    try {
        const data = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));
        
        const precio = data.precio || '';
        const titulo = data.titulo || 'Sin título';
        const url = data.url || '';
        
        // Detectar precio $0 o vacío
        if (!precio || precio.trim() === '' || precio === '$0' || precio.includes('$0')) {
            erroresJSON.push({
                tipo: 'JSON',
                carpeta: path.basename(carpetaProducto),
                titulo: titulo.substring(0, 50),
                precio,
                url,
                path: jsonPath
            });
            return true;
        }
        
        // Detectar si el precio extraído es muy bajo (menos de $1000)
        const precioNum = parseInt(precio.replace(/[^\d]/g, ''));
        if (precioNum < 1000) {
            erroresJSON.push({
                tipo: 'JSON',
                carpeta: path.basename(carpetaProducto),
                titulo: titulo.substring(0, 50),
                precio,
                motivo: 'Precio muy bajo (< $1000)',
                url,
                path: jsonPath
            });
            return true;
        }
        
        return false;
        
    } catch (e) {
        return false;
    }
}

/**
 * Revisa un archivo HTML de producto
 */
function revisarHTML(htmlPath) {
    try {
        const contenido = fs.readFileSync(htmlPath, 'utf-8');
        const nombreArchivo = path.basename(htmlPath);
        
        // Buscar precio en el HTML
        const matchPrecio = contenido.match(/\$[\d.,]+/g);
        
        if (!matchPrecio) {
            erroresHTML.push({
                tipo: 'HTML',
                archivo: nombreArchivo,
                motivo: 'Sin precio encontrado',
                path: htmlPath
            });
            return true;
        }
        
        // Buscar si hay $40.000 o $20.000 (precios típicos de error con $0 proveedor)
        // Fórmula: ($0 + $20,000) × 2 = $40,000
        if (contenido.includes('$40.000') || contenido.includes('$40,000')) {
            // Verificar si es un precio sospechoso
            const matchTitulo = contenido.match(/<h1>([^<]+)<\/h1>/);
            const titulo = matchTitulo ? matchTitulo[1] : nombreArchivo;
            
            erroresHTML.push({
                tipo: 'HTML',
                archivo: nombreArchivo,
                titulo: titulo.substring(0, 50),
                precio: '$40.000',
                motivo: 'Precio sospechoso ($0 proveedor × 2 + envío)',
                path: htmlPath
            });
            return true;
        }
        
        return false;
        
    } catch (e) {
        return false;
    }
}

/**
 * Procesa carpetas de scraping
 */
function procesarScraping() {
    console.log('\n📦 REVISANDO JSON SCRAPEADOS...');
    
    for (const carpeta of CARPETAS_SCRAPING) {
        const carpetaPath = path.join(__dirname, carpeta);
        
        if (!fs.existsSync(carpetaPath)) continue;
        
        const subcarpetas = fs.readdirSync(carpetaPath)
            .filter(item => fs.statSync(path.join(carpetaPath, item)).isDirectory());
        
        for (const subcarpeta of subcarpetas) {
            const jsonPath = path.join(carpetaPath, subcarpeta, 'producto_info.json');
            if (fs.existsSync(jsonPath)) {
                revisarJSON(jsonPath, path.join(carpetaPath, subcarpeta));
            }
        }
    }
    
    console.log(`   📊 Errores en JSON: ${erroresJSON.length}`);
}

/**
 * Procesa carpetas de categorías HTML
 */
function procesarHTML() {
    console.log('\n📄 REVISANDO HTML GENERADOS...');
    
    for (const carpeta of CARPETAS_CATEGORIAS) {
        const carpetaPath = path.join(__dirname, carpeta);
        
        if (!fs.existsSync(carpetaPath)) continue;
        
        const archivos = fs.readdirSync(carpetaPath)
            .filter(f => f.endsWith('.html'));
        
        for (const archivo of archivos) {
            revisarHTML(path.join(carpetaPath, archivo));
        }
    }
    
    console.log(`   📊 Errores en HTML: ${erroresHTML.length}`);
}

// Ejecutar
console.log('\n🔍 BUSCADOR DE PRODUCTOS CON PRECIO $0 O SOSPECHOSO');
console.log('='.repeat(60));

procesarScraping();
procesarHTML();

console.log('\n' + '='.repeat(60));

const totalErrores = erroresJSON.length + erroresHTML.length;

if (totalErrores === 0) {
    console.log('✅ No se encontraron productos con errores de precio');
} else {
    console.log(`❌ TOTAL PRODUCTOS CON ERRORES: ${totalErrores}`);
    console.log('='.repeat(60));
    
    if (erroresJSON.length > 0) {
        console.log('\n📦 ERRORES EN JSON SCRAPEADOS:');
        for (const err of erroresJSON) {
            console.log(`\n   📁 ${err.carpeta}`);
            console.log(`      Título: ${err.titulo}`);
            console.log(`      Precio: "${err.precio}"`);
            if (err.motivo) console.log(`      Motivo: ${err.motivo}`);
        }
    }
    
    if (erroresHTML.length > 0) {
        console.log('\n📄 ERRORES EN HTML GENERADOS:');
        for (const err of erroresHTML) {
            console.log(`\n   📁 ${err.archivo}`);
            if (err.titulo) console.log(`      Título: ${err.titulo}`);
            console.log(`      Precio: ${err.precio || 'N/A'}`);
            console.log(`      Motivo: ${err.motivo}`);
        }
    }
    
    // Guardar reporte
    const reporte = {
        fecha: new Date().toISOString(),
        totalErrores,
        erroresJSON,
        erroresHTML
    };
    
    const reportePath = path.join(__dirname, 'productos-precio-error-completo.json');
    fs.writeFileSync(reportePath, JSON.stringify(reporte, null, 2));
    console.log(`\n📄 Reporte guardado en: productos-precio-error-completo.json`);
}

console.log('\n' + '='.repeat(60) + '\n');
