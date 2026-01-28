/**
 * SCRIPT PARA ELIMINAR LA ÚLTIMA IMAGEN DE LA GALERÍA (MASTERSHOP)
 * 
 * - Detecta automáticamente productos de MasterShop (cdn.bemaster.com)
 * - Elimina la última imagen del gallery-thumbs
 * - Guarda registro de archivos ya procesados para no repetir
 * - Funciona con cualquier categoría
 * 
 * USO: node remove-last-image.js [carpeta]
 * Ejemplo: node remove-last-image.js productos-higiene-perros
 */

const fs = require('fs');
const path = require('path');
const readline = require('readline');

// Archivo de registro para no procesar dos veces
const REGISTRO_FILE = 'imagenes-eliminadas-registro.json';

// Categorías disponibles
const CATEGORIAS = [
    'productos-higiene-perros',
    'productos-dentales-para-perros',
    'juguetes-para-perros',
    'camas-para-perros',
    'alimentos-para-perros',
    'entrenamiento-para-perros',
    'productos-paseo-perros',
    'accesorios-para-perros'
];

let registro = {};
let archivosModificados = 0;
let archivosOmitidos = 0;
let imagenesEliminadas = 0;

/**
 * Cargar registro de archivos ya procesados
 */
function cargarRegistro() {
    const registroPath = path.join(__dirname, REGISTRO_FILE);
    if (fs.existsSync(registroPath)) {
        try {
            registro = JSON.parse(fs.readFileSync(registroPath, 'utf-8'));
            console.log(`📋 Registro cargado: ${Object.keys(registro).length} archivos ya procesados`);
        } catch (e) {
            registro = {};
        }
    }
}

/**
 * Guardar registro
 */
function guardarRegistro() {
    const registroPath = path.join(__dirname, REGISTRO_FILE);
    fs.writeFileSync(registroPath, JSON.stringify(registro, null, 2));
}

/**
 * Verifica si un archivo es de MasterShop (tiene imágenes de cdn.bemaster.com)
 */
function esMasterShop(contenido) {
    return contenido.includes('cdn.bemaster.com') && contenido.includes('productImage');
}

/**
 * Verifica si el archivo ya fue procesado
 */
function yaFueProcesado(filePath) {
    return registro[filePath] === true;
}

/**
 * Elimina la última imagen del gallery-thumbs
 */
function eliminarUltimaImagen(filePath) {
    if (!fs.existsSync(filePath)) {
        return { modificado: false, eliminadas: 0, motivo: 'no existe' };
    }
    
    // Verificar si ya fue procesado
    if (yaFueProcesado(filePath)) {
        return { modificado: false, eliminadas: 0, motivo: 'ya procesado' };
    }
    
    let contenido = fs.readFileSync(filePath, 'utf-8');
    
    // Verificar si es de MasterShop
    if (!esMasterShop(contenido)) {
        return { modificado: false, eliminadas: 0, motivo: 'no es MasterShop' };
    }
    
    let contenidoOriginal = contenido;
    let eliminadas = 0;
    
    // Buscar el bloque gallery-thumbs y eliminar la última imagen
    const patronGallery = /(<div class="gallery-thumbs">[\s\S]*?)(<img[^>]+>)\s*\n?\s*(<\/div>)/gi;
    
    contenido = contenido.replace(patronGallery, (match, inicio, ultimaImg, cierre) => {
        const imagenes = inicio.match(/<img[^>]+>/g) || [];
        
        if (imagenes.length >= 1) {
            eliminadas++;
            return inicio + cierre;
        }
        
        return match;
    });
    
    if (contenido !== contenidoOriginal) {
        fs.writeFileSync(filePath, contenido, 'utf-8');
        // Registrar como procesado
        registro[filePath] = true;
        guardarRegistro();
        return { modificado: true, eliminadas };
    }
    
    return { modificado: false, eliminadas: 0, motivo: 'sin gallery-thumbs' };
}

/**
 * Procesa una carpeta de categoría
 */
function procesarCarpeta(carpeta) {
    const carpetaPath = path.join(__dirname, carpeta);
    
    if (!fs.existsSync(carpetaPath)) {
        console.log(`\n⚠️  Carpeta no existe: ${carpeta}`);
        return;
    }
    
    console.log(`\n📁 Procesando: ${carpeta}/`);
    
    const archivos = fs.readdirSync(carpetaPath)
        .filter(f => f.endsWith('.html'));
    
    for (const archivo of archivos) {
        const filePath = path.join(carpetaPath, archivo);
        const resultado = eliminarUltimaImagen(filePath);
        
        if (resultado.modificado) {
            archivosModificados++;
            imagenesEliminadas += resultado.eliminadas;
            console.log(`   ✅ ${archivo} - Última imagen eliminada`);
        } else if (resultado.motivo === 'ya procesado') {
            archivosOmitidos++;
            // No mostrar mensaje para no saturar
        } else if (resultado.motivo === 'no es MasterShop') {
            // Silencioso - no es de MasterShop
        }
    }
}

/**
 * Menú interactivo
 */
async function mostrarMenu() {
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });
    
    return new Promise((resolve) => {
        console.log('\n📂 SELECCIONA LA CATEGORÍA A PROCESAR:\n');
        CATEGORIAS.forEach((cat, i) => {
            console.log(`   ${i + 1}. ${cat}`);
        });
        console.log(`   ${CATEGORIAS.length + 1}. TODAS las categorías`);
        
        rl.question('\n👉 Ingresa el número: ', (respuesta) => {
            rl.close();
            const num = parseInt(respuesta);
            
            if (num === CATEGORIAS.length + 1) {
                resolve('todas');
            } else if (num >= 1 && num <= CATEGORIAS.length) {
                resolve(CATEGORIAS[num - 1]);
            } else {
                console.log('❌ Opción inválida');
                resolve(null);
            }
        });
    });
}

// Ejecutar
async function main() {
    console.log('\n🗑️  ELIMINADOR DE ÚLTIMA IMAGEN (MASTERSHOP)');
    console.log('='.repeat(50));
    console.log('Solo procesa productos de MasterShop (cdn.bemaster.com)');
    console.log('No repite archivos ya procesados anteriormente');
    console.log('='.repeat(50));
    
    cargarRegistro();
    
    // Verificar si se pasó carpeta como argumento
    const argCarpeta = process.argv[2];
    
    let carpetaSeleccionada;
    
    if (argCarpeta) {
        carpetaSeleccionada = argCarpeta;
    } else {
        carpetaSeleccionada = await mostrarMenu();
    }
    
    if (!carpetaSeleccionada) {
        return;
    }
    
    if (carpetaSeleccionada === 'todas') {
        for (const cat of CATEGORIAS) {
            procesarCarpeta(cat);
        }
    } else {
        procesarCarpeta(carpetaSeleccionada);
    }
    
    console.log('\n' + '='.repeat(50));
    console.log('✨ PROCESO COMPLETADO');
    console.log('='.repeat(50));
    console.log(`📄 Archivos modificados: ${archivosModificados}`);
    console.log(`⏭️  Archivos omitidos (ya procesados): ${archivosOmitidos}`);
    console.log(`🖼️  Imágenes eliminadas: ${imagenesEliminadas}`);
    console.log(`📋 Total en registro: ${Object.keys(registro).length}`);
    console.log('='.repeat(50) + '\n');
}

main().catch(console.error);
