/**
 * SCRIPT PARA CORREGIR PRODUCTOS CON PRECIO $40.000 INCORRECTO
 * 
 * Estos productos tienen $0 proveedor y quedaron con precio erróneo.
 * Este script los elimina del registro para que puedan ser reprocesados.
 * 
 * USO: node fix-wrong-prices.js
 */

const fs = require('fs');
const path = require('path');

// Productos con precio incorrecto (detectados por find-zero-price-all.js)
const PRODUCTOS_INCORRECTOS = [
    {
        html: 'juguetes-para-perros/juguete-doble-lazo-con-pelota-para-perro.html',
        carpeta: 'producto_017_juguete-doble-lazo-con-pelota-para-perro'
    },
    {
        html: 'juguetes-para-perros/juguete-para-perro-para-gato.html',
        carpeta: 'producto_002_juguete-para-gato'
    },
    {
        html: 'juguetes-para-perros/juguete-para-perro-resistente-jd57.html',
        carpeta: 'producto_013_juguete-resistente-jd57'
    },
    {
        html: 'juguetes-para-perros/juguete-pulpo-chirriante-para-perros.html',
        carpeta: 'producto_009_juguete-pulpo-chirriante-para-mascotas'
    }
];

// Archivo de registro
const REGISTRO_FILE = 'productos-procesados.json';

console.log('\n🔧 CORRECTOR DE PRODUCTOS CON PRECIO INCORRECTO');
console.log('='.repeat(55));
console.log('Productos detectados con $40.000 (precio erróneo)');
console.log('='.repeat(55));

let registro = {};
let htmlEliminados = 0;
let registroLimpiados = 0;

// Cargar registro
const registroPath = path.join(__dirname, REGISTRO_FILE);
if (fs.existsSync(registroPath)) {
    registro = JSON.parse(fs.readFileSync(registroPath, 'utf-8'));
    console.log(`\n📋 Registro cargado: ${Object.keys(registro).length} productos`);
}

for (const prod of PRODUCTOS_INCORRECTOS) {
    console.log(`\n📦 ${prod.html}`);
    
    // 1. Eliminar archivo HTML
    const htmlPath = path.join(__dirname, prod.html);
    if (fs.existsSync(htmlPath)) {
        fs.unlinkSync(htmlPath);
        htmlEliminados++;
        console.log(`   ✅ HTML eliminado`);
    } else {
        console.log(`   ⚠️  HTML no encontrado`);
    }
    
    // 2. Buscar y eliminar del registro
    for (const [id, data] of Object.entries(registro)) {
        if (data.archivo && data.archivo.includes(path.basename(prod.html, '.html'))) {
            delete registro[id];
            registroLimpiados++;
            console.log(`   ✅ Eliminado del registro (ID: ${id})`);
            break;
        }
    }
}

// Guardar registro actualizado
fs.writeFileSync(registroPath, JSON.stringify(registro, null, 2));

// También limpiar las tarjetas de la página de categoría
console.log('\n📄 Limpiando tarjetas de juguetes-para-perros.html...');

const categoriaPath = path.join(__dirname, 'juguetes-para-perros.html');
if (fs.existsSync(categoriaPath)) {
    let contenido = fs.readFileSync(categoriaPath, 'utf-8');
    let tarjetasEliminadas = 0;
    
    for (const prod of PRODUCTOS_INCORRECTOS) {
        const nombreArchivo = path.basename(prod.html, '.html');
        
        // Buscar y eliminar la tarjeta del producto
        // Patrón: <!-- Producto ID: XXX ... </article>
        const patronTarjeta = new RegExp(
            `<!-- Producto ID:[^>]*${nombreArchivo}[\\s\\S]*?<\\/article>\\s*`,
            'gi'
        );
        
        const antes = contenido.length;
        contenido = contenido.replace(patronTarjeta, '');
        
        if (contenido.length < antes) {
            tarjetasEliminadas++;
        }
    }
    
    // También buscar por href
    for (const prod of PRODUCTOS_INCORRECTOS) {
        const nombreArchivo = path.basename(prod.html, '.html');
        
        // Patrón alternativo: buscar article que contenga el href
        const patronHref = new RegExp(
            `<article[^>]*>[\\s\\S]*?href="[^"]*${nombreArchivo}\\.html"[\\s\\S]*?<\\/article>\\s*`,
            'gi'
        );
        
        contenido = contenido.replace(patronHref, '');
    }
    
    fs.writeFileSync(categoriaPath, contenido);
    console.log(`   ✅ Tarjetas eliminadas de la página de categoría`);
}

console.log('\n' + '='.repeat(55));
console.log('✨ CORRECCIÓN COMPLETADA');
console.log('='.repeat(55));
console.log(`🗑️  HTML eliminados: ${htmlEliminados}`);
console.log(`📋 Registros limpiados: ${registroLimpiados}`);
console.log(`📋 Total en registro: ${Object.keys(registro).length}`);
console.log('\n💡 Ahora puedes volver a ejecutar:');
console.log('   node procesar-productos-dropi.js');
console.log('   para reprocesar estos productos con el precio correcto.');
console.log('='.repeat(55) + '\n');
