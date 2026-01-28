/**
 * PROCESADOR AUTOMÁTICO DE PRODUCTOS (DROPI / MASTERSHOP)
 * Integra el sistema probado de generar-producto.js con lectura automática
 * 
 * CARACTERÍSTICAS:
 * - Soporta múltiples fuentes: Dropi y MasterShop
 * - Lee automáticamente carpetas de productos_dropi/ o productos_mastershop/
 * - No repite archivos (verifica si ya existe)
 * - No repite contenido (detecta duplicados por ID)
 * - Optimiza nombres para nicho de PERROS (no mascotas)
 * - Usa la lógica probada de generar-producto.js
 * - Genera páginas HTML + tarjetas para categorías
 * 
 * USO: node procesar-productos-dropi.js
 */

const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

// Configuración de fuentes
const FUENTES = {
    dropi: {
        nombre: 'Dropi',
        carpeta: 'productos_dropi',
        urlPattern: /product-details\/(\d+)/
    },
    mastershop: {
        nombre: 'MasterShop',
        carpeta: 'productos_mastershop',
        urlPattern: /products\/market\/(\d+)/
    }
};

// Configuración (igual que generar-producto.js)
const CONFIG = {
    sitio: 'productosparaperros.co',
    whatsapp: '573107851074',
    costoEnvio: 20000, // Costo de envío a sumar al precio sugerido
    openRouterApiKey: process.env.OPENROUTER_API_KEY || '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',
    carpetaProductos: 'productos_dropi', // Se actualiza según la fuente seleccionada
    registroProductos: 'productos-procesados.json',
    fuenteActual: 'dropi' // Se actualiza según la fuente seleccionada
};

// Mapeo de categorías (consolidadas - 9 categorías)
const CATEGORIAS = {
    'alimentos': { nombre: 'Alimentos', carpeta: 'alimentos-para-perros', archivo: 'alimentos-para-perros.html' },
    'higiene': { nombre: 'Higiene', carpeta: 'productos-higiene-perros', archivo: 'productos-higiene-perros.html' },
    'dentales': { nombre: 'Dentales', carpeta: 'productos-dentales-para-perros', archivo: 'productos-dentales-para-perros.html' },
    'juguetes': { nombre: 'Juguetes', carpeta: 'juguetes-para-perros', archivo: 'juguetes-para-perros.html' },
    'entrenamiento': { nombre: 'Entrenamiento', carpeta: 'entrenamiento-para-perros', archivo: 'entrenamiento-para-perros.html' },
    'camas': { nombre: 'Camas', carpeta: 'camas-para-perros', archivo: 'camas-para-perros.html' },
    'accesorios': { nombre: 'Accesorios', carpeta: 'accesorios-para-perros', archivo: 'accesorios-para-perros.html' }
};

// Pool de testimonios variados por categoría
const TESTIMONIOS = {
    juguetes: [
        { nombre: 'Carolina Mendoza', iniciales: 'CM', color: '#667eea', texto: 'Mi perro no suelta este juguete, le encanta. Ya no muerde los muebles.' },
        { nombre: 'Andrés García', iniciales: 'AG', color: '#f5576c', texto: 'Excelente calidad, muy resistente. Mi pastor alemán lo usa todos los días.' },
        { nombre: 'Valentina Ruiz', iniciales: 'VR', color: '#4facfe', texto: 'Llegó súper rápido y mi cachorro quedó feliz. Muy recomendado.' },
        { nombre: 'Diego Martínez', iniciales: 'DM', color: '#43e97b', texto: 'Perfecto para jugar en el parque. Mi perro se divierte mucho.' },
        { nombre: 'Sofía Castro', iniciales: 'SC', color: '#fa709a', texto: 'El mejor juguete que he comprado. Dura mucho más que otros.' },
        { nombre: 'Julián Herrera', iniciales: 'JH', color: '#a18cd1', texto: 'Mi beagle lo ama, juega horas con él. Muy buena compra.' }
    ],
    alimentos: [
        { nombre: 'Patricia López', iniciales: 'PL', color: '#667eea', texto: 'Mi perro come con más ganas desde que uso este producto. Excelente.' },
        { nombre: 'Roberto Sánchez', iniciales: 'RS', color: '#f5576c', texto: 'La calidad del alimento es muy buena, mi perro está más saludable.' },
        { nombre: 'Mónica Vargas', iniciales: 'MV', color: '#4facfe', texto: 'Muy práctico y fácil de usar. Mi perro come mejor ahora.' },
        { nombre: 'Carlos Jiménez', iniciales: 'CJ', color: '#43e97b', texto: 'Excelente producto, mi perro tiene más energía desde que lo usa.' },
        { nombre: 'Andrea Morales', iniciales: 'AM', color: '#fa709a', texto: 'Muy buena relación calidad-precio. Lo recomiendo totalmente.' },
        { nombre: 'Felipe Torres', iniciales: 'FT', color: '#a18cd1', texto: 'Mi veterinario lo recomendó y estoy muy satisfecho con los resultados.' }
    ],
    higiene: [
        { nombre: 'Lucía Fernández', iniciales: 'LF', color: '#667eea', texto: 'Mi perro quedó muy limpio y con un olor increíble. Lo recomiendo.' },
        { nombre: 'Sebastián Rojas', iniciales: 'SR', color: '#f5576c', texto: 'Excelente producto, el pelaje de mi perro está más suave y brillante.' },
        { nombre: 'Camila Ortiz', iniciales: 'CO', color: '#4facfe', texto: 'Fácil de usar y muy efectivo. Mi perro huele delicioso.' },
        { nombre: 'Nicolás Ramírez', iniciales: 'NR', color: '#43e97b', texto: 'Muy buena calidad, no irrita la piel de mi perro. Muy satisfecho.' },
        { nombre: 'Isabella Gómez', iniciales: 'IG', color: '#fa709a', texto: 'El mejor producto de higiene que he probado. Mi perro queda impecable.' },
        { nombre: 'Mateo Díaz', iniciales: 'MD', color: '#a18cd1', texto: 'Llegó rápido y bien empacado. El producto es tal cual como se describe.' }
    ],
    dentales: [
        { nombre: 'Gabriela Muñoz', iniciales: 'GM', color: '#667eea', texto: 'Los dientes de mi perro están más limpios. Muy buen producto.' },
        { nombre: 'Daniel Ospina', iniciales: 'DO', color: '#f5576c', texto: 'Mi perro ya no tiene mal aliento. Excelente inversión.' },
        { nombre: 'Natalia Ríos', iniciales: 'NR', color: '#4facfe', texto: 'Fácil de usar y a mi perro le gusta el sabor. Muy recomendado.' },
        { nombre: 'Alejandro Vega', iniciales: 'AV', color: '#43e97b', texto: 'El veterinario notó la mejora en los dientes de mi perro. Funciona.' },
        { nombre: 'Mariana Acosta', iniciales: 'MA', color: '#fa709a', texto: 'Producto de calidad, mi perro tiene una sonrisa más sana.' },
        { nombre: 'Esteban Cruz', iniciales: 'EC', color: '#a18cd1', texto: 'Muy efectivo para la higiene dental. Lo compraré de nuevo.' }
    ],
    camas: [
        { nombre: 'Fernanda Reyes', iniciales: 'FR', color: '#667eea', texto: 'Mi perro duerme mucho mejor ahora. La cama es muy cómoda.' },
        { nombre: 'Mauricio Parra', iniciales: 'MP', color: '#f5576c', texto: 'Excelente calidad, muy resistente y fácil de lavar.' },
        { nombre: 'Daniela Suárez', iniciales: 'DS', color: '#4facfe', texto: 'Mi perro la adoptó inmediatamente. Muy buena compra.' },
        { nombre: 'Jorge Quintero', iniciales: 'JQ', color: '#43e97b', texto: 'Perfecta para el tamaño de mi perro. Muy satisfecho.' },
        { nombre: 'Paula Henao', iniciales: 'PH', color: '#fa709a', texto: 'La cama es hermosa y mi perro la ama. Llegó muy rápido.' },
        { nombre: 'Ricardo Mejía', iniciales: 'RM', color: '#a18cd1', texto: 'Muy buena relación calidad-precio. Mi perro descansa mejor.' }
    ],
    paseo: [
        { nombre: 'Catalina Duque', iniciales: 'CD', color: '#667eea', texto: 'Perfecto para los paseos diarios. Mi perro va muy cómodo.' },
        { nombre: 'Gustavo Londoño', iniciales: 'GL', color: '#f5576c', texto: 'Muy resistente y de buena calidad. Lo uso todos los días.' },
        { nombre: 'Adriana Cárdenas', iniciales: 'AC', color: '#4facfe', texto: 'Excelente producto, muy fácil de poner y quitar.' },
        { nombre: 'Hernán Salazar', iniciales: 'HS', color: '#43e97b', texto: 'Mi perro se ve muy bien con este producto. Muy recomendado.' },
        { nombre: 'Lorena Zapata', iniciales: 'LZ', color: '#fa709a', texto: 'Los paseos son más seguros ahora. Muy buena compra.' },
        { nombre: 'Óscar Betancur', iniciales: 'OB', color: '#a18cd1', texto: 'Calidad premium a buen precio. Mi perro va muy cómodo.' }
    ],
    entrenamiento: [
        { nombre: 'Verónica Arango', iniciales: 'VA', color: '#667eea', texto: 'Mi perro aprendió muy rápido con este producto. Excelente.' },
        { nombre: 'Fabián Correa', iniciales: 'FC', color: '#f5576c', texto: 'Muy útil para el entrenamiento. Mi cachorro responde muy bien.' },
        { nombre: 'Sandra Molina', iniciales: 'SM', color: '#4facfe', texto: 'Funciona perfectamente. Mi perro está más obediente.' },
        { nombre: 'Iván Castaño', iniciales: 'IC', color: '#43e97b', texto: 'Excelente herramienta de entrenamiento. Muy recomendado.' },
        { nombre: 'Diana Giraldo', iniciales: 'DG', color: '#fa709a', texto: 'Mi perro aprendió trucos nuevos gracias a este producto.' },
        { nombre: 'Rodrigo Vélez', iniciales: 'RV', color: '#a18cd1', texto: 'Muy efectivo y fácil de usar. Mi perro responde muy bien.' }
    ],
    accesorios: [
        { nombre: 'Claudia Escobar', iniciales: 'CE', color: '#667eea', texto: 'Mi perro se ve hermoso con este accesorio. Muy buena calidad.' },
        { nombre: 'Jaime Aristizábal', iniciales: 'JA', color: '#f5576c', texto: 'Excelente producto, muy bien hecho y resistente.' },
        { nombre: 'Tatiana Bedoya', iniciales: 'TB', color: '#4facfe', texto: 'Llegó muy rápido y es tal cual como se ve en las fotos.' },
        { nombre: 'Sergio Ochoa', iniciales: 'SO', color: '#43e97b', texto: 'Mi perro se ve muy elegante. Muy satisfecho con la compra.' },
        { nombre: 'Marcela Jaramillo', iniciales: 'MJ', color: '#fa709a', texto: 'Hermoso accesorio, mi perro recibe muchos cumplidos.' },
        { nombre: 'Camilo Rendón', iniciales: 'CR', color: '#a18cd1', texto: 'Muy buena calidad y precio justo. Lo recomiendo.' }
    ]
};

