/**
 * SISTEMA DE AUTENTICACIÓN - Registro y Login
 * Usa localStorage para persistencia local
 * Envía notificación por email cuando hay nuevo registro
 */

// Configuración de EmailJS para notificaciones
const EMAIL_CONFIG = {
    serviceId: 'service_ppp',      // Se configura en EmailJS
    templateId: 'template_registro', // Se configura en EmailJS
    publicKey: 'YOUR_EMAILJS_PUBLIC_KEY', // Se obtiene de EmailJS
    notifyEmail: 'zannesu38@gmail.com'
};

// Función para enviar notificación de nuevo registro
async function sendRegistrationNotification(userData) {
    try {
        // Usar EmailJS si está configurado
        if (typeof emailjs !== 'undefined' && EMAIL_CONFIG.publicKey !== 'YOUR_EMAILJS_PUBLIC_KEY') {
            await emailjs.send(EMAIL_CONFIG.serviceId, EMAIL_CONFIG.templateId, {
                to_email: EMAIL_CONFIG.notifyEmail,
                user_name: userData.nombre,
                user_email: userData.email,
                user_phone: userData.telefono || 'No proporcionado',
                register_date: new Date().toLocaleString('es-CO'),
                register_type: userData.googleId ? 'Google' : 'Email'
            });
            console.log('📧 Notificación de registro enviada');
        } else {
            // Fallback: Usar servicio gratuito FormSubmit
            const formData = new FormData();
            formData.append('_subject', '🐕 Nuevo registro en Productos Para Perros');
            formData.append('Nombre', userData.nombre);
            formData.append('Email', userData.email);
            formData.append('Teléfono', userData.telefono || 'No proporcionado');
            formData.append('Fecha', new Date().toLocaleString('es-CO'));
            formData.append('Tipo', userData.googleId ? 'Google' : 'Email');
            
            fetch('https://formsubmit.co/ajax/zannesu38@gmail.com', {
                method: 'POST',
                body: formData
            }).then(() => {
                console.log('📧 Notificación de registro enviada via FormSubmit');
            }).catch(err => {
                console.log('Error enviando notificación:', err);
            });
        }
    } catch (error) {
        console.log('Error en notificación de registro:', error);
    }
}

