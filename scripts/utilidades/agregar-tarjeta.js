/**
 * Script para agregar tarjetas de productos a páginas de categoría
 * 
 * USO: node agregar-tarjeta.js [categoria]
 * 
 * Categorías disponibles:
 *   - cepillos (cepillos-para-perros.html)
 *   - higiene (productos-higiene-perros.html)
 *   - comederos (comederos-para-perros.html)
 *   - camas (camas-para-perros.html)
 *   - juguetes (juguetes-para-perros.html)
 *   - correas (correas-para-perros.html)
 *   - ropa (ropa-para-perros.html)
 *   - salud (salud-perros.html)
 * 
 * Ejemplo: node agregar-tarjeta.js cepillos
 */

const fs = require('fs');
const path = require('path');

// Mapeo de categorías a archivos
const CATEGORIAS = {
    'cepillos': 'cepillos-para-perros.html',
    'higiene': 'productos-higiene-perros.html',
    'camas': 'camas-para-perros.html',
    'juguetes': 'juguetes-para-perros.html',
    'paseo': 'productos-paseo-perros.html',
    'salud': 'productos-salud-perros.html',
    'alimentos': 'alimentos-para-perros.html',
    'antipulgas': 'productos-antipulgas-para-perros.html',
    'dentales': 'productos-dentales-para-perros.html',
    'naturales': 'productos-naturales-para-perros.html',
    'accesorios': 'accesorios-para-perros.html',
    'entrenamiento': 'entrenamiento-para-perros.html'
};

function mostrarAyuda() {
    console.log(`
🐕 AGREGAR TARJETA A CATEGORÍA
==============================

USO: node agregar-tarjeta.js [categoria]

CATEGORÍAS DISPONIBLES:
  cepillos      → cepillos-para-perros.html
  higiene       → productos-higiene-perros.html
  camas         → camas-para-perros.html
  juguetes      → juguetes-para-perros.html
  paseo         → productos-paseo-perros.html
  salud         → productos-salud-perros.html
  alimentos     → alimentos-para-perros.html
  antipulgas    → productos-antipulgas-para-perros.html
  dentales      → productos-dentales-para-perros.html
  naturales     → productos-naturales-para-perros.html
  accesorios    → accesorios-para-perros.html
  entrenamiento → entrenamiento-para-perros.html

EJEMPLO:
  node agregar-tarjeta.js camas

REQUISITO:
  Debe existir el archivo 'tarjeta-generada.html'
  (se crea con: node generar-producto.js)
`);
}

function leerTarjeta() {
    const tarjetaPath = path.join(__dirname, 'tarjeta-generada.html');
    
    if (!fs.existsSync(tarjetaPath)) {
        console.error('❌ Error: No existe tarjeta-generada.html');
        console.log('   Primero ejecuta: node generar-producto.js');
        process.exit(1);
    }
    
    return fs.readFileSync(tarjetaPath, 'utf-8').trim();
}

function extraerIdProducto(tarjeta) {
    const match = tarjeta.match(/data-id="(\d+)"/);
    return match ? match[1] : null;
}

function agregarTarjeta(categoria) {
    const archivo = CATEGORIAS[categoria];
    
    if (!archivo) {
        console.error(`❌ Error: Categoría '${categoria}' no válida`);
        console.log('   Categorías válidas:', Object.keys(CATEGORIAS).join(', '));
        process.exit(1);
    }
    
    const archivoPath = path.join(__dirname, archivo);
    
    if (!fs.existsSync(archivoPath)) {
        console.error(`❌ Error: No existe el archivo ${archivo}`);
        process.exit(1);
    }
    
    // Leer tarjeta
    const tarjeta = leerTarjeta();
    const idProducto = extraerIdProducto(tarjeta);
    
    console.log(`\n🐕 AGREGAR TARJETA A CATEGORÍA`);
    console.log('='.repeat(40));
    console.log(`📄 Archivo: ${archivo}`);
    console.log(`🆔 Producto ID: ${idProducto}`);
    
    // Leer archivo de categoría
    let contenido = fs.readFileSync(archivoPath, 'utf-8');
    
    // Verificar si el producto ya existe
    if (idProducto && contenido.includes(`data-id="${idProducto}"`)) {
        console.log(`\n⚠️ El producto ID ${idProducto} ya existe en ${archivo}`);
        console.log('   No se agregó para evitar duplicados.');
        return;
    }
    
    // Buscar la apertura del products-grid e insertar la tarjeta AL PRINCIPIO
    const patronGrid = /(<div class="products-grid">\s*\n)/;
    
    if (patronGrid.test(contenido)) {
        contenido = contenido.replace(patronGrid, (match, gridOpen) => {
            return gridOpen + '                    ' + tarjeta + '\n\n';
        });
    } else {
        console.error('❌ Error: No se encontró el grid de productos');
        console.log('   Verifica la estructura del archivo HTML');
        process.exit(1);
    }
    
    // Guardar archivo
    fs.writeFileSync(archivoPath, contenido);
    
    console.log(`\n✅ Tarjeta agregada exitosamente a ${archivo}`);
    console.log(`\n🎉 ¡LISTO!`);
}

// Main
const args = process.argv.slice(2);

if (args.length === 0 || args[0] === '--help' || args[0] === '-h') {
    mostrarAyuda();
    process.exit(0);
}

const categoria = args[0].toLowerCase();
agregarTarjeta(categoria);