// Función para obtener testimonios aleatorios según categoría
function obtenerTestimoniosAleatorios(categoria, cantidad = 3) {
    const pool = TESTIMONIOS[categoria] || TESTIMONIOS.accesorios;
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, cantidad);
}

// Registro de productos procesados
let productosRegistrados = {};

// Cargar registro de productos procesados
function cargarRegistro() {
    if (fs.existsSync(CONFIG.registroProductos)) {
        try {
            const data = fs.readFileSync(CONFIG.registroProductos, 'utf-8');
            productosRegistrados = JSON.parse(data);
            console.log(`📋 Registro cargado: ${Object.keys(productosRegistrados).length} productos procesados`);
        } catch (e) {
            console.log('⚠️ Error leyendo registro, creando nuevo');
            productosRegistrados = {};
        }
    } else {
        productosRegistrados = {};
    }
}

// Guardar registro
function guardarRegistro() {
    fs.writeFileSync(CONFIG.registroProductos, JSON.stringify(productosRegistrados, null, 2));
}

// Verificar si producto ya fue procesado
function yaFueProcesado(id, sku, slug) {
    // Verificar por ID
    if (productosRegistrados[id]) {
        return { existe: true, motivo: 'ID duplicado', archivo: productosRegistrados[id].archivo };
    }
    
    // Verificar por SKU
    for (const [key, prod] of Object.entries(productosRegistrados)) {
        if (prod.sku === sku) {
            return { existe: true, motivo: 'SKU duplicado', archivo: prod.archivo };
        }
    }
    
    // Verificar si el archivo HTML ya existe
    for (const cat of Object.values(CATEGORIAS)) {
        const archivoPath = path.join(__dirname, cat.carpeta, `${slug}.html`);
        if (fs.existsSync(archivoPath)) {
            return { existe: true, motivo: 'Archivo HTML ya existe', archivo: archivoPath };
        }
    }
    
    return { existe: false };
}

// Registrar producto procesado
function registrarProducto(id, sku, slug, categoria, archivo) {
    productosRegistrados[id] = {
        sku,
        slug,
        categoria,
        archivo,
        fechaProcesado: new Date().toISOString()
    };
    guardarRegistro();
}

// Optimizar nombre para nicho de perros
function optimizarNombreParaPerros(nombre) {
    if (!nombre) return '';
    
    let nombreOptimizado = nombre;
    
    // Reemplazar "mascota(s)" por "perro(s)"
    nombreOptimizado = nombreOptimizado.replace(/\bmascotas?\b/gi, (match) => {
        return match.toLowerCase().includes('mascotas') ? 'Perros' : 'Perro';
    });
    
    // Si no tiene "perro" en el nombre, agregarlo
    if (!/\bperro(s)?\b/i.test(nombreOptimizado)) {
        // Insertar "Para Perro" después de la primera palabra (generalmente el tipo de producto)
        const palabras = nombreOptimizado.split(' ');
        if (palabras.length > 0) {
            palabras.splice(1, 0, 'Para Perro');
            nombreOptimizado = palabras.join(' ');
        }
    }
    
    // Limpiar espacios múltiples
    nombreOptimizado = nombreOptimizado.replace(/\s+/g, ' ').trim();
    
    // Capitalizar correctamente
    nombreOptimizado = nombreOptimizado
        .split(' ')
        .map(palabra => {
            // Mantener unidades como "ml", "kg", etc. en minúscula
            if (/^(ml|kg|g|cm|mm|l)$/i.test(palabra)) {
                return palabra.toLowerCase();
            }
            // Capitalizar primera letra
            return palabra.charAt(0).toUpperCase() + palabra.slice(1).toLowerCase();
        })
        .join(' ');
    
    return nombreOptimizado;
}