const Auth = {
    STORAGE_KEY: 'ppp_users',
    SESSION_KEY: 'ppp_session',
    
    // Obtener usuarios registrados
    getUsers() {
        return JSON.parse(localStorage.getItem(this.STORAGE_KEY)) || [];
    },
    
    // Guardar usuarios
    saveUsers(users) {
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(users));
    },
    
    // Obtener sesión actual
    getSession() {
        return JSON.parse(localStorage.getItem(this.SESSION_KEY));
    },
    
    // Verificar si hay usuario logueado
    isLoggedIn() {
        return this.getSession() !== null;
    },
    
    // Registrar nuevo usuario
    register(nombre, email, password, telefono = '') {
        const users = this.getUsers();
        
        // Verificar si el email ya existe
        if (users.find(u => u.email.toLowerCase() === email.toLowerCase())) {
            return { success: false, message: 'Este correo ya está registrado' };
        }
        
        // Crear nuevo usuario
        const newUser = {
            id: Date.now(),
            nombre: nombre.trim(),
            email: email.toLowerCase().trim(),
            password: this.hashPassword(password),
            telefono: telefono.trim(),
            fechaRegistro: new Date().toISOString(),
            direcciones: [],
            pedidos: []
        };
        
        users.push(newUser);
        this.saveUsers(users);
        
        // Enviar notificación por email
        sendRegistrationNotification(newUser);
        
        // Auto-login después de registro
        this.createSession(newUser);
        
        return { success: true, message: '¡Registro exitoso!', user: this.sanitizeUser(newUser) };
    },
    
    // Iniciar sesión
    login(email, password) {
        const users = this.getUsers();
        const user = users.find(u => u.email.toLowerCase() === email.toLowerCase().trim());
        
        if (!user) {
            return { success: false, message: 'Correo no registrado' };
        }
        
        if (user.password !== this.hashPassword(password)) {
            return { success: false, message: 'Contraseña incorrecta' };
        }
        
        this.createSession(user);
        return { success: true, message: '¡Bienvenido de nuevo!', user: this.sanitizeUser(user) };
    },
    
    // Cerrar sesión
    logout() {
        localStorage.removeItem(this.SESSION_KEY);
        return { success: true, message: 'Sesión cerrada' };
    },
    
    // Crear sesión
    createSession(user) {
        const session = {
            userId: user.id,
            nombre: user.nombre,
            email: user.email,
            loginTime: new Date().toISOString()
        };
        localStorage.setItem(this.SESSION_KEY, JSON.stringify(session));
    },
    
    // Obtener usuario actual
    getCurrentUser() {
        const session = this.getSession();
        if (!session) return null;
        
        const users = this.getUsers();
        const user = users.find(u => u.id === session.userId);
        return user ? this.sanitizeUser(user) : null;
    },
    
    // Actualizar perfil
    updateProfile(data) {
        const session = this.getSession();
        if (!session) return { success: false, message: 'No hay sesión activa' };
        
        const users = this.getUsers();
        const userIndex = users.findIndex(u => u.id === session.userId);
        
        if (userIndex === -1) return { success: false, message: 'Usuario no encontrado' };
        
        // Actualizar datos permitidos
        if (data.nombre) users[userIndex].nombre = data.nombre.trim();
        if (data.telefono) users[userIndex].telefono = data.telefono.trim();
        
        this.saveUsers(users);
        
        // Actualizar sesión
        session.nombre = users[userIndex].nombre;
        localStorage.setItem(this.SESSION_KEY, JSON.stringify(session));
        
        return { success: true, message: 'Perfil actualizado' };
    },
    
    // Agregar dirección
    addAddress(direccion) {
        const session = this.getSession();
        if (!session) return { success: false, message: 'No hay sesión activa' };
        
        const users = this.getUsers();
        const userIndex = users.findIndex(u => u.id === session.userId);
        
        if (userIndex === -1) return { success: false, message: 'Usuario no encontrado' };
        
        const newAddress = {
            id: Date.now(),
            ...direccion,
            principal: users[userIndex].direcciones.length === 0
        };
        
        users[userIndex].direcciones.push(newAddress);
        this.saveUsers(users);
        
        return { success: true, message: 'Dirección agregada', address: newAddress };
    },
    
    // Hash simple para contraseñas (en producción usar bcrypt en backend)
    hashPassword(password) {
        let hash = 0;
        for (let i = 0; i < password.length; i++) {
            const char = password.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash;
        }
        return 'h_' + Math.abs(hash).toString(16);
    },
    
    // Remover datos sensibles del usuario
    sanitizeUser(user) {
        const { password, ...safeUser } = user;
        return safeUser;
    }
};

// Inicializar UI de autenticación
function initAuthUI() {
    updateAuthUI();
    createAuthModals();
}

// Actualizar UI según estado de sesión
function updateAuthUI() {
    const session = Auth.getSession();
    const user = Auth.getCurrentUser();
    
    // Buscar todos los posibles enlaces de cuenta en el header
    const accountLinks = document.querySelectorAll('.nav-action[href="/cuenta"], .nav-action[href*="cuenta"], .account-btn, a[aria-label="Mi cuenta"]');
    
    accountLinks.forEach(accountLink => {
        if (session && user) {
            // Usuario logueado - mostrar avatar o inicial
            const firstName = session.nombre.split(' ')[0];
            const initial = firstName.charAt(0).toUpperCase();
            
            if (user.avatar) {
                // Tiene foto de Google
                accountLink.innerHTML = `
                    <img src="${user.avatar}" alt="${firstName}" class="user-avatar" style="width:32px;height:32px;border-radius:50%;object-fit:cover;">
                    <span>${firstName}</span>
                `;
            } else {
                // Mostrar inicial en círculo
                accountLink.innerHTML = `
                    <div class="user-avatar-initial" style="width:32px;height:32px;border-radius:50%;background:linear-gradient(135deg,var(--primary),var(--primary-dark));color:white;display:flex;align-items:center;justify-content:center;font-weight:600;font-size:14px;">${initial}</div>
                    <span>${firstName}</span>
                `;
            }
            accountLink.href = '#';
            accountLink.onclick = (e) => {
                e.preventDefault();
                showAccountMenu();
            };
            accountLink.classList.add('logged-in');
        } else {
            // No logueado - mostrar icono normal
            accountLink.innerHTML = `
                <i data-lucide="user"></i>
                <span>Cuenta</span>
            `;
            accountLink.href = '#';
            accountLink.onclick = (e) => {
                e.preventDefault();
                showLoginModal();
            };
            accountLink.classList.remove('logged-in');
        }
    });
    
    // Reinicializar iconos
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }
}

