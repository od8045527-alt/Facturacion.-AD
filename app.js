import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-analytics.js";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  collection,
  query,
  orderBy,
  onSnapshot,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-storage.js";

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./sw.js")
      .catch((err) => console.error("Error al registrar SW:", err));
  });
}

// Configuración del proyecto Firebase (facturacion-ad)
const firebaseConfig = {
  apiKey: "AIzaSyCNVOrP7jQ6-2ko10Cjg4Ifx4UiQtZo9sg",
  authDomain: "facturacion-ad.firebaseapp.com",
  projectId: "facturacion-ad",
  storageBucket: "facturacion-ad.firebasestorage.app",
  messagingSenderId: "852427782310",
  appId: "1:852427782310:web:3c42ade25d8e9db9f01c67",
  measurementId: "G-MVSZR7KPTS"
};

const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

export { app, analytics, auth, db, storage };

// Catálogo completo de perfiles del sistema
export const ROLES_SISTEMA = [
  "Supervisor",
  "Caunter manager",
  "Ejecutivo Yello",
  "Administrador General",
  "Administrador Yello"
];

// Perfiles permitidos exclusivamente en el registro público
const ROLES_REGISTRO_PUBLICO = ["Supervisor", "Caunter manager"];

// Marcas oficiales del sistema
export const MARCAS_PORTAL = [
  "Estee Lauder",
  "Clinique",
  "La mer",
  "Fragancias",
  "Kilian",
  "Le labo",
  "Tomford"
];

// Portales de facturación con enlaces exactos e imágenes adjuntas
export const PORTALES_FACTURACION = [
  {
    id: "costco",
    nombre: "Costco",
    url: "https://www3.costco.com.mx/facturacion?srsltid=AYCX9vIj9oW1nPU5yuF8kEVgwG67u_MLtSJK32p4ENMnYMxfx-CEjxJu",
    logo: "./image_9f877a.jpg"
  },
  {
    id: "walmart",
    nombre: "Walmart",
    url: "https://facturacion-clientes.walmart.com/",
    logo: "./image_9f8a62.png"
  },
  {
    id: "lacomer",
    nombre: "La comer",
    url: "https://www.lacomer.com.mx/emision-cfdiwebangular/#/lacomer",
    logo: "./image_9f8aa7.png"
  },
  {
    id: "soriana",
    nombre: "Soriana",
    url: "https://www.soriana.com/facturacion-login?srsltid=AYCX9vLs48bsy6Z8-G2P4srPVyomtBdcuQ_maM5gOC4HHfOu6ghhcCWj",
    logo: "./image_9f8b1d.png"
  },
  {
    id: "liverpool",
    nombre: "Liverpool",
    url: "https://facturacionclientes.liverpool.com.mx/inicio/&uid=liverpool",
    logo: "./image_9f8ded.png"
  },
  {
    id: "palacio",
    nombre: "Palacio de hierro",
    url: "https://palaciodehierro.cfdinova.com.mx/PortalFacturacionPH/",
    logo: "./image_9f8e41.png"
  },
  {
    id: "heb",
    nombre: "HEB",
    url: "https://facturacion.heb.com.mx/cli/",
    logo: "./image_9f8e80.png"
  },
  {
    id: "casaley",
    nombre: "Casa ley",
    url: "https://aplicaciones.casaley.com.mx/facturacionelectronica/CapturaFacturacion.aspx?AspxAutoDetectCookieSupport=1",
    logo: "./image_9f8ec5.png"
  },
  {
    id: "chedraui",
    nombre: "Chedraui",
    url: "https://www.chedraui.com.mx/www3.costco.com.mx/facturacion?_q=www3.costco.com.mx%2Ffacturacion&map=ft%2Cft&srsltid=AY6E963uAFzB2IeLJeFs5HyS_vhmMC-jX9NbUFGXmyrLt0PwNAbXTGBk",
    logo: "./image_9f8f04.png"
  },
  {
    id: "citymarket",
    nombre: "City Market",
    url: "https://www.lacomer.com.mx/emision-cfdiwebangular/#/lacomer",
    logo: "./image_9f9224.png"
  }
];

function resolverVistaPerfil(rol) {
  if (rol === "Caunter manager") return "counter";
  if (rol === "Supervisor") return "supervisor";
  // Ejecutivo Yello, Administrador General y Administrador Yello entran a la pantalla ejecutiva
  return "executive";
}