// Limpiar descripción (quitar navegación, wallets, etc.)
function limpiarDescripcion(descripcion) {
    if (!descripcion) return '';
    
    // Reemplazar mascotas por perros
    let limpia = descripcion.replace(/\bmascotas?\b/gi, (match) => {
        return match.toLowerCase().includes('mascotas') ? 'perros' : 'perro';
    });
    
    // Eliminar líneas con navegación web y datos de Dropi
    const lineasBasura = [
        /todos los productos/i,
        /proveedor:/i,
        /tipo de producto:/i,
        /producto disponible en:/i,
        /enviar al cliente/i,
        /solicitar muestra/i,
        /ver informe/i,
        /calculadora de flete/i,
        /detalles.*garantías.*recursos/i,
        /políticas de garantía/i,
        /aspectos y condiciones/i,
        /creado con/i,
        /©/,
        /wallet/i,
        /metamask/i,
        /ethereum/i,
        /^sku:/i,
        /^id:\s*\d+/i,
        /precio del proveedor/i,
        /precio sugerido/i,
        /stock\s*\d+/i,
        /stock privado/i,
        /recursos adicionales/i,
        /^\$\s*[\d.,]+$/,
        /^bogota$/i,
        /^medellin$/i,
        /^cali$/i,
        /^simple$/i,
        /^garantías$/i,
        /^detalles$/i
    ];
    
    const lineas = limpia.split('\n')
        .filter(linea => {
            const lineaTrim = linea.trim();
            // Eliminar líneas vacías o muy cortas
            if (lineaTrim.length < 10) return false;
            // Eliminar líneas que coincidan con basura
            return !lineasBasura.some(regex => regex.test(lineaTrim));
        });
    
    limpia = lineas.join(' ').trim();
    
    // Eliminar patrones inline de datos de Dropi
    limpia = limpia.replace(/SKU:\s*[A-Z0-9]+/gi, '');
    limpia = limpia.replace(/ID:\s*\d+/gi, '');
    limpia = limpia.replace(/Stock\s*\d+\s*Stock\s*Privado:\s*\d+/gi, '');
    limpia = limpia.replace(/Precio del proveedor.*?Precio sugerido.*?\$\s*[\d.,]+/gi, '');
    limpia = limpia.replace(/\$\s*[\d.,]+\s*\$\s*[\d.,]+/g, '');
    limpia = limpia.replace(/\s+/g, ' ').trim();
    
    // Limitar longitud
    if (limpia.length > 500) {
        limpia = limpia.substring(0, 500).trim() + '...';
    }
    
    return limpia;
}

// Extraer precios del texto
function extraerPrecios(textoPrecio) {
    const precios = { proveedor: 0, sugerido: 0 };
    
    if (!textoPrecio) return precios;
    
    // Buscar todos los precios en formato $X.XXX o $XX.XXX
    const matches = textoPrecio.match(/\$\s*([\d.,]+)/g);
    
    if (matches && matches.length >= 2) {
        // Primer precio = proveedor, segundo = sugerido
        precios.proveedor = parseInt(matches[0].replace(/[$\s.,]/g, ''));
        precios.sugerido = parseInt(matches[1].replace(/[$\s.,]/g, ''));
    } else if (matches && matches.length === 1) {
        // Solo un precio, usar como sugerido
        precios.sugerido = parseInt(matches[0].replace(/[$\s.,]/g, ''));
    }
    
    return precios;
}

// Extraer ID de la URL según la fuente
function extraerIdProducto(url) {
    // Intentar con patrón de Dropi
    let match = url.match(/product-details\/(\d+)/);
    if (match) return match[1];
    
    // Intentar con patrón de MasterShop
    match = url.match(/products\/market\/(\d+)/);
    if (match) return match[1];
    
    // Intentar extraer de nombre de carpeta (producto_XXX_ID)
    match = url.match(/producto_\d+_(\d+)/);
    if (match) return match[1];
    
    return null;
}

// Llamar a la IA
async function generarConIA(prompt) {
    return new Promise((resolve, reject) => {
        const data = JSON.stringify({
            model: 'google/gemini-2.0-flash-lite-001',
            messages: [{ role: 'user', content: prompt }]
        });

        const options = {
            hostname: 'openrouter.ai',
            path: '/api/v1/chat/completions',
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${CONFIG.openRouterApiKey}`,
                'HTTP-Referer': `https://${CONFIG.sitio}`,
                'X-Title': 'Productos Para Perros'
            }
        };

        const req = https.request(options, (res) => {
            let body = '';
            res.on('data', chunk => body += chunk);
            res.on('end', () => {
                try {
                    const json = JSON.parse(body);
                    if (json.error) {
                        console.log(`   ❌ Error API: ${json.error.message || JSON.stringify(json.error)}`);
                        resolve(null);
                        return;
                    }
                    if (json.choices && json.choices[0]) {
                        resolve(json.choices[0].message.content);
                    } else {
                        console.log(`   ❌ Respuesta inesperada de API:`, JSON.stringify(json).substring(0, 200));
                        resolve(null);
                    }
                } catch (e) {
                    console.log(`   ❌ Error parseando respuesta: ${e.message}`);
                    resolve(null);
                }
            });
        });

        req.on('error', (e) => {
            console.log(`   ❌ Error de conexión: ${e.message}`);
            resolve(null);
        });
        req.write(data);
        req.end();
    });
}

// Detectar categoría con IA
async function detectarCategoria(nombreProducto, descripcion) {
    const prompt = `Analiza este producto para PERROS y determina su categoría principal.

PRODUCTO: ${nombreProducto}
DESCRIPCIÓN: ${descripcion.substring(0, 300)}

CATEGORÍAS DISPONIBLES:
- cepillos: Cepillos, peines, herramientas de aseo
- higiene: Productos de limpieza, champús, toallas
- camas: Camas, colchonetas, mantas para dormir
- juguetes: Juguetes, pelotas, mordedores
- paseo: Correas, arneses, collares, bozales
- salud: Medicamentos, suplementos, primeros auxilios
- alimentos: Comida, snacks, premios comestibles
- antipulgas: Productos contra pulgas y garrapatas
- dentales: Productos para higiene dental
- naturales: Productos naturales u orgánicos
- accesorios: Ropa, bandanas, accesorios varios
- entrenamiento: Productos para entrenar perros

Responde SOLO con la palabra clave de la categoría. No agregues explicaciones.`;

    const respuesta = await generarConIA(prompt);
    if (respuesta) {
        const categoria = respuesta.trim().toLowerCase();
        if (CATEGORIAS[categoria]) {
            return categoria;
        }
    }
    return null;
}

