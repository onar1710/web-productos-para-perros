from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
import undetected_chromedriver as uc
import json
import os
import time
import random
import pickle
from datetime import datetime
import re

# ============================================
# CONFIGURACIÓN DE FUENTES
# ============================================

FUENTES = {
    'dropi': {
        'nombre': 'Dropi',
        'url_base': 'https://app.dropi.co',
        'login_url': 'https://app.dropi.co/auth/login',
        'dashboard_url': 'https://app.dropi.co/dashboard',
        'url_pattern': r'dropi\.co/dashboard/product-details/(\d+)/(.+)',
        'cookies_file': 'dropi_cookies.pkl'
    },
    'mastershop': {
        'nombre': 'MasterShop',
        'url_base': 'https://app.mastershop.com',
        'login_url': 'https://app.mastershop.com/products/market',
        'dashboard_url': 'https://app.mastershop.com/products/market',
        'url_pattern': r'mastershop\.com/products/market/(\d+)',
        'cookies_file': 'mastershop_cookies.pkl'
    }
}

class ProductScraper:
    def __init__(self, output_folder="productos_scraper", fuente='dropi', cookies_file=None):
        self.output_folder = output_folder
        self.fuente = fuente
        if cookies_file:
            self.cookies_file = cookies_file
        else:
            self.cookies_file = FUENTES[fuente]['cookies_file']
        self.create_folders()
        self.driver = None
        
    def create_folders(self):
        if not os.path.exists(self.output_folder):
            os.makedirs(self.output_folder)
    
    def setup_driver(self):
        """Configura Chrome con tu perfil real de Google para mantener sesiones"""
        print("🌐 Iniciando navegador Chrome separado para scraping...")
        print("✅ Mantén tus navegadores abiertos, este no interfiere")
        fuente_config = FUENTES.get(self.fuente)
        
        try:
            # Usar undetected-chromedriver con tu perfil real de Chrome
            options = uc.ChromeOptions()
            options.add_argument('--no-sandbox')
            options.add_argument('--disable-dev-shm-usage')
            options.add_argument('--window-size=1920,1080')
            
            # Usar perfil SEPARADO para el scraper (no interfiere con tus navegadores)
            profile_dir = os.path.join(os.getcwd(), "chrome_scraper_profile")
            options.add_argument(f"--user-data-dir={profile_dir}")
            
            # Puerto remoto diferente para evitar conflictos
            options.add_argument("--remote-debugging-port=9222")
            
            print(f"📁 Usando perfil separado para scraper: {profile_dir}")
            print("🔒 No interfiere con tus navegadores abiertos")
            
            self.driver = uc.Chrome(options=options, use_subprocess=True)
            print("✅ Navegador iniciado con tu perfil de Google")

            # IMPORTANTE: forzar navegación al login de la fuente.
            # A veces Chrome abre en "Nueva pestaña" o buscador; esto asegura que vaya a MasterShop/Dropi.
            if fuente_config and fuente_config.get('login_url'):
                try:
                    url_login = fuente_config['login_url']
                    self.ir_a_url_seguro(url_login)
                except Exception:
                    pass

            return True
        except Exception as e:
            print(f"❌ Error: {str(e)}")
            print("💡 TIP: Asegúrate de cerrar TODAS las ventanas de Chrome antes de ejecutar el script")
            return False

    def ir_a_url_seguro(self, url):
        """Navega de forma robusta. Si Chrome abre en 'Nueva pestaña', abre una pestaña nueva con la URL y cierra la anterior."""
        if not url:
            return

        try:
            # Intento normal
            self.driver.get(url)
            try:
                WebDriverWait(self.driver, 15).until(
                    EC.presence_of_element_located((By.TAG_NAME, "body"))
                )
            except Exception:
                pass

            current = (self.driver.current_url or '').lower()
            if url.lower().split('/')[2] in current:
                time.sleep(1)
                return

            # Fallback 1: forzar location
            try:
                self.driver.execute_script("window.location.href = arguments[0];", url)
            except Exception:
                pass
            time.sleep(2)

            current = (self.driver.current_url or '').lower()
            if url.lower().split('/')[2] in current:
                return

            # Fallback 2: abrir en una pestaña nueva y cambiarse
            handles_before = list(self.driver.window_handles)
            try:
                self.driver.execute_script("window.open(arguments[0], '_blank');", url)
            except Exception:
                return

            time.sleep(1)
            handles_after = list(self.driver.window_handles)
            nuevos = [h for h in handles_after if h not in handles_before]
            if nuevos:
                self.driver.switch_to.window(nuevos[-1])
                time.sleep(2)

            # Cerrar pestaña anterior (si existe) para no dejar la de 'Nueva pestaña'
            try:
                if handles_before:
                    self.driver.switch_to.window(handles_before[0])
                    self.driver.close()
                    self.driver.switch_to.window(self.driver.window_handles[-1])
            except Exception:
                pass

        except Exception:
            pass
    
    def esperar_login(self, timeout_segundos=300):
        """Espera a que el usuario termine el login (sin pedir ENTER)."""
        fuente_config = FUENTES.get(self.fuente, {})
        nombre = fuente_config.get('nombre', self.fuente)
        dashboard_url = (fuente_config.get('dashboard_url') or '').lower()
        fin = time.time() + timeout_segundos

        print(f"\n⏳ Esperando login en {nombre}... (máx {timeout_segundos//60} min)")
        print("   - Si te pide Cloudflare o captcha, complétalo normal.")
        print("   - Cuando entres al dashboard, el scraping empezará solo.\n")

        while time.time() < fin:
            try:
                current = (self.driver.current_url or '').lower()

                # Si tenemos dashboard_url configurado y ya estás ahí (o dentro de esa sección), estás logueado
                if dashboard_url and dashboard_url in current:
                    return True

                # Reglas genéricas: evitar pantallas de login
                if self.fuente == 'dropi':
                    if 'dropi.co' in current and '/dashboard' in current and 'auth' not in current:
                        return True
                if self.fuente == 'mastershop':
                    # Detectar cualquier página de MasterShop que no sea login
                    if 'mastershop.com' in current and 'login' not in current and 'auth' not in current:
                        print(f"✅ Detectado login exitoso en: {current}")
                        return True

            except Exception:
                pass
            time.sleep(2)

        return False
    
    def login_manual(self):
        """Abre la página de login para iniciar sesión manualmente"""
        fuente_config = FUENTES[self.fuente]
        print("\n" + "="*60)
        print(f"🔐 INICIO DE SESIÓN MANUAL - {fuente_config['nombre']}")
        print("="*60)
        
        self.driver.get(fuente_config['login_url'])
        
        print("\n📋 INSTRUCCIONES:")
        print(f"1. ✅ Inicia sesión en {fuente_config['nombre']} en el navegador que se abrió")
        print("2. ✅ Espera a que cargue tu dashboard completamente")
        print("3. ✅ El script detecta automáticamente cuando ya estás dentro")

        if self.esperar_login(timeout_segundos=600):
            # Guardar cookies de la sesión
            try:
                self.save_cookies()
            except Exception as e:
                print(f"⚠️  No se pudieron guardar cookies: {e}")
            print("✅ Sesión lista, continuando con scraping...\n")
            return True  # Indicar que el login fue exitoso
        else:
            print("❌ No detecté el login a tiempo. Revisa el navegador (captcha/Cloudflare) e intenta de nuevo.")
            return False  # Indicar que el login falló
    
    def save_cookies(self):
        """Guarda las cookies de la sesión"""
        cookies = self.driver.get_cookies()
        with open(self.cookies_file, 'wb') as f:
            pickle.dump(cookies, f)
        print(f"💾 Cookies guardadas en {self.cookies_file}")
    
    def load_cookies(self):
        """Carga las cookies guardadas"""
        fuente_config = FUENTES[self.fuente]
        if os.path.exists(self.cookies_file):
            print(f"🔑 Cargando cookies guardadas...")
            self.driver.get(fuente_config['url_base'])
            time.sleep(2)
            
            try:
                with open(self.cookies_file, 'rb') as f:
                    cookies = pickle.load(f)
                    if cookies:  # Verificar que cookies no sea None
                        for cookie in cookies:
                            try:
                                self.driver.add_cookie(cookie)
                            except:
                                pass
                
                # Refrescar para aplicar cookies
                self.driver.refresh()
                time.sleep(2)
                print("✅ Sesión restaurada")
                return True
            except Exception as e:
                print(f"⚠️  Error cargando cookies: {e}")
                return False
        return False
    
    def verify_login(self):
        """Verifica si la sesión sigue activa"""
        try:
            # Esperar un poco para que la página cargue y redirija si es necesario
            time.sleep(3)
            current_url = self.driver.current_url
            
            # Verificar si estamos en login o si hay elementos de login
            if "login" in current_url or "auth" in current_url:
                return False
            
            # Verificar si hay elementos típicos del dashboard
            try:
                # Si encontramos elementos del dashboard, estamos logueados
                self.driver.find_element(By.CSS_SELECTOR, "[class*='dashboard'], [class*='product'], [class*='menu']")
                return True
            except:
                # Si no hay elementos del dashboard, probablemente no estamos logueados
                return False
                
        except:
            return False
    
    def human_delay(self, min_sec=1, max_sec=3):
        """Pausas humanas aleatorias"""
        time.sleep(random.uniform(min_sec, max_sec))
    
    def scroll_like_human(self):
        """Scroll gradual como humano"""
        total_height = self.driver.execute_script("return document.body.scrollHeight")
        current = 0
        increment = random.randint(300, 600)
        
        while current < total_height:
            current += increment
            self.driver.execute_script(f"window.scrollTo(0, {current});")
            time.sleep(random.uniform(0.3, 0.8))
            total_height = self.driver.execute_script("return document.body.scrollHeight")
            if current >= total_height:
                break
    
    def is_product_image(self, img_url):
        """Filtra solo imágenes de producto"""
        if not img_url:
            return False
        
        img_lower = img_url.lower()
        
        # Excluir SVG y data URLs (iconos)
        if img_url.startswith('data:image/svg') or img_url.startswith('data:image/png'):
            return False
        
        # Excluir extensiones SVG
        if img_url.endswith('.svg'):
            return False
        
        # Excluir img.master.la (thumbnails con parámetros) - SOLO usar cdn.bemaster.com
        if 'img.master.la' in img_lower:
            return False
        
        # Excluir URLs con parámetros de redimensionado (thumbnails)
        if '?format=' in img_lower or '&width=' in img_lower:
            return False
        
        # Excluir palabras clave
        exclude = ['logo', 'icon', 'banner', 'header', 'footer', 'menu', 
                   'button', 'arrow', 'whatsapp', 'facebook', 'instagram', 
                   'twitter', 'social', 'payment', 'badge', 'svg',
                   'help-center', 'profile', 'navbar', 'background', 'default',
                   'tutorial', 'avatar', 'user']
        
        if any(word in img_lower for word in exclude):
            return False
        
        # Para MasterShop: SOLO incluir cdn.bemaster.com con productimage
        if 'cdn.bemaster.com' in img_lower and 'productimage' in img_lower:
            return True
        
        # Para Dropi: incluir cloudfront
        if 'cloudfront' in img_lower:
            return True
        
        # Incluir otras palabras clave de producto
        include = ['products', 'producto', 'item', 'gallery']
        
        if any(word in img_lower for word in include):
            return True
        
        # URLs con dimensiones grandes
        if any(size in img_lower for size in ['1000', '1200', '1500', '2000']):
            return True
        
        # Extensiones de imagen válidas
        valid_extensions = ['.jpg', '.jpeg', '.png', '.webp', '.gif']
        if any(ext in img_lower for ext in valid_extensions):
            return True
        
        return False
    
    def extract_product_info(self, url):
        """Extrae toda la info del producto"""
        try:
            print(f"\n🔍 Scrapeando: {url}")
            
            self.driver.get(url)
            self.human_delay(3, 5)
            
            # Scroll para cargar todo
            print("  📜 Cargando contenido completo...")
            self.scroll_like_human()
            self.human_delay(2, 3)
            
            # Esperar carga
            WebDriverWait(self.driver, 10).until(
                EC.presence_of_element_located((By.TAG_NAME, "body"))
            )
            
            product_data = {
                'url': url,
                'fecha_scraping': datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
                'titulo': '',
                'precio': '',
                'descripcion': '',
                'caracteristicas': [],
                'imagenes_urls': [],
                'sku': '',
                'categoria': '',
                'disponibilidad': ''
            }
            
            # TÍTULO
            title_selectors = ["h1", "h2", "[class*='title']", "[class*='nombre']", "[class*='product-name']"]
            for selector in title_selectors:
                try:
                    elements = self.driver.find_elements(By.CSS_SELECTOR, selector)
                    for elem in elements:
                        text = elem.text.strip()
                        if text and len(text) > 3:
                            product_data['titulo'] = text
                            break
                    if product_data['titulo']:
                        break
                except:
                    continue
            
            # PRECIO - Mejorado para productos variables
            price_selectors = ["[class*='price']", "[class*='precio']", "[class*='cost']", "span[itemprop='price']"]
            precios_encontrados = []
            
            for selector in price_selectors:
                try:
                    elements = self.driver.find_elements(By.CSS_SELECTOR, selector)
                    for elem in elements:
                        text = elem.text.strip()
                        if text and '$' in text:
                            # Extraer todos los precios del texto
                            import re
                            matches = re.findall(r'\$\s*[\d.,]+', text)
                            for match in matches:
                                # Limpiar y convertir a número
                                precio_num = int(re.sub(r'[^\d]', '', match))
                                if precio_num > 0:  # Ignorar $0
                                    precios_encontrados.append(precio_num)
                except:
                    continue
            
            # Seleccionar el mejor precio (el precio sugerido suele ser el segundo o el mayor)
            if precios_encontrados:
                # Eliminar duplicados y ordenar
                precios_unicos = sorted(set(precios_encontrados))
                # Si hay múltiples precios, tomar el segundo (precio sugerido) o el mayor
                if len(precios_unicos) >= 2:
                    # El precio sugerido suele ser mayor que el del proveedor
                    product_data['precio'] = f"${precios_unicos[-1]:,}".replace(',', '.')
                    product_data['precio_proveedor'] = f"${precios_unicos[0]:,}".replace(',', '.')
                else:
                    product_data['precio'] = f"${precios_unicos[0]:,}".replace(',', '.')
                print(f"  💰 Precio encontrado: {product_data['precio']}")
            else:
                print("  ⚠️  No se encontró precio válido")
            
            # DESCRIPCIÓN
            desc_selectors = ["[class*='description']", "[class*='descripcion']", "[class*='details']", "[itemprop='description']"]
            for selector in desc_selectors:
                try:
                    elements = self.driver.find_elements(By.CSS_SELECTOR, selector)
                    for elem in elements:
                        text = elem.text.strip()
                        if text and len(text) > 30:
                            product_data['descripcion'] = text
                            break
                    if product_data['descripcion']:
                        break
                except:
                    continue
            
            # SKU
            product_data['sku'] = url.split('/')[-1].split('?')[0]
            
            # IMÁGENES DE PRODUCTO
            print("  🖼️  Extrayendo imágenes de producto...")
            try:
                all_images = self.driver.find_elements(By.TAG_NAME, "img")
                
                for img in all_images:
                    try:
                        src = img.get_attribute('src') or img.get_attribute('data-src') or img.get_attribute('data-lazy-src')
                        
                        if src:
                            # Obtener URL completa
                            if not src.startswith('http'):
                                src = self.driver.execute_script("return arguments[0].src;", img)
                            
                            if src and self.is_product_image(src) and src not in product_data['imagenes_urls']:
                                product_data['imagenes_urls'].append(src)
                    except:
                        continue
                
                print(f"  ✅ {len(product_data['imagenes_urls'])} imágenes encontradas")
                
            except Exception as e:
                print(f"  ⚠️  Error con imágenes: {str(e)}")
            
            return product_data
            
        except Exception as e:
            print(f"  ❌ Error: {str(e)}")
            return None
    
    def save_product(self, product_data, product_number):
        """Guarda la información"""
        if not product_data:
            return False
        
        safe_sku = product_data['sku'].replace('/', '_').replace('\\', '_')[:50]
        product_folder = os.path.join(self.output_folder, f"producto_{product_number:03d}_{safe_sku}")
        
        if not os.path.exists(product_folder):
            os.makedirs(product_folder)
        
        # JSON
        json_path = os.path.join(product_folder, 'producto_info.json')
        with open(json_path, 'w', encoding='utf-8') as f:
            json.dump(product_data, f, ensure_ascii=False, indent=2)
        
        # URLs de imágenes
        if product_data['imagenes_urls']:
            images_path = os.path.join(product_folder, 'imagenes_urls.txt')
            with open(images_path, 'w', encoding='utf-8') as f:
                for img_url in product_data['imagenes_urls']:
                    f.write(img_url + '\n')
        
        print(f"  💾 Guardado: {product_folder}")
        print(f"  📷 {len(product_data['imagenes_urls'])} URLs guardadas")
        return True
    
    def scrape_from_file(self, file_path):
        """Scrapea desde archivo TXT"""
        fuente_config = FUENTES[self.fuente]
        print(f"\n{'='*60}")
        print(f"🚀 SCRAPER DE PRODUCTOS - {fuente_config['nombre']}")
        print(f"{'='*60}")
        
        if not os.path.exists(file_path):
            print(f"❌ No existe: {file_path}")
            return
        
        # Leer URLs
        with open(file_path, 'r', encoding='utf-8') as f:
            urls = [line.strip() for line in f if line.strip() and line.strip().startswith('http')]
        
        total = len(urls)
        print(f"\n📋 URLs a procesar: {total}")
        
        if total == 0:
            print("❌ No hay URLs válidas")
            return
        
        # Iniciar navegador
        if not self.setup_driver():
            return
        
        try:
            # Intentar cargar cookies guardadas
            cookies_loaded = self.load_cookies()
            
            if not cookies_loaded:
                # Primera vez: login manual
                print(f"\n📝 No hay cookies guardadas para {fuente_config['nombre']}. Necesitas iniciar sesión.")
                login_success = self.login_manual()
                if not login_success:
                    print("❌ Login falló, abortando scraping.")
                    return
                print("🚀 Login exitoso, iniciando scraping de productos...")
            else:
                # Verificar si la sesión sigue activa
                self.driver.get(fuente_config['dashboard_url'])
                time.sleep(3)
                
                if not self.verify_login():
                    print(f"\n⚠️  Sesión expirada en {fuente_config['nombre']}. Necesitas volver a iniciar sesión.")
                    print("\n💡 TIP: El usuario y contraseña están guardados en el navegador.")
                    print("   Solo haz clic en el campo de login y presiona ENTER.\n")
                    login_success = self.login_manual()
                    if not login_success:
                        print("❌ Login falló, abortando scraping.")
                        return
                print("🚀 Sesión verificada, iniciando scraping de productos...")
            
            # Procesar productos
            successful = 0
            failed = 0
            
            for idx, url in enumerate(urls, 1):
                print(f"\n{'─'*60}")
                print(f"📦 Producto {idx}/{total}")
                
                product_data = self.extract_product_info(url)
                
                if self.save_product(product_data, idx):
                    successful += 1
                else:
                    failed += 1
                
                # Pausa entre productos
                if idx < total:
                    wait_time = random.randint(3, 6)
                    print(f"  ⏳ Esperando {wait_time}s...")
                    time.sleep(wait_time)
            
            # Resumen
            print(f"\n{'='*60}")
            print(f"✨ SCRAPING COMPLETADO")
            print(f"{'='*60}")
            print(f"✅ Exitosos: {successful}")
            print(f"❌ Fallidos: {failed}")
            print(f"📁 Carpeta: {self.output_folder}")
            print(f"{'='*60}\n")
            
        finally:
            if self.driver:
                print("🔒 Cerrando navegador...")
                self.driver.quit()