function normalizarRolRegistro(rolSeleccionado) {
  return ROLES_REGISTRO_PUBLICO.includes(rolSeleccionado)
    ? rolSeleccionado
    : "Supervisor";
}

function setVisible(el, visible, displayValue = "block") {
  if (!el) return;
  if (visible) {
    el.classList.remove("hidden");
    el.style.display = displayValue;
  } else {
    el.classList.add("hidden");
    el.style.display = "none";
  }
}

function escapeHtml(texto = "") {
  return String(texto)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function leerArchivoComoDataUrl(file, maxBytes = 750000) {
  return new Promise((resolve, reject) => {
    if (!file) {
      resolve({ dataUrl: "", name: "", mimeType: "" });
      return;
    }
    if (file.size > maxBytes) {
      reject(new Error("El archivo excede 750 KB. Usa un archivo más ligero o pega un enlace."));
      return;
    }
    const reader = new FileReader();
    reader.onload = () =>
      resolve({
        dataUrl: String(reader.result || ""),
        name: file.name || "archivo",
        mimeType: file.type || "application/octet-stream"
      });
    reader.onerror = () => reject(new Error("No se pudo leer el archivo seleccionado."));
    reader.readAsDataURL(file);
  });
}

function formatearMoneda(valor) {
  const num = Number(valor || 0);
  return num.toLocaleString("es-MX", { style: "currency", currency: "MXN" });
}

function construirEnlaceWhatsApp(evento) {
  const telLimpio = String(evento.telefonoContratado || "").replace(/\D/g, "");
  const telefonoConCodigo = telLimpio.length === 10 ? `52${telLimpio}` : telLimpio;
  const mensaje = [
    `*Planeación de Evento — ${evento.marca}*`,
    `• *Evento:* ${evento.titulo}`,
    `• *Tienda:* ${evento.tienda}`,
    `• *Fecha:* ${evento.fecha || "Por confirmar"}`,
    `• *Precio / Presupuesto:* ${formatearMoneda(evento.precio)}`,
    `• *Persona contratada:* ${evento.personaContratada || "N/A"}`,
    `• *Detalles:* ${evento.notas || "Sin observaciones adicionales"}`
  ].join("\n");

  const base = telefonoConCodigo
    ? `https://wa.me/${telefonoConCodigo}?text=`
    : "https://wa.me/?text=";
  return `${base}${encodeURIComponent(mensaje)}`;
}

function traducirErrorAuth(code) {
  const errores = {
    "auth/email-already-in-use": "Este correo ya está registrado. Inicia sesión o entra con Google.",
    "auth/invalid-email": "El formato del correo electrónico no es válido.",
    "auth/weak-password": "La contraseña debe tener al menos 6 caracteres.",
    "auth/invalid-credential": "Correo o contraseña incorrectos.",
    "auth/user-not-found": "No existe una cuenta registrada con este correo.",
    "auth/wrong-password": "La contraseña ingresada es incorrecta.",
    "auth/popup-closed-by-user": "Se cerró la ventana de Google antes de completar el acceso.",
    "auth/unauthorized-domain": "Agrega tu dominio en Firebase Console > Authentication > Dominios autorizados.",
    "auth/operation-not-allowed": "Activa Correo/Contraseña y Google en Firebase Console > Authentication > Sign-in method."
  };
  return errores[code] || `Error de autenticación (${code}).`;
}

async function sincronizarPerfilUsuario(user, { nombreManual = "", rolRegistro = null } = {}) {
  const userRef = doc(db, "usuarios", user.uid);
  const snap = await getDoc(userRef);
  const rolSeguroRegistro = normalizarRolRegistro(rolRegistro);

  if (!snap.exists()) {
    const nuevoPerfil = {
      uid: user.uid,
      nombre: nombreManual || user.displayName || "Usuario",
      email: user.email,
      fotoURL: user.photoURL || "",
      rol: rolSeguroRegistro,
      proveedor: user.providerData[0]?.providerId || "password",
      creadoEn: serverTimestamp(),
      ultimoAcceso: serverTimestamp()
    };
    await setDoc(userRef, nuevoPerfil);
    return nuevoPerfil;
  }

  const datosActuales = snap.data();
  const rolExistente = ROLES_SISTEMA.includes(datosActuales.rol)
    ? datosActuales.rol
    : rolSeguroRegistro;

  await setDoc(
    userRef,
    {
      rol: rolExistente,
      ultimoAcceso: serverTimestamp(),
      fotoURL: user.photoURL || datosActuales.fotoURL || ""
    },
    { merge: true }
  );

  return {
    ...datosActuales,
    rol: rolExistente
  };
}

document.addEventListener("DOMContentLoaded", () => {
  const splashScreen = document.getElementById("splash-screen");
  const splashVideo = document.getElementById("splash-video");
  const progressFill = document.getElementById("progress-fill");
  const progressPercent = document.getElementById("progress-percent");
  const progressLabel = document.getElementById("progress-label");
  const btnSkipIntro = document.getElementById("btn-skip-intro");

  const authView = document.getElementById("auth-view");
  const dashboardView = document.getElementById("dashboard-view");

  const tabLogin = document.getElementById("tab-login");
  const tabRegister = document.getElementById("tab-register");
  const formLogin = document.getElementById("form-login");
  const formRegister = document.getElementById("form-register");
  const regRoleSelect = document.getElementById("reg-role");
  const authTitle = document.getElementById("auth-title");
  const authSubtitle = document.getElementById("auth-subtitle");
  const authMessage = document.getElementById("auth-message");

  const btnGoogleLogin = document.getElementById("btn-google-login");
  const btnGoogleRegister = document.getElementById("btn-google-register");

  const topbarModuleBadge = document.getElementById("topbar-module-badge");
  const userAvatar = document.getElementById("user-avatar");
  const userNameDisplay = document.getElementById("user-name-display");
  const userRoleDisplay = document.getElementById("user-role-display");
  const welcomeName = document.getElementById("welcome-name");
  const welcomeEmail = document.getElementById("welcome-email");
  const welcomeRoleDetail = document.getElementById("welcome-role-detail");
  const portalFeedback = document.getElementById("portal-feedback");
  const btnLogout = document.getElementById("btn-logout");

  const viewSupervisor = document.getElementById("view-supervisor");
  const viewExecutive = document.getElementById("view-executive");
  const viewCounter = document.getElementById("view-counter");

  const formSupervisorEvent = document.getElementById("form-supervisor-event");
  const supervisorEventsList = document.getElementById("supervisor-events-list");

  const invoicePortalsGrid = document.getElementById("invoice-portals-grid");
  const executiveEventsList = document.getElementById("executive-events-list");
  const executiveTicketsList = document.getElementById("executive-tickets-list");
  const executiveInvoicesList = document.getElementById("executive-invoices-list");
  const formExecutiveInvoice = document.getElementById("form-executive-invoice");
  const execEventSelect = document.getElementById("exec-event-select");

  const formCounterTicket = document.getElementById("form-counter-ticket");
  const counterTicketsList = document.getElementById("counter-tickets-list");
  const counterInvoicesList = document.getElementById("counter-invoices-list");

  let usuarioActual = null;
  let rolActual = "Supervisor";
  let eventosCache = [];
  let ticketsCache = [];
  let facturasCache = [];
  let suscripcionesActivas = [];

  setVisible(formLogin, true, "flex");
  setVisible(formRegister, false, "flex");
  setVisible(dashboardView, false, "flex");
  setVisible(authView, true, "grid");
  setVisible(userAvatar, false, "block");

  // Renderizar tarjetas de portales de facturación
  if (invoicePortalsGrid) {
    invoicePortalsGrid.innerHTML = PORTALES_FACTURACION.map(
      (portal) => `
        <div class="portal-tile">
          <div class="portal-logo-box">
            <img src="${escapeHtml(portal.logo)}" alt="${escapeHtml(portal.nombre)}" />
          </div>
          <span class="portal-name">${escapeHtml(portal.nombre)}</span>
          <a
            class="portal-link-btn"
            href="${escapeHtml(portal.url)}"
            target="_blank"
            rel="noopener noreferrer"
          >Abrir portal →</a>
        </div>
      `
    ).join("");
  }

  let introCerrada = false;
  const inicioTiempo = performance.now();

  function actualizarEtiquetaProgreso(pct) {
    if (!progressLabel) return;
    if (pct < 40) progressLabel.textContent = "Preparando entorno";
    else if (pct < 85) progressLabel.textContent = "Conectando servicios";
    else progressLabel.textContent = "Listo para acceder";
  }

  function cerrarSplash() {
    if (introCerrada) return;
    introCerrada = true;
    progressFill.style.width = "100%";
    progressPercent.textContent = "100%";
    actualizarEtiquetaProgreso(100);
    splashScreen.classList.add("fade-out");
    setTimeout(() => {
      setVisible(splashScreen, false, "flex");
    }, 650);
  }

  const intervaloProgreso = setInterval(() => {
    if (introCerrada) {
      clearInterval(intervaloProgreso);
      return;
    }
    const duracionVideo = Number.isFinite(splashVideo.duration) && splashVideo.duration > 0
      ? splashVideo.duration
      : 10;
    const pctVideo = splashVideo.currentTime > 0
      ? (splashVideo.currentTime / duracionVideo) * 100
      : ((performance.now() - inicioTiempo) / 10000) * 100;

    const porcentaje = Math.min(100, Math.max(0, Math.round(pctVideo)));
    progressFill.style.width = `${porcentaje}%`;
    progressPercent.textContent = `${porcentaje}%`;
    actualizarEtiquetaProgreso(porcentaje);

    if (porcentaje >= 100) {
      clearInterval(intervaloProgreso);
      cerrarSplash();
    }
  }, 120);

  splashVideo.addEventListener("ended", cerrarSplash);
  splashVideo.addEventListener("error", cerrarSplash);
  btnSkipIntro.addEventListener("click", cerrarSplash);
  setTimeout(cerrarSplash, 10500);

  function mostrarMensaje(texto, tipo = "error") {
    authMessage.textContent = texto;
    authMessage.className = `auth-message ${tipo}`;
  }

  function mostrarAvisoPortal(texto, tipo = "success") {
    if (!portalFeedback) return;
    portalFeedback.textContent = texto;
    portalFeedback.className = `portal-feedback ${tipo}`;
  }

  function activarModo(modo) {
    authMessage.textContent = "";
    if (modo === "login") {
      tabLogin.classList.add("active");
      tabRegister.classList.remove("active");
      setVisible(formLogin, true, "flex");
      setVisible(formRegister, false, "flex");
      authTitle.textContent = "Iniciar Sesión";
      authSubtitle.textContent = "Ingresa tus credenciales para acceder al sistema.";
    } else {
      tabRegister.classList.add("active");
      tabLogin.classList.remove("active");
      setVisible(formRegister, true, "flex");
      setVisible(formLogin, false, "flex");
      authTitle.textContent = "Crear Cuenta";
      authSubtitle.textContent = "Regístrate como Supervisor o Caunter manager.";
    }
  }

  tabLogin.addEventListener("click", () => activarModo("login"));
  tabRegister.addEventListener("click", () => activarModo("register"));

  async function manejarAccesoGoogle(esRegistro = false) {
    btnGoogleLogin.disabled = true;
    btnGoogleRegister.disabled = true;
    mostrarMensaje("Conectando con Google...", "success");

    const rolElegido = esRegistro ? normalizarRolRegistro(regRoleSelect?.value) : "Supervisor";

    try {
      const resultado = await signInWithPopup(auth, googleProvider);
      await sincronizarPerfilUsuario(resultado.user, { rolRegistro: rolElegido });
      mostrarMensaje("Acceso concedido con Google.", "success");
    } catch (error) {
      console.error("Error Google Auth:", error);
      mostrarMensaje(traducirErrorAuth(error.code), "error");
    } finally {
      btnGoogleLogin.disabled = false;
      btnGoogleRegister.disabled = false;
    }
  }

  btnGoogleLogin.addEventListener("click", () => manejarAccesoGoogle(false));
  btnGoogleRegister.addEventListener("click", () => manejarAccesoGoogle(true));

  formLogin.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;
    const btnSubmit = document.getElementById("btn-login-submit");

    btnSubmit.disabled = true;
    mostrarMensaje("Verificando credenciales...", "success");

    try {
      const credencial = await signInWithEmailAndPassword(auth, email, password);
      await sincronizarPerfilUsuario(credencial.user);
    } catch (error) {
      console.error("Error Login:", error);
      mostrarMensaje(traducirErrorAuth(error.code), "error");
    } finally {
      btnSubmit.disabled = false;
    }
  });

  formRegister.addEventListener("submit", async (e) => {
    e.preventDefault();
    const nombre = document.getElementById("reg-name").value.trim();
    const rolRegistro = normalizarRolRegistro(regRoleSelect?.value);
    const email = document.getElementById("reg-email").value.trim();
    const password = document.getElementById("reg-password").value;
    const btnSubmit = document.getElementById("btn-register-submit");

    btnSubmit.disabled = true;
    mostrarMensaje("Creando tu cuenta...", "success");

    try {
      const credencial = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(credencial.user, { displayName: nombre });
      await sincronizarPerfilUsuario(credencial.user, {
        nombreManual: nombre,
        rolRegistro
      });
      mostrarMensaje("Cuenta creada. Entrando...", "success");
    } catch (error) {
      console.error("Error Registro:", error);
      mostrarMensaje(traducirErrorAuth(error.code), "error");
    } finally {
      btnSubmit.disabled = false;
    }
  });

  function mostrarPantallaPorPerfil(rol) {
    const vista = resolverVistaPerfil(rol);
    setVisible(viewSupervisor, vista === "supervisor", "flex");
    setVisible(viewExecutive, vista === "executive", "flex");
    setVisible(viewCounter, vista === "counter", "flex");

    if (topbarModuleBadge) {
      topbarModuleBadge.textContent = rol;
    }
  }

  function renderSupervisorEvents() {
    if (!supervisorEventsList) return;
    if (!eventosCache.length) {
      supervisorEventsList.innerHTML = `<p class="empty-state">Aún no hay eventos o planeaciones programadas.</p>`;
      return;
    }

    supervisorEventsList.innerHTML = eventosCache
      .map((ev) => {
        const verificado = ev.estado === "Verificado";
        return `
          <div class="record-item">
            <div class="record-top">
              <span class="record-title">${escapeHtml(ev.titulo)}</span>
              <span class="record-badge ${verificado ? "verified" : ""}">${escapeHtml(ev.estado || "Pendiente")}</span>
            </div>
            <p class="record-meta">
              <strong>Marca:</strong> ${escapeHtml(ev.marca)} ·
              <strong>Tienda:</strong> ${escapeHtml(ev.tienda)} ·
              <strong>Fecha:</strong> ${escapeHtml(ev.fecha || "N/A")} ·
              <strong>Precio:</strong> ${escapeHtml(formatearMoneda(ev.precio))}
            </p>
            <p class="record-meta">
              <strong>Contratado:</strong> ${escapeHtml(ev.personaContratada)} (${escapeHtml(ev.telefonoContratado || "Sin teléfono")})
            </p>
            <p class="record-notes">${escapeHtml(ev.notas)}</p>
          </div>
        `;
      })
      .join("");
  }

  function renderExecutivePanel() {
    if (execEventSelect) {
      const valorPrevio = execEventSelect.value;
      execEventSelect.innerHTML =
        `<option value="">— Seleccionar evento —</option>` +
        eventosCache
          .map(
            (ev) =>
              `<option value="${escapeHtml(ev.id)}">${escapeHtml(ev.marca)} — ${escapeHtml(ev.titulo)} (${escapeHtml(ev.tienda)})</option>`
          )
          .join("");
      if (valorPrevio) execEventSelect.value = valorPrevio;
    }

    if (executiveEventsList) {
      if (!eventosCache.length) {
        executiveEventsList.innerHTML = `<p class="empty-state">No hay planeaciones subidas por Supervisor.</p>`;
      } else {
        executiveEventsList.innerHTML = eventosCache
          .map((ev) => {
            const verificado = ev.estado === "Verificado";
            const waUrl = construirEnlaceWhatsApp(ev);
            return `
              <div class="record-item">
                <div class="record-top">
                  <span class="record-title">${escapeHtml(ev.titulo)}</span>
                  <span class="record-badge ${verificado ? "verified" : ""}">${escapeHtml(ev.estado || "Pendiente")}</span>
                </div>
                <p class="record-meta">
                  <strong>Marca:</strong> ${escapeHtml(ev.marca)} ·
                  <strong>Tienda:</strong> ${escapeHtml(ev.tienda)} ·
                  <strong>Fecha:</strong> ${escapeHtml(ev.fecha || "N/A")} ·
                  <strong>Precio:</strong> ${escapeHtml(formatearMoneda(ev.precio))}
                </p>
                <p class="record-meta">
                  <strong>Persona contratada:</strong> ${escapeHtml(ev.personaContratada)} ·
                  <strong>WhatsApp:</strong> ${escapeHtml(ev.telefonoContratado || "No capturado")}
                </p>
                <p class="record-notes">${escapeHtml(ev.notas)}</p>
                <div class="record-actions">
                  ${
                    !verificado
                      ? `<button type="button" class="btn-outline btn-verify-event" data-event-id="${escapeHtml(ev.id)}">Verificar planeación</button>`
                      : ""
                  }
                  <a class="btn-whatsapp" href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer">
                    Enviar por WhatsApp
                  </a>
                </div>
              </div>
            `;
          })
          .join("");
      }
    }

    if (executiveTicketsList) {
      if (!ticketsCache.length) {
        executiveTicketsList.innerHTML = `<p class="empty-state">No hay tickets pendientes de Caunter manager.</p>`;
      } else {
        executiveTicketsList.innerHTML = ticketsCache
          .map((t) => {
            const facturado = t.estado === "Facturado";
            return `
              <div class="record-item">
                <div class="record-top">
                  <span class="record-title">Ticket #${escapeHtml(t.folio)} — ${escapeHtml(t.marca)}</span>
                  <span class="record-badge ${facturado ? "verified" : ""}">${escapeHtml(t.estado || "Pendiente")}</span>
                </div>
                <p class="record-meta">
                  <strong>Tienda:</strong> ${escapeHtml(t.tienda)} ·
                  <strong>Importe:</strong> ${escapeHtml(formatearMoneda(t.monto))} ·
                  <strong>Por:</strong> ${escapeHtml(t.creadoPorNombre || "Caunter manager")}
                </p>
                ${t.notas ? `<p class="record-notes">${escapeHtml(t.notas)}</p>` : ""}
                ${
                  t.archivoDataUrl && String(t.archivoMime || "").startsWith("image/")
                    ? `<img class="record-preview-img" src="${escapeHtml(t.archivoDataUrl)}" alt="Ticket ${escapeHtml(t.folio)}" />`
                    : ""
                }
                <div class="record-actions">
                  ${
                    t.archivoDataUrl
                      ? `<a class="btn-outline" href="${escapeHtml(t.archivoDataUrl)}" download="${escapeHtml(t.archivoNombre || `ticket-${t.folio}`)}">Descargar ticket</a>`
                      : ""
                  }
                  <button type="button" class="btn-outline btn-use-ticket" data-ticket-id="${escapeHtml(t.id)}">
                    Tomar para facturar
                  </button>
                </div>
              </div>
            `;
          })
          .join("");
      }
    }

    renderInvoicesList(executiveInvoicesList);
  }

  function renderCounterPanel() {
    if (counterTicketsList) {
      const misTickets = usuarioActual
        ? ticketsCache.filter((t) => t.creadoPorUid === usuarioActual.uid)
        : ticketsCache;

      if (!misTickets.length) {
        counterTicketsList.innerHTML = `<p class="empty-state">Todavía no has subido tickets.</p>`;
      } else {
        counterTicketsList.innerHTML = misTickets
          .map((t) => {
            const facturado = t.estado === "Facturado";
            return `
              <div class="record-item">
                <div class="record-top">
                  <span class="record-title">Ticket #${escapeHtml(t.folio)} — ${escapeHtml(t.marca)}</span>
                  <span class="record-badge ${facturado ? "verified" : ""}">${escapeHtml(t.estado || "Enviado a Ejecutivo")}</span>
                </div>
                <p class="record-meta">
                  <strong>Tienda:</strong> ${escapeHtml(t.tienda)} ·
                  <strong>Importe:</strong> ${escapeHtml(formatearMoneda(t.monto))}
                </p>
                ${t.notas ? `<p class="record-notes">${escapeHtml(t.notas)}</p>` : ""}
              </div>
            `;
          })
          .join("");
      }
    }

    renderInvoicesList(counterInvoicesList);
  }

  function renderInvoicesList(container) {
    if (!container) return;
    if (!facturasCache.length) {
      container.innerHTML = `<p class="empty-state">Aún no hay facturas publicadas para descarga.</p>`;
      return;
    }

    container.innerHTML = facturasCache
      .map((f) => {
        const hrefDescarga = f.archivoDataUrl || f.enlaceFactura || "";
        return `
          <div class="record-item">
            <div class="record-top">
              <span class="record-title">Factura ${escapeHtml(f.folio)}</span>
              <span class="record-badge verified">Disponible</span>
            </div>
            <p class="record-meta">
              <strong>Marca:</strong> ${escapeHtml(f.marca || "General")} ·
              <strong>Tienda:</strong> ${escapeHtml(f.tienda || "General")} ·
              <strong>Monto:</strong> ${escapeHtml(formatearMoneda(f.monto))}
            </p>
            ${
              hrefDescarga
                ? `<div class="record-actions">
                    <a
                      class="btn-gold"
                      href="${escapeHtml(hrefDescarga)}"
                      download="${escapeHtml(f.archivoNombre || `${f.folio}.pdf`)}"
                      ${f.archivoDataUrl ? "" : 'target="_blank" rel="noopener noreferrer"'}
                    >
                      <span>Descargar factura</span>
                    </a>
                  </div>`
                : ""
            }
          </div>
        `;
      })
      .join("");
  }

  function iniciarEscuchasFirestore() {
    limpiarEscuchasFirestore();

    const qEventos = query(collection(db, "eventos_planeacion"), orderBy("creadoEn", "desc"));
    const qTickets = query(collection(db, "tickets_counter"), orderBy("creadoEn", "desc"));
    const qFacturas = query(collection(db, "facturas_emitidas"), orderBy("creadoEn", "desc"));

    suscripcionesActivas.push(
      onSnapshot(
        qEventos,
        (snap) => {
          eventosCache = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          renderSupervisorEvents();
          renderExecutivePanel();
        },
        (err) => console.error("Error escuchando eventos:", err)
      )
    );

    suscripcionesActivas.push(
      onSnapshot(
        qTickets,
        (snap) => {
          ticketsCache = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          renderExecutivePanel();
          renderCounterPanel();
        },
        (err) => console.error("Error escuchando tickets:", err)
      )
    );

    suscripcionesActivas.push(
      onSnapshot(
        qFacturas,
        (snap) => {
          facturasCache = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          renderExecutivePanel();
          renderCounterPanel();
        },
        (err) => console.error("Error escuchando facturas:", err)
      )
    );
  }

  function limpiarEscuchasFirestore() {
    suscripcionesActivas.forEach((unsub) => {
      if (typeof unsub === "function") unsub();
    });
    suscripcionesActivas = [];
  }

  // Guardar planeación y evento (Supervisor)
  formSupervisorEvent?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!usuarioActual) return;

    const btn = document.getElementById("btn-save-event");
    btn.disabled = true;

    try {
      const nuevoEvento = {
        marca: document.getElementById("sup-brand").value,
        tienda: document.getElementById("sup-store").value,
        titulo: document.getElementById("sup-event-title").value.trim(),
        fecha: document.getElementById("sup-event-date").value,
        precio: Number(document.getElementById("sup-price").value || 0),
        personaContratada: document.getElementById("sup-staff-name").value.trim(),
        telefonoContratado: document.getElementById("sup-staff-phone").value.trim(),
        notas: document.getElementById("sup-plan-notes").value.trim(),
        estado: "Pendiente verificación",
        creadoPorUid: usuarioActual.uid,
        creadoPorNombre: usuarioActual.displayName || usuarioActual.email,
        creadoEn: serverTimestamp()
      };

      await addDoc(collection(db, "eventos_planeacion"), nuevoEvento);
      formSupervisorEvent.reset();
      mostrarAvisoPortal("Planeación y evento guardados correctamente.", "success");
    } catch (err) {
      console.error("Error al guardar evento:", err);
      mostrarAvisoPortal(err.message || "No se pudo guardar el evento.", "error");
    } finally {
      btn.disabled = false;
    }
  });

  // Acciones del Ejecutivo en lista de eventos y tickets
  executiveEventsList?.addEventListener("click", async (e) => {
    const btnVerify = e.target.closest(".btn-verify-event");
    if (!btnVerify) return;
    const eventId = btnVerify.dataset.eventId;
    if (!eventId) return;

    btnVerify.disabled = true;
    try {
      await updateDoc(doc(db, "eventos_planeacion", eventId), {
        estado: "Verificado",
        verificadoPor: usuarioActual?.email || "Ejecutivo",
        verificadoEn: serverTimestamp()
      });
      mostrarAvisoPortal("Planeación marcada como verificada.", "success");
    } catch (err) {
      console.error("Error al verificar planeación:", err);
      mostrarAvisoPortal("No se pudo actualizar la verificación.", "error");
      btnVerify.disabled = false;
    }
  });

  executiveTicketsList?.addEventListener("click", (e) => {
    const btnTomar = e.target.closest(".btn-use-ticket");
    if (!btnTomar) return;
    const ticket = ticketsCache.find((item) => item.id === btnTomar.dataset.ticketId);
    if (!ticket) return;

    const folioInput = document.getElementById("exec-folio");
    const amountInput = document.getElementById("exec-amount");
    if (folioInput) folioInput.value = `FAC-${ticket.folio}`;
    if (amountInput) amountInput.value = ticket.monto || "";
    mostrarAvisoPortal(`Datos del ticket #${ticket.folio} cargados en el formulario de factura.`, "success");
  });

  // Publicar factura para descarga (Ejecutivo)
  formExecutiveInvoice?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!usuarioActual) return;

    const btn = document.getElementById("btn-upload-invoice");
    btn.disabled = true;

    try {
      const fileInput = document.getElementById("exec-file-input");
      const archivoLeido = await leerArchivoComoDataUrl(fileInput?.files?.[0]);
      const enlaceManual = document.getElementById("exec-invoice-url").value.trim();

      if (!archivoLeido.dataUrl && !enlaceManual) {
        throw new Error("Adjunta un archivo de factura o ingresa un enlace de descarga.");
      }

      const eventoVinculado = eventosCache.find((ev) => ev.id === execEventSelect?.value);

      await addDoc(collection(db, "facturas_emitidas"), {
        folio: document.getElementById("exec-folio").value.trim(),
        monto: Number(document.getElementById("exec-amount").value || 0),
        marca: eventoVinculado?.marca || "Estee Lauder",
        tienda: eventoVinculado?.tienda || "General",
        eventoId: eventoVinculado?.id || "",
        archivoDataUrl: archivoLeido.dataUrl,
        archivoNombre: archivoLeido.name,
        enlaceFactura: enlaceManual,
        emitidaPor: usuarioActual.displayName || usuarioActual.email,
        creadoEn: serverTimestamp()
      });

      formExecutiveInvoice.reset();
      mostrarAvisoPortal("Factura publicada y lista para descarga.", "success");
    } catch (err) {
      console.error("Error al publicar factura:", err);
      mostrarAvisoPortal(err.message || "No se pudo publicar la factura.", "error");
    } finally {
      btn.disabled = false;
    }
  });

  // Subir ticket para que el Ejecutivo haga la factura (Caunter manager)
  formCounterTicket?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!usuarioActual) return;

    const btn = document.getElementById("btn-submit-ticket");
    btn.disabled = true;

    try {
      const fileInput = document.getElementById("cm-ticket-file");
      const archivoLeido = await leerArchivoComoDataUrl(fileInput?.files?.[0]);

      await addDoc(collection(db, "tickets_counter"), {
        marca: document.getElementById("cm-brand").value,
        tienda: document.getElementById("cm-store").value,
        folio: document.getElementById("cm-ticket-folio").value.trim(),
        monto: Number(document.getElementById("cm-ticket-amount").value || 0),
        notas: document.getElementById("cm-ticket-notes").value.trim(),
        archivoDataUrl: archivoLeido.dataUrl,
        archivoNombre: archivoLeido.name,
        archivoMime: archivoLeido.mimeType,
        estado: "Enviado a Ejecutivo",
        creadoPorUid: usuarioActual.uid,
        creadoPorNombre: usuarioActual.displayName || usuarioActual.email,
        creadoEn: serverTimestamp()
      });

      formCounterTicket.reset();
      mostrarAvisoPortal("Ticket enviado al Ejecutivo para facturación.", "success");
    } catch (err) {
      console.error("Error al subir ticket:", err);
      mostrarAvisoPortal(err.message || "No se pudo enviar el ticket.", "error");
    } finally {
      btn.disabled = false;
    }
  });

  onAuthStateChanged(auth, async (user) => {
    if (user) {
      usuarioActual = user;
      const perfil = await sincronizarPerfilUsuario(user);
      const nombreFinal = perfil.nombre || user.displayName || user.email;
      rolActual = ROLES_SISTEMA.includes(perfil.rol) ? perfil.rol : "Supervisor";

      userNameDisplay.textContent = nombreFinal;
      userRoleDisplay.textContent = `Perfil: ${rolActual}`;
      welcomeName.textContent = nombreFinal;
      welcomeEmail.textContent = `Sesión iniciada como ${user.email}`;
      if (welcomeRoleDetail) {
        welcomeRoleDetail.textContent = `Perfil activo: ${rolActual}`;
      }

      if (user.photoURL) {
        userAvatar.src = user.photoURL;
        setVisible(userAvatar, true, "block");
      } else {
        userAvatar.removeAttribute("src");
        setVisible(userAvatar, false, "block");
      }

      mostrarPantallaPorPerfil(rolActual);
      iniciarEscuchasFirestore();

      setVisible(authView, false, "grid");
      setVisible(dashboardView, true, "flex");
    } else {
      usuarioActual = null;
      limpiarEscuchasFirestore();
      setVisible(dashboardView, false, "flex");
      setVisible(authView, true, "grid");
    }
  });

  btnLogout.addEventListener("click", async () => {
    await signOut(auth);
  });
});