// Generar contenido enriquecido con IA
async function generarContenidoEnriquecido(producto, descripcionOriginal, categoriaNombre) {
    const prompt = `Eres un experto en SEO y copywriting para e-commerce de productos para PERROS en Colombia.

PRODUCTO: ${producto.nombre}
CATEGORÍA: ${categoriaNombre}
PRECIO: $${producto.precioVenta.toLocaleString()} COP

INFORMACIÓN DEL PROVEEDOR:
${descripcionOriginal}

GENERA contenido ENFOCADO EN PERROS (no mascotas genéricas):

1. DESCRIPCION: 150-200 palabras persuasivas con beneficios y palabras clave (perros, Colombia). NO menciones "envío gratis".
2. CARACTERISTICAS: 10 características/beneficios reales (una por línea, sin guiones)
3. BENEFICIOS: 4 beneficios clave explicados (formato: Título|Explicación breve)
4. MODO_USO: 4-5 pasos de cómo usar el producto específicamente
5. FAQ: 3 preguntas frecuentes MUY ESPECÍFICAS del producto (formato: Pregunta|Respuesta). Las preguntas deben ser sobre el producto en particular, NO genéricas sobre envíos o pagos.

FORMATO DE RESPUESTA EXACTO:
DESCRIPCION:
[Tu descripción aquí]

CARACTERISTICAS:
[Característica 1]
[Característica 2]
[Característica 3]
[Característica 4]
[Característica 5]
[Característica 6]
[Característica 7]
[Característica 8]
[Característica 9]
[Característica 10]

BENEFICIOS:
[Título beneficio 1]|[Explicación breve]
[Título beneficio 2]|[Explicación breve]
[Título beneficio 3]|[Explicación breve]
[Título beneficio 4]|[Explicación breve]

MODO_USO:
[Paso 1]
[Paso 2]
[Paso 3]
[Paso 4]

FAQ:
[Pregunta 1]|[Respuesta 1]
[Pregunta 2]|[Respuesta 2]
[Pregunta 3]|[Respuesta 3]`;

    const respuesta = await generarConIA(prompt);
    
    if (respuesta) {
        const descMatch = respuesta.match(/DESCRIPCION:\s*([\s\S]*?)(?=CARACTERISTICAS:|$)/i);
        const caracMatch = respuesta.match(/CARACTERISTICAS:\s*([\s\S]*?)(?=BENEFICIOS:|$)/i);
        const benefMatch = respuesta.match(/BENEFICIOS:\s*([\s\S]*?)(?=MODO_USO:|$)/i);
        const usoMatch = respuesta.match(/MODO_USO:\s*([\s\S]*?)(?=FAQ:|$)/i);
        const faqMatch = respuesta.match(/FAQ:\s*([\s\S]*?)$/i);
        
        let descripcion = descMatch ? descMatch[1].trim() : null;
        let caracteristicas = [];
        let beneficios = [];
        let modoUso = [];
        let faq = [];
        
        if (caracMatch) {
            caracteristicas = caracMatch[1].trim().split('\n')
                .map(c => c.trim())
                .filter(c => c.length > 10 && !c.startsWith('-') && !c.startsWith('*'))
                .slice(0, 10);
        }
        
        if (benefMatch) {
            beneficios = benefMatch[1].trim().split('\n')
                .map(b => {
                    const parts = b.split('|');
                    if (parts.length === 2) {
                        return { titulo: parts[0].trim(), texto: parts[1].trim() };
                    }
                    return null;
                })
                .filter(b => b !== null)
                .slice(0, 4);
        }
        
        if (usoMatch) {
            modoUso = usoMatch[1].trim().split('\n')
                .map(u => u.trim())
                .filter(u => u.length > 10)
                .slice(0, 5);
        }
        
        if (faqMatch) {
            faq = faqMatch[1].trim().split('\n')
                .map(f => {
                    const parts = f.split('|');
                    if (parts.length === 2) {
                        return { pregunta: parts[0].trim(), respuesta: parts[1].trim() };
                    }
                    return null;
                })
                .filter(f => f !== null)
                .slice(0, 3);
        }
        
        if (descripcion && caracteristicas.length > 0) {
            return { descripcion, caracteristicas, beneficios, modoUso, faq };
        }
    }
    
    return null;
}

// Generar slug
function generarSlug(nombre) {
    return nombre
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
}

// Generar tarjeta HTML
function generarTarjeta(producto) {
    const categoriaCarpeta = producto.categoriaCarpeta + '/';
    const imagenPrincipal = producto.imagenes[0] || '';
    
    return `
<!-- Producto ID: ${producto.id} | SKU: ${producto.sku} -->
<article class="product-card" data-id="${producto.id}" data-sku="${producto.sku}" data-product-id="${producto.id}">
    <button class="btn-favorite" title="Agregar a favoritos">
        <i data-lucide="heart"></i>
    </button>
    <span class="product-badge new">Nuevo</span>
    <a href="${categoriaCarpeta}${producto.slug}.html" class="product-image">
        <img src="${imagenPrincipal}" alt="${producto.nombre}" width="300" height="300" loading="lazy">
    </a>
    <div class="product-info">
        <span class="product-category">${producto.categoriaNombre}</span>
        <h3 class="product-title"><a href="${categoriaCarpeta}${producto.slug}.html">${producto.nombre}</a></h3>
        <div class="product-rating">
            <div class="stars">★★★★★</div>
            <span>(0)</span>
        </div>
        <div class="product-price">
            <span class="price-current">$${producto.precioVenta.toLocaleString('es-CO')}</span>
        </div>
        <button class="btn btn-primary btn-sm add-to-cart" data-id="${producto.id}">
            <i data-lucide="shopping-cart"></i> Agregar
        </button>
    </div>
</article>`;
}