// Crear modales de autenticación
function createAuthModals() {
    // Modal de Login
    const loginModal = document.createElement('div');
    loginModal.id = 'login-modal';
    loginModal.className = 'auth-modal';
    loginModal.innerHTML = `
        <div class="auth-modal-content">
            <button class="auth-modal-close" onclick="closeAuthModals()">&times;</button>
            <div class="auth-modal-header">
                <h2>Iniciar Sesión</h2>
                <p>Ingresa a tu cuenta para continuar</p>
            </div>
            
            <!-- Botón de Google -->
            <button type="button" class="auth-btn-google" onclick="signInWithGoogle()">
                <svg viewBox="0 0 24 24" width="20" height="20">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Continuar con Google
            </button>
            
            <div class="auth-divider">
                <span>o ingresa con tu correo</span>
            </div>
            
            <form id="login-form" onsubmit="handleLogin(event)">
                <div class="form-group">
                    <label for="login-email">Correo electrónico</label>
                    <input type="email" id="login-email" required placeholder="tu@correo.com">
                </div>
                <div class="form-group">
                    <label for="login-password">Contraseña</label>
                    <input type="password" id="login-password" required placeholder="Tu contraseña">
                </div>
                <button type="submit" class="auth-btn-primary">Iniciar Sesión</button>
            </form>
            <div class="auth-modal-footer">
                <p>¿No tienes cuenta? <a href="#" onclick="showRegisterModal()">Regístrate aquí</a></p>
            </div>
        </div>
    `;
    
    // Modal de Registro
    const registerModal = document.createElement('div');
    registerModal.id = 'register-modal';
    registerModal.className = 'auth-modal';
    registerModal.innerHTML = `
        <div class="auth-modal-content">
            <button class="auth-modal-close" onclick="closeAuthModals()">&times;</button>
            <div class="auth-modal-header">
                <h2>Crear Cuenta</h2>
                <p>Únete a la familia de Productos Para Perros</p>
            </div>
            
            <!-- Botón de Google -->
            <button type="button" class="auth-btn-google" onclick="signInWithGoogle()">
                <svg viewBox="0 0 24 24" width="20" height="20">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Continuar con Google
            </button>
            
            <div class="auth-divider">
                <span>o regístrate con tu correo</span>
            </div>
            
            <form id="register-form" onsubmit="handleRegister(event)">
                <div class="form-group">
                    <label for="register-nombre">Nombre completo</label>
                    <input type="text" id="register-nombre" required placeholder="Tu nombre">
                </div>
                <div class="form-group">
                    <label for="register-email">Correo electrónico</label>
                    <input type="email" id="register-email" required placeholder="tu@correo.com">
                </div>
                <div class="form-group">
                    <label for="register-telefono">Teléfono (opcional)</label>
                    <input type="tel" id="register-telefono" placeholder="300 123 4567">
                </div>
                <div class="form-group">
                    <label for="register-password">Contraseña</label>
                    <input type="password" id="register-password" required minlength="6" placeholder="Mínimo 6 caracteres">
                </div>
                <div class="form-group">
                    <label for="register-password2">Confirmar contraseña</label>
                    <input type="password" id="register-password2" required placeholder="Repite tu contraseña">
                </div>
                <button type="submit" class="auth-btn-primary">Crear Cuenta</button>
            </form>
            <div class="auth-modal-footer">
                <p>¿Ya tienes cuenta? <a href="#" onclick="showLoginModal()">Inicia sesión</a></p>
            </div>
        </div>
    `;
    
    // Modal de cuenta (menú usuario)
    const accountModal = document.createElement('div');
    accountModal.id = 'account-modal';
    accountModal.className = 'auth-modal';
    accountModal.innerHTML = `
        <div class="auth-modal-content account-menu">
            <button class="auth-modal-close" onclick="closeAuthModals()">&times;</button>
            <div class="auth-modal-header">
                <h2>Mi Cuenta</h2>
                <p id="account-email"></p>
            </div>
            <div class="account-menu-items">
                <a href="mi-cuenta.html#pedidos" class="account-menu-item">
                    <i data-lucide="package"></i>
                    <span>Mis Pedidos</span>
                </a>
                <a href="mi-cuenta.html#direcciones" class="account-menu-item">
                    <i data-lucide="map-pin"></i>
                    <span>Mis Direcciones</span>
                </a>
                <a href="mi-cuenta.html#perfil" class="account-menu-item">
                    <i data-lucide="settings"></i>
                    <span>Editar Perfil</span>
                </a>
                <button class="account-menu-item logout" onclick="handleLogout()">
                    <i data-lucide="log-out"></i>
                    <span>Cerrar Sesión</span>
                </button>
            </div>
        </div>
    `;
    
    document.body.appendChild(loginModal);
    document.body.appendChild(registerModal);
    document.body.appendChild(accountModal);
    
    // Cerrar al hacer clic fuera
    [loginModal, registerModal, accountModal].forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeAuthModals();
        });
    });
}

