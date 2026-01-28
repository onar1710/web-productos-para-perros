const fs = require('fs');
const path = require('path');

// Archivos de categorías a actualizar
const archivos = [
    'productos-higiene-perros.html',
    'entrenamiento-para-perros.html',
    'camas-para-perros.html',
    'accesorios-para-perros.html',
    'productos-dentales-para-perros.html',
    'juguetes-para-perros.html',
    'alimentos-para-perros.html'
];

const baseDir = __dirname;

console.log('\n🔧 AGREGANDO FILTROS A PÁGINAS DE CATEGORÍAS');
console.log('='.repeat(60));

archivos.forEach(archivo => {
    const filePath = path.join(baseDir, archivo);
    
    if (!fs.existsSync(filePath)) {
        console.log(`⚠️ No existe: ${archivo}`);
        return;
    }
    
    let html = fs.readFileSync(filePath, 'utf8');
    
    // Verificar si ya tiene filters.js
    if (html.includes('js/filters.js')) {
        console.log(`✓ Ya tiene filtros: ${archivo}`);
        return;
    }
    
    // Agregar filters.js antes de lucide.createIcons()
    html = html.replace(
        '<script>lucide.createIcons();</script>',
        '<script src="js/filters.js"></script>\n    <script>lucide.createIcons();</script>'
    );
    
    // Actualizar el select de ordenamiento para que tenga id
    html = html.replace(
        /<select><option>Más vendidos<\/option><option>Precio: menor a mayor<\/option><option>Precio: mayor a menor<\/option><\/select>/g,
        '<select id="sort-filter"><option>Más vendidos</option><option>Precio: menor a mayor</option><option>Precio: mayor a menor</option></select>'
    );
    
    // Actualizar el select de tipo para que tenga id
    html = html.replace(
        /<div class="filter-group"><label>Tipo:<\/label><select>/g,
        '<div class="filter-group"><label>Tipo:</label><select id="type-filter">'
    );
    
    // Actualizar el contador de productos para que tenga id
    html = html.replace(
        /<div class="results-count"><span>Mostrando <strong>(\d+)<\/strong> productos<\/span><\/div>/g,
        '<div class="results-count"><span>Mostrando <strong id="product-count">$1</strong> productos</span></div>'
    );
    
    fs.writeFileSync(filePath, html, 'utf8');
    console.log(`✅ Actualizado: ${archivo}`);
});

console.log('\n' + '='.repeat(60));
console.log('✅ Proceso completado');