// Generar página HTML completa
function generarPagina(producto) {
    const caracteristicasHTML = producto.caracteristicas.map(c => `                        <li>${c}</li>`).join('\n');
    const categoriaCarpeta = producto.categoriaCarpeta + '/';
    const categoriaArchivo = producto.categoriaArchivo;
    const imagenPrincipal = producto.imagenes[0] || '';
    
    // Generar HTML de beneficios
    let beneficiosHTML = '';
    if (producto.beneficios && producto.beneficios.length > 0) {
        beneficiosHTML = `
                <div class="product-benefits" style="margin: 40px 0; padding: 30px; background: #f8f9fa; border-radius: 12px;">
                    <h2 style="margin-bottom: 25px; color: #2c3e50;">¿Por Qué Elegir Este Producto?</h2>
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 20px;">
${producto.beneficios.map(b => `                        <div style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
                            <h3 style="color: #FF6B35; margin-bottom: 10px; font-size: 18px;">✓ ${b.titulo}</h3>
                            <p style="color: #666; line-height: 1.6;">${b.texto}</p>
                        </div>`).join('\n')}
                    </div>
                </div>`;
    }
    
    // Generar HTML de modo de uso
    let modoUsoHTML = '';
    if (producto.modoUso && producto.modoUso.length > 0) {
        modoUsoHTML = `
                <div class="product-usage" style="margin: 40px 0;">
                    <h2 style="margin-bottom: 20px; color: #2c3e50;">¿Cómo Usar Este Producto?</h2>
                    <ol style="list-style: none; counter-reset: step-counter; padding: 0;">
${producto.modoUso.map((paso, index) => `                        <li style="counter-increment: step-counter; margin-bottom: 15px; padding-left: 50px; position: relative;">
                            <span style="position: absolute; left: 0; top: 0; background: #FF6B35; color: white; width: 35px; height: 35px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold;">${index + 1}</span>
                            <span style="color: #555; line-height: 1.8;">${paso}</span>
                        </li>`).join('\n')}
                    </ol>
                </div>`;
    }
    
    // Generar HTML de FAQ
    let faqHTML = '';
    if (producto.faq && producto.faq.length > 0) {
        faqHTML = `
                <div class="product-faq" style="margin: 40px 0;">
                    <h2 style="margin-bottom: 25px; color: #2c3e50;">Preguntas Frecuentes</h2>
                    <div>
${producto.faq.map(item => `                        <details style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 15px; cursor: pointer;">
                            <summary style="font-weight: 600; color: #2c3e50; font-size: 16px; cursor: pointer;">❓ ${item.pregunta}</summary>
                            <p style="margin-top: 15px; color: #666; line-height: 1.7; padding-left: 25px;">${item.respuesta}</p>
                        </details>`).join('\n')}
                    </div>
                </div>`;
    }
    
    let galeriaHTML = '';
    if (producto.imagenes.length > 1) {
        galeriaHTML = `
                        <div class="gallery-thumbs">
${producto.imagenes.map((img, i) => `                            <img src="${img}" alt="${producto.nombre} ${i+1}" onclick="document.getElementById('mainImage').src=this.src" class="${i === 0 ? 'active' : ''}">`).join('\n')}
                        </div>`;
    }
    
    return `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${producto.nombre} | Comprar en Colombia - Productos Para Perros</title>
    <meta name="description" content="${producto.descripcion.substring(0, 155)}">
    <meta name="keywords" content="${producto.nombre.toLowerCase()}, ${producto.categoriaNombre.toLowerCase()} para perros, productos para perros Colombia">
    <meta name="robots" content="index, follow">
    <link rel="canonical" href="https://${CONFIG.sitio}/${categoriaCarpeta}${producto.slug}.html">
    
    <meta property="og:type" content="product">
    <meta property="og:title" content="${producto.nombre}">
    <meta property="og:description" content="${producto.descripcion.substring(0, 100)}">
    <meta property="og:image" content="${imagenPrincipal}">
    <meta property="product:price:amount" content="${producto.precioVenta}">
    <meta property="product:price:currency" content="COP">
    
    <link rel="icon" type="image/svg+xml" href="../assets/images/favicon.svg">
    <link rel="icon" type="image/png" href="../assets/images/favicon.png">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
    <script src="https://unpkg.com/lucide@latest"></script>
    <link rel="stylesheet" href="../css/styles.css">
    <link rel="stylesheet" href="../css/category.css">
    <link rel="stylesheet" href="../css/product.css">

    <script type="application/ld+json">
    {
        "@context": "https://schema.org",
        "@type": "Product",
        "name": "${producto.nombre}",
        "description": "${producto.descripcion.replace(/"/g, '\\"').substring(0, 200)}",
        "sku": "${producto.sku}",
        "image": "${imagenPrincipal}",
        "brand": {"@type": "Brand", "name": "Productos Para Perros"},
        "offers": {
            "@type": "Offer",
            "url": "https://${CONFIG.sitio}/${categoriaCarpeta}${producto.slug}.html",
            "priceCurrency": "COP",
            "price": "${producto.precioVenta}",
            "availability": "https://schema.org/${producto.stock > 0 ? 'InStock' : 'OutOfStock'}"
        }
    }
    </script>
</head>
<body>
    <header class="header-category">
        <div class="container">
            <a href="../index.html" class="logo"><img src="../assets/images/logo.svg" alt="Productos Para Perros" width="180" height="50"></a>
            <nav class="breadcrumb" aria-label="Breadcrumb">
                <ol>
                    <li><a href="../index.html">Inicio</a></li>
                    <li><a href="../${categoriaArchivo}">${producto.categoriaNombre}</a></li>
                    <li aria-current="page">${producto.nombre}</li>
                </ol>
            </nav>
            <a href="../${categoriaArchivo}" class="back-link"><i data-lucide="arrow-left"></i> Volver</a>
        </div>
    </header>

    <main>
        <section class="product-detail">
            <div class="container">
                <div class="product-grid">
                    <div class="product-gallery">
                        <div class="main-image">
                            <img src="${imagenPrincipal}" alt="${producto.nombre}" id="mainImage">
                        </div>${galeriaHTML}
                    </div>

                    <div class="product-info-detail">
                        <span class="product-category-badge">${producto.categoriaNombre}</span>
                        <h1>${producto.nombre}</h1>
                        
                        <div class="product-meta">
                            <span class="sku">SKU: ${producto.sku}</span>
                            <span class="stock ${producto.stock > 0 ? 'in-stock' : 'out-stock'}">
                                ${producto.stock > 0 ? '✓ ' + producto.stock + ' disponibles' : '✗ Agotado'}
                            </span>
                        </div>

                        <div class="product-rating-detail">
                            <div class="stars">★★★★★</div>
                            <span>(0 reseñas)</span>
                        </div>

                        <div class="product-price-detail">
                            <span class="price-current">$${producto.precioVenta.toLocaleString('es-CO')}</span>
                            <span class="price-old">$${producto.precioTachado.toLocaleString('es-CO')}</span>
                        </div>

                        <div class="product-description">
                            <p>${producto.descripcion}</p>
                        </div>

                        <div class="product-actions">
                            <div class="quantity-selector">
                                <button class="qty-btn minus">-</button>
                                <input type="number" value="1" min="1" max="${producto.stock}" id="quantity">
                                <button class="qty-btn plus">+</button>
                            </div>
                            <button class="btn btn-primary btn-lg add-to-cart-main" data-id="${producto.id}">
                                <i data-lucide="shopping-cart"></i> Agregar al Carrito
                            </button>
                        </div>

                        <a href="https://wa.me/${CONFIG.whatsapp}?text=Hola,%20me%20interesa:%20${encodeURIComponent(producto.nombre)}%20(ID:%20${producto.id})" class="btn btn-whatsapp btn-lg" target="_blank">
                            <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/></svg>
                            Comprar por WhatsApp
                        </a>

                        <div class="product-guarantees">
                            <div class="guarantee"><i data-lucide="truck"></i> Envío gratis +$100.000</div>
                            <div class="guarantee"><i data-lucide="shield-check"></i> Garantía 30 días</div>
                            <div class="guarantee"><i data-lucide="refresh-cw"></i> Devolución fácil</div>
                        </div>
                    </div>
                </div>

                <div class="product-features">
                    <h2>Características del Producto</h2>
                    <ul class="features-list">
${caracteristicasHTML}
                    </ul>
                </div>
${beneficiosHTML}
${modoUsoHTML}
${faqHTML}
            </div>
        </section>

        <section class="customer-reviews" style="background: #f8f9fa; padding: 60px 0;">
            <div class="container">
                <h2 style="text-align: center; margin-bottom: 40px; color: #2c3e50;">Lo Que Dicen Nuestros Clientes</h2>
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 25px; max-width: 1200px; margin: 0 auto;">
${producto.testimonios.map(t => `                    <div style="background: white; padding: 25px; border-radius: 12px; box-shadow: 0 2px 10px rgba(0,0,0,0.08);">
                        <div style="display: flex; align-items: center; margin-bottom: 15px;">
                            <div style="width: 50px; height: 50px; border-radius: 50%; background: linear-gradient(135deg, ${t.color} 0%, ${t.color}99 100%); display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; margin-right: 15px;">${t.iniciales}</div>
                            <div>
                                <div style="font-weight: 600; color: #2c3e50;">${t.nombre}</div>
                                <div style="color: #FFB800; font-size: 14px;">★★★★★</div>
                            </div>
                        </div>
                        <p style="color: #666; line-height: 1.7; font-style: italic;">"${t.texto}"</p>
                    </div>`).join('\n')}
                </div>
            </div>
        </section>

        <section class="how-to-buy" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 60px 0; color: white; text-align: center;">
            <div class="container">
                <h2 style="font-size: 32px; margin-bottom: 20px; color: white;">¿Cómo Adquirir Este Producto?</h2>
                <p style="font-size: 18px; margin-bottom: 40px; opacity: 0.95;">Es muy fácil, solo sigue estos pasos:</p>
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 30px; max-width: 1000px; margin: 0 auto 40px;">
                    <div style="background: rgba(255,255,255,0.1); padding: 30px; border-radius: 12px; backdrop-filter: blur(10px);">
                        <div style="font-size: 48px; margin-bottom: 15px;">1️⃣</div>
                        <h3 style="margin-bottom: 10px; color: white;">Contáctanos</h3>
                        <p style="opacity: 0.9;">Escríbenos por WhatsApp con el producto que deseas</p>
                    </div>
                    <div style="background: rgba(255,255,255,0.1); padding: 30px; border-radius: 12px; backdrop-filter: blur(10px);">
                        <div style="font-size: 48px; margin-bottom: 15px;">2️⃣</div>
                        <h3 style="margin-bottom: 10px; color: white;">Confirma tu Pedido</h3>
                        <p style="opacity: 0.9;">Te ayudamos con cualquier duda y confirmamos tu orden</p>
                    </div>
                    <div style="background: rgba(255,255,255,0.1); padding: 30px; border-radius: 12px; backdrop-filter: blur(10px);">
                        <div style="font-size: 48px; margin-bottom: 15px;">3️⃣</div>
                        <h3 style="margin-bottom: 10px; color: white;">Recibe en Casa</h3>
                        <p style="opacity: 0.9;">Te enviamos el producto directamente a tu puerta</p>
                    </div>
                </div>
                <a href="https://wa.me/${CONFIG.whatsapp}?text=Hola,%20quiero%20comprar:%20${encodeURIComponent(producto.nombre)}" style="background: white; color: #667eea; padding: 18px 40px; border-radius: 50px; text-decoration: none; font-weight: 700; font-size: 18px; display: inline-flex; align-items: center; gap: 12px; transition: transform 0.3s; box-shadow: 0 4px 15px rgba(0,0,0,0.2);">
                    <i data-lucide="shopping-bag"></i> Comprar Ahora por WhatsApp
                </a>
            </div>
        </section>
    </main>

    <footer class="footer-simple">
        <div class="container">
            <p>&copy; 2024 Productos Para Perros Colombia. Todos los derechos reservados.</p>
        </div>
    </footer>

    <a href="https://wa.me/${CONFIG.whatsapp}" class="whatsapp-btn" aria-label="Contactar por WhatsApp" target="_blank" rel="noopener">
        <svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
    </a>

    <script src="../js/main.js"></script>
    <script>
        lucide.createIcons();
        
        document.querySelector('.qty-btn.minus')?.addEventListener('click', () => {
            const input = document.getElementById('quantity');
            if (input.value > 1) input.value = parseInt(input.value) - 1;
        });
        document.querySelector('.qty-btn.plus')?.addEventListener('click', () => {
            const input = document.getElementById('quantity');
            if (parseInt(input.value) < parseInt(input.max)) input.value = parseInt(input.value) + 1;
        });
        document.querySelectorAll('.gallery-thumbs img').forEach(thumb => {
            thumb.addEventListener('click', function() {
                document.querySelectorAll('.gallery-thumbs img').forEach(t => t.classList.remove('active'));
                this.classList.add('active');
            });
        });
    </script>
</body>
</html>`;
}