// Mostrar modal de login
function showLoginModal() {
    closeAuthModals();
    document.getElementById('login-modal').classList.add('active');
    document.body.style.overflow = 'hidden';
}

// Mostrar modal de registro
function showRegisterModal() {
    closeAuthModals();
    document.getElementById('register-modal').classList.add('active');
    document.body.style.overflow = 'hidden';
}

// Mostrar menú de cuenta
function showAccountMenu() {
    const session = Auth.getSession();
    if (!session) {
        showLoginModal();
        return;
    }
    
    closeAuthModals();
    document.getElementById('account-email').textContent = session.email;
    document.getElementById('account-modal').classList.add('active');
    document.body.style.overflow = 'hidden';
    
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }
}

// Cerrar todos los modales
function closeAuthModals() {
    document.querySelectorAll('.auth-modal').forEach(modal => {
        modal.classList.remove('active');
    });
    document.body.style.overflow = '';
}

// Manejar login
function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    
    const result = Auth.login(email, password);
    
    if (result.success) {
        showNotification(result.message, 'success');
        closeAuthModals();
        updateAuthUI();
        document.getElementById('login-form').reset();
    } else {
        showNotification(result.message, 'error');
    }
}

// Manejar registro
function handleRegister(e) {
    e.preventDefault();
    
    const nombre = document.getElementById('register-nombre').value;
    const email = document.getElementById('register-email').value;
    const telefono = document.getElementById('register-telefono').value;
    const password = document.getElementById('register-password').value;
    const password2 = document.getElementById('register-password2').value;
    
    if (password !== password2) {
        showNotification('Las contraseñas no coinciden', 'error');
        return;
    }
    
    if (password.length < 6) {
        showNotification('La contraseña debe tener al menos 6 caracteres', 'error');
        return;
    }
    
    const result = Auth.register(nombre, email, password, telefono);
    
    if (result.success) {
        showNotification(result.message, 'success');
        closeAuthModals();
        updateAuthUI();
        document.getElementById('register-form').reset();
    } else {
        showNotification(result.message, 'error');
    }
}