# ============================================
# FUNCIÓN PARA DETECTAR FUENTE AUTOMÁTICAMENTE
# ============================================

def detectar_fuente(url):
    """Detecta automáticamente la fuente basándose en la URL"""
    if 'dropi.co' in url:
        return 'dropi'
    elif 'mastershop.com' in url:
        return 'mastershop'
    return None

def mostrar_menu():
    """Muestra el menú de selección de fuente"""
    print("\n" + "="*60)
    print("🐕 SCRAPER DE PRODUCTOS PARA PERROS")
    print("="*60)
    print("\n📦 Selecciona la fuente de productos:\n")
    print("   1. Dropi (app.dropi.co)")
    print("   2. MasterShop (app.mastershop.com)")
    print("   3. Detectar automáticamente desde URLs")
    print("   0. Salir")
    print()
    
    while True:
        opcion = input("👉 Ingresa el número de opción: ").strip()
        if opcion in ['0', '1', '2', '3']:
            return opcion
        print("❌ Opción inválida. Intenta de nuevo.")

# EJECUTAR
if __name__ == "__main__":
    opcion = mostrar_menu()
    
    if opcion == '0':
        print("\n👋 ¡Hasta luego!")
        exit()
    
    # Determinar fuente
    if opcion == '1':
        fuente = 'dropi'
        output_folder = 'productos_dropi'
    elif opcion == '2':
        fuente = 'mastershop'
        output_folder = 'productos_mastershop'
    elif opcion == '3':
        # Detectar desde el archivo de URLs
        if os.path.exists("urls_productos.txt"):
            with open("urls_productos.txt", 'r', encoding='utf-8') as f:
                primera_url = f.readline().strip()
                fuente = detectar_fuente(primera_url)
                if fuente:
                    print(f"\n✅ Fuente detectada: {FUENTES[fuente]['nombre']}")
                    output_folder = f'productos_{fuente}'
                else:
                    print("\n❌ No se pudo detectar la fuente. Usando Dropi por defecto.")
                    fuente = 'dropi'
                    output_folder = 'productos_dropi'
        else:
            print("\n❌ No existe urls_productos.txt. Usando Dropi por defecto.")
            fuente = 'dropi'
            output_folder = 'productos_dropi'
    
    print(f"\n🚀 Iniciando scraper para: {FUENTES[fuente]['nombre']}")
    print(f"📁 Carpeta de salida: {output_folder}")
    
    scraper = ProductScraper(output_folder=output_folder, fuente=fuente)
    scraper.scrape_from_file("urls_productos.txt")
    
    print("\n" + "="*60)
    print("💡 FORMATOS DE URL SOPORTADOS:")
    print("="*60)
    print("\n📦 Dropi:")
    print("   https://app.dropi.co/dashboard/product-details/547540/juquete-para-perro-3-piezas")
    print("\n📦 MasterShop:")
    print("   https://app.mastershop.com/products/market/10499")
    print("\n📝 Agrega las URLs en 'urls_productos.txt', una por línea")
    print("="*60)