// Insertar tarjeta en página de categoría
function insertarTarjetaEnCategoria(producto, tarjetaHTML) {
    const archivoCategoria = path.join(__dirname, producto.categoriaArchivo);
    
    if (!fs.existsSync(archivoCategoria)) {
        console.log(`   ⚠️ No existe archivo de categoría: ${producto.categoriaArchivo}`);
        return;
    }
    
    let contenidoCategoria = fs.readFileSync(archivoCategoria, 'utf-8');
    
    // Buscar la sección de products-grid
    const markerInicio = '<div class="products-grid">';
    const posicionGrid = contenidoCategoria.indexOf(markerInicio);
    
    if (posicionGrid === -1) {
        console.log(`   ⚠️ No se encontró products-grid en ${producto.categoriaArchivo}`);
        return;
    }
    
    // Insertar después del marker
    const posicionInsercion = posicionGrid + markerInicio.length;
    
    // Agregar comentario y tarjeta
    const comentario = `\n                    <!-- Producto ID: ${producto.id} | SKU: ${producto.sku} -->`;
    const tarjetaConSalto = comentario + '\n' + tarjetaHTML + '\n';
    
    contenidoCategoria = contenidoCategoria.slice(0, posicionInsercion) + 
                        tarjetaConSalto + 
                        contenidoCategoria.slice(posicionInsercion);
    
    // Guardar archivo actualizado
    fs.writeFileSync(archivoCategoria, contenidoCategoria);
    console.log(`   ✅ Tarjeta insertada en ${producto.categoriaArchivo}`);
}