// Manejar logout
function handleLogout() {
    Auth.logout();
    showNotification('Sesión cerrada correctamente', 'success');
    closeAuthModals();
    updateAuthUI();
}

// Placeholder functions para futuras implementaciones
function showMyOrders() {
    showNotification('Próximamente: Historial de pedidos', 'info');
}

function showMyAddresses() {
    showNotification('Próximamente: Gestión de direcciones', 'info');
}

function showMyProfile() {
    showNotification('Próximamente: Editar perfil', 'info');
}

// Google Sign-In usando Google Identity Services
function signInWithGoogle() {
    // Verificar si la librería de Google está cargada
    if (typeof google === 'undefined' || !google.accounts) {
        // Cargar la librería de Google Identity Services
        loadGoogleScript().then(() => {
            initializeGoogleSignIn();
        }).catch(() => {
            // Fallback: mostrar formulario de registro rápido con Google simulado
            showGoogleSimulatedLogin();
        });
    } else {
        initializeGoogleSignIn();
    }
}

// Cargar script de Google Identity Services
function loadGoogleScript() {
    return new Promise((resolve, reject) => {
        if (document.getElementById('google-signin-script')) {
            resolve();
            return;
        }
        
        const script = document.createElement('script');
        script.id = 'google-signin-script';
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.defer = true;
        script.onload = resolve;
        script.onerror = reject;
        document.head.appendChild(script);
    });
}

// Inicializar Google Sign-In
function initializeGoogleSignIn() {
    try {
        google.accounts.id.initialize({
            client_id: '1070308037058-oqc27jn1kk6al7a78nbdh8hgggtts3hr.apps.googleusercontent.com',
            callback: handleGoogleResponse,
            auto_select: false,
            cancel_on_tap_outside: true
        });
        
        // Mostrar el popup de Google
        google.accounts.id.prompt((notification) => {
            if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
                // Si el One Tap no se muestra, usar el botón renderizado
                renderGoogleButton();
            }
        });
    } catch (error) {
        console.log('Google Sign-In error:', error);
        renderGoogleButton();
    }
}

// Renderizar botón de Google como alternativa
function renderGoogleButton() {
    // Cerrar modales actuales
    closeAuthModals();
    
    // Crear modal con botón de Google renderizado
    const modal = document.createElement('div');
    modal.id = 'google-button-modal';
    modal.className = 'auth-modal active';
    modal.innerHTML = `
        <div class="auth-modal-content" style="max-width:360px;">
            <button class="auth-modal-close" onclick="this.closest('.auth-modal').remove(); document.body.style.overflow='';">&times;</button>
            <div class="auth-modal-header">
                <h2>Iniciar con Google</h2>
                <p>Selecciona tu cuenta de Google</p>
            </div>
            <div id="google-signin-button" style="display:flex;justify-content:center;padding:20px 0;"></div>
            <div class="auth-modal-footer">
                <p><a href="#" onclick="this.closest('.auth-modal').remove(); document.body.style.overflow=''; showLoginModal();">Volver al login</a></p>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    document.body.style.overflow = 'hidden';
    
    // Renderizar el botón oficial de Google
    google.accounts.id.renderButton(
        document.getElementById('google-signin-button'),
        { 
            type: 'standard',
            theme: 'outline', 
            size: 'large',
            text: 'continue_with',
            shape: 'rectangular',
            logo_alignment: 'left',
            width: 280
        }
    );
    
    // Cerrar al hacer clic fuera
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.remove();
            document.body.style.overflow = '';
        }
    });
}

// Fallback: Login simulado con datos de Google (para desarrollo local)
function showGoogleSimulatedLogin() {
    closeAuthModals();
    
    // Crear modal de login rápido simulando Google
    const modal = document.createElement('div');
    modal.id = 'google-fallback-modal';
    modal.className = 'auth-modal active';
    modal.innerHTML = `
        <div class="auth-modal-content">
            <button class="auth-modal-close" onclick="this.closest('.auth-modal').remove(); document.body.style.overflow='';">&times;</button>
            <div class="auth-modal-header">
                <div style="display:flex;align-items:center;justify-content:center;gap:12px;margin-bottom:10px;">
                    <svg viewBox="0 0 24 24" width="32" height="32">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                    </svg>
                </div>
                <h2>Registro Rápido</h2>
                <p>Ingresa tu correo de Google para continuar</p>
            </div>
            <form id="google-fallback-form" onsubmit="handleGoogleFallback(event)">
                <div class="form-group">
                    <label for="google-name">Nombre completo</label>
                    <input type="text" id="google-name" required placeholder="Tu nombre">
                </div>
                <div class="form-group">
                    <label for="google-email">Correo de Google</label>
                    <input type="email" id="google-email" required placeholder="tu@gmail.com">
                </div>
                <button type="submit" class="auth-btn-google" style="margin-top:10px;">
                    <svg viewBox="0 0 24 24" width="20" height="20">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                    </svg>
                    Continuar con Google
                </button>
            </form>
            <div class="auth-modal-footer">
                <p>Sin contraseña necesaria</p>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    document.body.style.overflow = 'hidden';
    
    // Cerrar al hacer clic fuera
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.remove();
            document.body.style.overflow = '';
        }
    });
}

