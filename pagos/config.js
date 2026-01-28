/**
 * CONFIGURACIÓN DE EPAYCO
 * Credenciales y configuración para la pasarela de pagos
 * 
 * IMPORTANTE: 
 * - test: true = Modo pruebas (no cobra dinero real)
 * - test: false = Modo producción (cobra dinero real)
 */

// Detectar si estamos en localhost o en producción
const isLocalhost = window.location.hostname === 'localhost' || 
                    window.location.hostname === '127.0.0.1' ||
                    window.location.hostname.includes('192.168');

// Base URL según el entorno
const BASE_URL = isLocalhost 
    ? `${window.location.protocol}//${window.location.host}`
    : 'https://productosparaperros.co';

const EPAYCO_CONFIG = {
    // Credenciales de ePayco
    publicKey: '972cbeeb557265449ca3836b9b408b63',
    
    // Configuración del checkout
    // IMPORTANTE: Cambiar a false cuando vayas a producción real
    test: true,
    
    // URLs de respuesta (se ajustan automáticamente según el entorno)
    responseUrl: `${BASE_URL}/pagos/respuesta.html`,
    confirmationUrl: `${BASE_URL}/pagos/confirmacion.html`,
    
    // Configuración del negocio
    name: 'Productos Para Perros',
    description: 'Compra en Productos Para Perros Colombia',
    currency: 'COP',
    country: 'CO',
    lang: 'es',
    
    // Configuración de envío
    shippingCost: 15000, // Costo de envío estándar en COP
    freeShippingMinimum: 100000, // Envío gratis desde este monto
    
    // Impuestos (si aplica)
    tax: 0,
    taxBase: 0,
    
    // WhatsApp para soporte
    whatsapp: '573107851074',
    
    // Email para notificaciones
    notificationEmail: 'zannesu38@gmail.com'
};

// Log para debugging (solo en desarrollo)
if (isLocalhost) {
    console.log('🔧 ePayco Config:', {
        mode: EPAYCO_CONFIG.test ? 'TEST' : 'PRODUCCIÓN',
        responseUrl: EPAYCO_CONFIG.responseUrl,
        confirmationUrl: EPAYCO_CONFIG.confirmationUrl
    });
}

// Exportar para uso en otros módulos
if (typeof module !== 'undefined' && module.exports) {
    module.exports = EPAYCO_CONFIG;
}