// Procesar un producto
async function procesarProducto(carpetaProducto, categoriaManual = null) {
    const productoInfoPath = path.join(carpetaProducto, 'producto_info.json');
    
    if (!fs.existsSync(productoInfoPath)) {
        console.log(`   ⚠️ No existe producto_info.json`);
        return { exito: false, motivo: 'Sin producto_info.json' };
    }
    
    // Leer datos del scraper
    const datosScraper = JSON.parse(fs.readFileSync(productoInfoPath, 'utf-8'));
    
    // Extraer ID del producto (Dropi o MasterShop)
    let idDropi = extraerIdProducto(datosScraper.url);
    
    // Si no se pudo extraer de la URL, intentar del nombre de carpeta
    if (!idDropi) {
        const carpetaNombre = path.basename(carpetaProducto);
        const match = carpetaNombre.match(/producto_\d+_(\d+)/);
        if (match) idDropi = match[1];
    }
    
    if (!idDropi) {
        console.log(`   ⚠️ No se pudo extraer ID del producto`);
        return { exito: false, motivo: 'Sin ID de producto' };
    }
    
    // Optimizar nombre para perros
    const nombreOptimizado = optimizarNombreParaPerros(datosScraper.titulo);
    const slug = generarSlug(nombreOptimizado);
    const sku = datosScraper.sku || slug;
    
    // Verificar si ya fue procesado
    const verificacion = yaFueProcesado(idDropi, sku, slug);
    if (verificacion.existe) {
        console.log(`   ⏭️ YA PROCESADO: ${verificacion.motivo}`);
        console.log(`      Archivo: ${verificacion.archivo}`);
        return { exito: false, motivo: verificacion.motivo, yaExiste: true };
    }
    
    console.log(`   📝 Nombre optimizado: ${nombreOptimizado}`);
    
    // Extraer precios
    const precios = extraerPrecios(datosScraper.precio);
    
    // Si no hay precio proveedor pero sí sugerido, usar el sugerido como base
    // Esto pasa con productos variables donde solo se captura un precio
    let precioProveedor = precios.proveedor;
    if (precioProveedor === 0 && precios.sugerido > 0) {
        // Estimar precio proveedor como 50% del sugerido (margen típico)
        precioProveedor = Math.round(precios.sugerido * 0.5);
        console.log(`   ⚠️  Precio proveedor $0, estimando desde sugerido: $${precioProveedor.toLocaleString()}`);
    }
    
    // Si aún es 0, intentar extraer de la descripción (productos variables)
    if (precioProveedor === 0 && datosScraper.descripcion) {
        const preciosDesc = extraerPrecios(datosScraper.descripcion);
        if (preciosDesc.proveedor > 0) {
            precioProveedor = preciosDesc.proveedor;
            console.log(`   ⚠️  Precio extraído de descripción: $${precioProveedor.toLocaleString()}`);
        } else if (preciosDesc.sugerido > 0) {
            precioProveedor = Math.round(preciosDesc.sugerido * 0.5);
            console.log(`   ⚠️  Precio estimado de descripción: $${precioProveedor.toLocaleString()}`);
        }
    }
    
    // FÓRMULA: (Precio PROVEEDOR + $20,000 envío) × 2 = 50% ganancia
    const precioBase = precioProveedor + CONFIG.costoEnvio;
    const precioVenta = precioBase * 2;
    const precioTachado = Math.round(precioVenta * 1.25);
    
    // Limpiar descripción
    const descripcionLimpia = limpiarDescripcion(datosScraper.descripcion);
    
    // Filtrar imágenes: SOLO /products/, excluir /avatar/ y /brands/
    const imagenesFiltradas = (datosScraper.imagenes_urls || []).filter(url => {
        const urlLower = url.toLowerCase();
        // Debe contener /products/
        if (!urlLower.includes('/products/')) {
            return false;
        }
        // NO debe contener /avatar/ ni /brands/
        if (urlLower.includes('/avatar/') || urlLower.includes('/brands/')) {
            return false;
        }
        return true;
    });
    
    // Crear objeto producto
    const producto = {
        id: idDropi,
        nombre: nombreOptimizado,
        slug,
        sku,
        precioProveedor: precios.proveedor,
        precioSugerido: precios.sugerido,
        precioVenta,
        precioTachado,
        stock: 100,
        descripcion: descripcionLimpia,
        caracteristicas: [],
        imagenes: imagenesFiltradas
    };
    
    console.log(`   💰 Precio Proveedor: $${precios.proveedor.toLocaleString()} + $20,000 = $${precioBase.toLocaleString()} × 2 = $${precioVenta.toLocaleString()} (50% ganancia)`);
    console.log(`   🖼️ Imágenes (filtradas): ${producto.imagenes.length}`);
    
    // Usar categoría manual o detectar automáticamente
    let categoriaKey;
    
    if (categoriaManual) {
        // Usar categoría seleccionada manualmente
        categoriaKey = categoriaManual;
        console.log(`   ✅ Categoría: ${CATEGORIAS[categoriaKey].nombre} (Seleccionada manualmente)`);
    } else {
        // Fallback: detectar con IA (no debería llegar aquí)
        console.log(`   🤖 Detectando categoría con IA...`);
        categoriaKey = await detectarCategoria(producto.nombre, producto.descripcion);
        
        if (!categoriaKey) {
            console.log(`   ⚠️ No se pudo detectar categoría`);
            return { exito: false, motivo: 'Sin categoría detectada' };
        }
        
        console.log(`   ✅ Categoría: ${CATEGORIAS[categoriaKey].nombre} (Detectada por IA)`);
    }
    
    producto.categoriaKey = categoriaKey;
    producto.categoriaNombre = CATEGORIAS[categoriaKey].nombre;
    producto.categoriaCarpeta = CATEGORIAS[categoriaKey].carpeta;
    producto.categoriaArchivo = CATEGORIAS[categoriaKey].archivo;
    
    // Generar contenido enriquecido con IA
    console.log(`   🤖 Generando contenido enriquecido...`);
    const contenidoIA = await generarContenidoEnriquecido(producto, descripcionLimpia, producto.categoriaNombre);
    
    if (contenidoIA) {
        producto.descripcion = contenidoIA.descripcion;
        producto.caracteristicas = contenidoIA.caracteristicas;
        producto.beneficios = contenidoIA.beneficios || [];
        producto.modoUso = contenidoIA.modoUso || [];
        producto.faq = contenidoIA.faq || [];
        console.log(`   ✅ Contenido enriquecido generado (${producto.caracteristicas.length} características, ${producto.beneficios.length} beneficios, ${producto.faq.length} FAQ)`);
    } else {
        console.log(`   ⚠️ Usando contenido por defecto (IA no disponible)`);
        // Usar descripción limpia, no la cruda
        producto.descripcion = descripcionLimpia || `${producto.nombre} - Producto de alta calidad para tu perro. Diseñado para brindar comodidad y bienestar a tu mascota. Compra segura con envío a toda Colombia.`;
        producto.caracteristicas = [
            `${producto.nombre} de alta calidad`,
            `Ideal para el cuidado y bienestar de tu perro`,
            `Material resistente y duradero`,
            `Fácil de usar y limpiar`,
            `Diseño pensado para la comodidad de tu perro`,
            `Producto seguro para tu mascota`,
            `Envío a toda Colombia`,
            `Garantía de 30 días`,
            `Atención personalizada por WhatsApp`,
            `Compra 100% segura`
        ];
        producto.beneficios = [
            { titulo: 'Calidad Premium', texto: 'Fabricado con materiales de alta calidad para mayor durabilidad.' },
            { titulo: 'Seguro para tu Perro', texto: 'Diseñado pensando en la seguridad y comodidad de tu mascota.' },
            { titulo: 'Fácil de Usar', texto: 'Uso sencillo e intuitivo para ti y tu perro.' },
            { titulo: 'Envío Rápido', texto: 'Recibe tu pedido directamente en la puerta de tu casa.' }
        ];
        producto.modoUso = [];
        producto.faq = [];
    }
    
    // Agregar testimonios aleatorios según la categoría
    producto.testimonios = obtenerTestimoniosAleatorios(producto.categoriaKey, 3);
    
    // Crear carpeta de categoría si no existe
    const productDir = path.join(__dirname, producto.categoriaCarpeta);
    if (!fs.existsSync(productDir)) {
        fs.mkdirSync(productDir, { recursive: true });
    }
    
    // Generar y guardar página HTML
    const paginaHTML = generarPagina(producto);
    const paginaPath = path.join(productDir, `${producto.slug}.html`);
    fs.writeFileSync(paginaPath, paginaHTML);
    console.log(`   ✅ Página: ${producto.categoriaCarpeta}/${producto.slug}.html`);
    
    // Generar tarjeta
    const tarjetaHTML = generarTarjeta(producto);
    const tarjetaPath = path.join(carpetaProducto, 'tarjeta.html');
    fs.writeFileSync(tarjetaPath, tarjetaHTML);
    console.log(`   ✅ Tarjeta guardada en carpeta del producto`);
    
    // Insertar tarjeta en página de categoría
    insertarTarjetaEnCategoria(producto, tarjetaHTML);
    
    // Registrar producto procesado
    registrarProducto(idDropi, sku, slug, producto.categoriaKey, paginaPath);
    
    return { exito: true, producto };
}