// Manejar registro con Google fallback
function handleGoogleFallback(e) {
    e.preventDefault();
    
    const nombre = document.getElementById('google-name').value.trim();
    const email = document.getElementById('google-email').value.trim().toLowerCase();
    
    if (!email.includes('@')) {
        showNotification('Por favor ingresa un correo válido', 'error');
        return;
    }
    
    // Verificar si ya existe
    const users = Auth.getUsers();
    let user = users.find(u => u.email === email);
    
    if (!user) {
        // Crear nuevo usuario con Google
        user = {
            id: Date.now(),
            nombre: nombre,
            email: email,
            googleId: 'google_' + Date.now(),
            password: null,
            telefono: '',
            fechaRegistro: new Date().toISOString(),
            direcciones: [],
            pedidos: []
        };
        users.push(user);
        Auth.saveUsers(users);
        
        // Enviar notificación por email
        sendRegistrationNotification(user);
        
        showNotification('¡Cuenta creada exitosamente!', 'success');
    } else {
        showNotification('¡Bienvenido de nuevo!', 'success');
    }
    
    // Crear sesión
    Auth.createSession(user);
    
    // Cerrar modal
    const modal = document.getElementById('google-fallback-modal');
    if (modal) {
        modal.remove();
        document.body.style.overflow = '';
    }
    
    updateAuthUI();
}

// Manejar respuesta de Google (para cuando se configure OAuth)
function handleGoogleResponse(response) {
    // Decodificar el JWT token de Google
    const payload = JSON.parse(atob(response.credential.split('.')[1]));
    
    // Registrar/login con los datos de Google
    const googleUser = {
        nombre: payload.name,
        email: payload.email,
        googleId: payload.sub,
        avatar: payload.picture
    };
    
    // Verificar si ya existe
    const users = Auth.getUsers();
    let user = users.find(u => u.email === googleUser.email);
    
    if (!user) {
        // Crear nuevo usuario
        user = {
            id: Date.now(),
            nombre: googleUser.nombre,
            email: googleUser.email,
            googleId: googleUser.googleId,
            avatar: googleUser.avatar,
            password: null, // No tiene contraseña, usa Google
            telefono: '',
            fechaRegistro: new Date().toISOString(),
            direcciones: [],
            pedidos: []
        };
        users.push(user);
        Auth.saveUsers(users);
        
        // Enviar notificación por email
        sendRegistrationNotification(user);
    }
    
    // Crear sesión
    Auth.createSession(user);
    showNotification('¡Bienvenido ' + user.nombre + '!', 'success');
    closeAuthModals();
    
    // Cerrar modal de Google si existe
    const googleModal = document.getElementById('google-button-modal');
    if (googleModal) {
        googleModal.remove();
        document.body.style.overflow = '';
    }
    
    updateAuthUI();
}

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', initAuthUI);