// Función para preguntar al usuario
function preguntarUsuario(pregunta) {
    const readline = require('readline');
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });
    
    return new Promise((resolve) => {
        rl.question(pregunta, (respuesta) => {
            rl.close();
            resolve(respuesta);
        });
    });
}

// Función principal
async function main() {
    console.log('\n🐕 PROCESADOR AUTOMÁTICO DE PRODUCTOS');
    console.log('='.repeat(60));
    
    // PASO 1: SELECCIÓN DE FUENTE
    console.log(`\n📦 SELECCIONA LA FUENTE DE PRODUCTOS:\n`);
    console.log(`   1. Dropi (productos_dropi/)`);
    console.log(`   2. MasterShop (productos_mastershop/)`);
    
    const fuenteRespuesta = await preguntarUsuario('\n👉 Ingresa el número de la fuente: ');
    const fuenteNumero = parseInt(fuenteRespuesta);
    
    if (fuenteNumero === 2) {
        CONFIG.fuenteActual = 'mastershop';
        CONFIG.carpetaProductos = FUENTES.mastershop.carpeta;
        console.log(`\n✅ Fuente seleccionada: MasterShop`);
    } else {
        CONFIG.fuenteActual = 'dropi';
        CONFIG.carpetaProductos = FUENTES.dropi.carpeta;
        console.log(`\n✅ Fuente seleccionada: Dropi`);
    }
    
    console.log(`   Carpeta: ${CONFIG.carpetaProductos}/\n`);
    
    // Cargar registro
    cargarRegistro();
    
    // Leer carpetas de productos
    const carpetaProductos = path.join(__dirname, CONFIG.carpetaProductos);
    
    if (!fs.existsSync(carpetaProductos)) {
        console.log(`\n❌ No existe la carpeta: ${CONFIG.carpetaProductos}`);
        console.log(`   Ejecuta primero el scraper para descargar productos.`);
        return;
    }
    
    const carpetas = fs.readdirSync(carpetaProductos)
        .filter(item => {
            const fullPath = path.join(carpetaProductos, item);
            return fs.statSync(fullPath).isDirectory();
        });
    
    console.log(`📁 Carpetas encontradas: ${carpetas.length}`);
    
    if (carpetas.length === 0) {
        console.log(`\n⚠️ No hay carpetas de productos para procesar`);
        return;
    }
    
    // PASO 2: SELECCIÓN DE CATEGORÍA
    console.log(`\n${'='.repeat(60)}`);
    console.log(`📋 SELECCIONA LA CATEGORÍA PARA TODOS LOS PRODUCTOS`);
    console.log(`${'='.repeat(60)}\n`);
    
    const categoriasKeys = Object.keys(CATEGORIAS);
    categoriasKeys.forEach((key, index) => {
        console.log(`   ${index + 1}. ${CATEGORIAS[key].nombre}`);
    });
    
    const categoriaRespuesta = await preguntarUsuario('\n👉 Ingresa el número de la categoría: ');
    const categoriaNumero = parseInt(categoriaRespuesta);
    
    let categoriaSeleccionada;
    if (categoriaNumero >= 1 && categoriaNumero <= categoriasKeys.length) {
        categoriaSeleccionada = categoriasKeys[categoriaNumero - 1];
    } else {
        console.log('\n❌ Número inválido. Usando categoría por defecto: higiene');
        categoriaSeleccionada = 'higiene';
    }
    
    console.log(`\n✅ Categoría seleccionada: ${CATEGORIAS[categoriaSeleccionada].nombre}`);
    console.log(`   Todos los productos se procesarán en esta categoría.\n`);
    
    // Procesar cada carpeta
    let procesados = 0;
    let omitidos = 0;
    let errores = 0;
    
    for (let i = 0; i < carpetas.length; i++) {
        const carpeta = carpetas[i];
        const carpetaPath = path.join(carpetaProductos, carpeta);
        
        console.log(`\n${'─'.repeat(60)}`);
        console.log(`📦 [${i + 1}/${carpetas.length}] ${carpeta}`);
        
        try {
            const resultado = await procesarProducto(carpetaPath, categoriaSeleccionada);
            
            if (resultado.exito) {
                procesados++;
                console.log(`   ✅ PROCESADO EXITOSAMENTE`);
            } else if (resultado.yaExiste) {
                omitidos++;
            } else {
                errores++;
                console.log(`   ❌ Error: ${resultado.motivo}`);
            }
            
            // Pausa entre productos para no saturar la API
            if (i < carpetas.length - 1) {
                await new Promise(resolve => setTimeout(resolve, 2000));
            }
            
        } catch (error) {
            errores++;
            console.log(`   ❌ Error: ${error.message}`);
        }
    }
    
    // Actualizar conteo de productos en páginas de categoría
    if (procesados > 0) {
        actualizarConteoPaginas();
    }
    
    // Resumen final
    console.log(`\n${'='.repeat(60)}`);
    console.log(`✨ PROCESAMIENTO COMPLETADO`);
    console.log(`${'='.repeat(60)}`);
    console.log(`✅ Procesados: ${procesados}`);
    console.log(`⏭️ Omitidos (ya existían): ${omitidos}`);
    console.log(`❌ Errores: ${errores}`);
    console.log(`📋 Total en registro: ${Object.keys(productosRegistrados).length}`);
    console.log(`${'='.repeat(60)}\n`);
}

/**
 * Actualiza el conteo de productos en todas las páginas de categoría
 */
function actualizarConteoPaginas() {
    console.log(`\n📊 Actualizando conteo de productos en páginas...`);
    
    const paginas = Object.values(CATEGORIAS).map(cat => cat.archivo);
    
    for (const pagina of paginas) {
        if (!pagina) continue;
        
        const paginaPath = path.join(__dirname, pagina);
        
        if (!fs.existsSync(paginaPath)) continue;
        
        let contenido = fs.readFileSync(paginaPath, 'utf-8');
        
        // Contar tarjetas de producto
        const matches = contenido.match(/<article\s+class="product-card"/g);
        const total = matches ? matches.length : 0;
        
        // Actualizar hero stats
        contenido = contenido.replace(
            /<div class="stat"><strong>\d+<\/strong><span>Productos<\/span><\/div>/g,
            `<div class="stat"><strong>${total}</strong><span>Productos</span></div>`
        );
        
        // Actualizar filter results
        contenido = contenido.replace(
            /Mostrando <strong>\d+<\/strong> productos/g,
            `Mostrando <strong>${total}</strong> productos`
        );
        
        fs.writeFileSync(paginaPath, contenido, 'utf-8');
    }
    
    console.log(`   ✅ Conteos actualizados en todas las categorías`);
}

main().catch(console.error);
