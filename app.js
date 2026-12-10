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

// Portales de facturación con sus enlaces y archivos de logo
export const PORTALES_FACTURACION = [
  {
    id: "costco",
    nombre: "Costco",
    url: "https://www3.costco.com.mx/facturacion?srsltid=AYCX9vIj9oW1nPU5yuF8kEVgwG67u_MLtSJK32p4ENMnYMxfx-CEjxJu",
    logo: "./LOGO COSTCO.jpeg"
  },
  {
    id: "walmart",
    nombre: "Walmart",
    url: "https://facturacion-clientes.walmart.com/",
    logo: "./LOGO WALMART.jpg"
  },
  {
    id: "lacomer",
    nombre: "La Comer",
    url: "https://www.lacomer.com.mx/emision-cfdiwebangular/#/lacomer",
    logo: "./LOGO COMER.jpg"
  },
  {
    id: "soriana",
    nombre: "Soriana",
    url: "https://www.soriana.com/facturacion-login?srsltid=AYCX9vLs48bsy6Z8-G2P4srPVyomtBdcuQ_maM5gOC4HHfOu6ghhcCWj",
    logo: "./LOGO SORIANA.jpg"
  },
  {
    id: "liverpool",
    nombre: "Liverpool",
    url: "https://facturacionclientes.liverpool.com.mx/inicio/&uid=liverpool",
    logo: "./LOGO LIVER.png"
  },
  {
    id: "palacio",
    nombre: "Palacio de Hierro",
    url: "https://palaciodehierro.cfdinova.com.mx/PortalFacturacionPH/",
    logo: "./LOGO PALACIO.jpg"
  },
  {
    id: "heb",
    nombre: "HEB",
    url: "https://facturacion.heb.com.mx/cli/",
    logo: "./LOGO HEB.png"
  },
  {
    id: "casaley",
    nombre: "Casa Ley",
    url: "https://aplicaciones.casaley.com.mx/facturacionelectronica/CapturaFacturacion.aspx?AspxAutoDetectCookieSupport=1",
    logo: "./LOGO LEY.jpg"
  },
  {
    id: "chedraui",
    nombre: "Chedraui",
    url: "https://www.chedraui.com.mx/www3.costco.com.mx/facturacion?_q=www3.costco.com.mx%2Ffacturacion&map=ft%2Cft&srsltid=AY6E963uAFzB2IeLJeFs5HyS_vhmMC-jX9NbUFGXmyrLt0PwNAbXTGBk",
    logo: "./LOGO CHEDRAUI.jpg"
  },
  {
    id: "citymarket",
    nombre: "City Market",
    url: "https://www.lacomer.com.mx/emision-cfdiwebangular/#/lacomer",
    logo: "./LOGO CITY.jpg"
  }
];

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

function formatearMoneda(valor) {
  const num = Number(valor || 0);
  return num.toLocaleString("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 });
}

function formatearFechaCorta(fechaStr) {
  if (!fechaStr) return "Sin fecha";
  const partes = String(fechaStr).split("-");
  if (partes.length === 3) {
    return `${partes[2]}/${partes[1]}/${partes[0]}`;
  }
  return fechaStr;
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
        name: file.name || "factura",
        mimeType: file.type || "application/octet-stream"
      });
    reader.onerror = () => reject(new Error("No se pudo leer el archivo seleccionado."));
    reader.readAsDataURL(file);
  });
}

function construirEnlaceWhatsApp(evento) {
  const telLimpio = String(evento.telefonoContratado || "").replace(/\D/g, "");
  const telefonoConCodigo = telLimpio.length === 10 ? `52${telLimpio}` : telLimpio;
  const lineamientos = [
    `*Planeación de Evento — ${evento.marca}*`,
    `• *Evento:* ${evento.titulo || "Evento"}`,
    `• *Tienda:* ${evento.tienda || "Por confirmar"}`,
    `• *Fecha:* ${formatearFechaCorta(evento.fecha)}`,
    `• *Presupuesto / Precio:* ${formatearMoneda(evento.precio)}`,
    `• *Persona contratada:* ${evento.personaContratada || "N/A"}`,
    `• *Planeación:* ${evento.notas || "Sin detalles"}`
  ].join("\n");

  const base = telefonoConCodigo
    ? `https://wa.me/${telefonoConCodigo}?text=`
    : "https://wa.me/?text=";
  return `${base}${encodeURIComponent(lineamientos)}`;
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

  const invoicePortalsGrid = document.getElementById("invoice-portals-grid");
  const brandFilterSelect = document.getElementById("exec-brand-filter");
  const executiveEventsGrid = document.getElementById("executive-events-grid");

  const invoiceModal = document.getElementById("invoice-modal");
  const modalInvoiceTitle = document.getElementById("modal-invoice-title");
  const modalInvoiceSubtitle = document.getElementById("modal-invoice-subtitle");
  const btnCloseModal = document.getElementById("btn-close-modal");
  const formModalInvoice = document.getElementById("form-modal-invoice");

  let usuarioActual = null;
  let eventosCache = [];
  let ticketsCache = [];
  let facturasCache = [];
  let eventoSeleccionadoParaFactura = null;
  let suscripciones = [];

  setVisible(formLogin, true, "flex");
  setVisible(formRegister, false, "flex");
  setVisible(dashboardView, false, "flex");
  setVisible(authView, true, "grid");
  setVisible(userAvatar, false, "block");
  setVisible(invoiceModal, false, "flex");

  // Renderizar tarjetas de portales de facturación con respaldo si no existe el archivo de logo
  if (invoicePortalsGrid) {
    invoicePortalsGrid.innerHTML = PORTALES_FACTURACION.map(
      (portal) => `
        <article class="portal-card">
          <div class="portal-logo-wrap">
            <img
              src="${escapeHtml(portal.logo)}"
              alt="${escapeHtml(portal.nombre)}"
              onerror="this.style.display='none'; this.nextElementSibling.style.display='block';"
            />
            <span class="portal-logo-fallback" style="display:none;">${escapeHtml(portal.nombre)}</span>
          </div>
          <span class="portal-title">${escapeHtml(portal.nombre)}</span>
          <a
            class="btn-facturar"
            href="${escapeHtml(portal.url)}"
            target="_blank"
            rel="noopener noreferrer"
          >Facturar ↗</a>
        </article>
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

  function buscarTicketParaEvento(evento) {
    return ticketsCache.find(
      (t) =>
        String(t.tienda || "").toLowerCase() === String(evento.tienda || "").toLowerCase() ||
        String(t.marca || "").toLowerCase() === String(evento.marca || "").toLowerCase()
    );
  }

  function buscarFacturaParaEvento(evento) {
    return facturasCache.find((f) => f.eventoId === evento.id);
  }

  function renderEjecutivoPlaneaciones() {
    if (!executiveEventsGrid) return;
    const filtroMarca = brandFilterSelect?.value || "TODAS";
    const filtrados =
      filtroMarca === "TODAS"
        ? eventosCache
        : eventosCache.filter((ev) => ev.marca === filtroMarca);

    if (!filtrados.length) {
      executiveEventsGrid.innerHTML = `<p class="empty-state">No hay planeaciones registradas para esta selección.</p>`;
      return;
    }

    executiveEventsGrid.innerHTML = filtrados
      .map((ev, idx) => {
        const codigo = ev.codigo || `ELC-${100 + idx}`;
        const marcaUpper = String(ev.marca || "ESTEE LAUDER").toUpperCase();
        const estadoTexto = ev.estado === "Verificado" ? "Verificado" : "Enviado";
        const waUrl = construirEnlaceWhatsApp(ev);
        const ticket = buscarTicketParaEvento(ev);
        const factura = buscarFacturaParaEvento(ev);
        const linkFactura = factura?.archivoDataUrl || factura?.enlaceFactura || "";

        return `
          <article class="plan-card" data-event-id="${escapeHtml(ev.id)}">
            <div class="plan-card-top">
              <span class="plan-code-badge">${escapeHtml(codigo)} · ${escapeHtml(marcaUpper)}</span>
              <span class="plan-status-pill">${escapeHtml(estadoTexto)}</span>
            </div>

            <div>
              <h4 class="plan-event-title">${escapeHtml(ev.titulo)}</h4>
              <p class="plan-submeta">
                ${escapeHtml(formatearFechaCorta(ev.fecha))} · Presupuesto: <strong>${escapeHtml(formatearMoneda(ev.precio))}</strong> · ${escapeHtml(ev.tienda)}
              </p>
            </div>

            <div class="plan-box">
              <span class="plan-box-label">Planeación del Supervisor:</span>
              <p class="plan-box-text">${escapeHtml(ev.notas)}</p>
            </div>

            <div class="plan-staff-row">
              <div>
                <span class="plan-box-label">Persona Contratada</span>
                <p class="plan-box-text">
                  <strong>${escapeHtml(ev.personaContratada || "Sin asignar")}</strong>
                  ${ev.telefonoContratado ? ` (${escapeHtml(ev.telefonoContratado)})` : ""}
                </p>
              </div>
              <a
                class="btn-wa-plan"
                href="${escapeHtml(waUrl)}"
                target="_blank"
                rel="noopener noreferrer"
                data-wa-event-id="${escapeHtml(ev.id)}"
              >
                Enviar Planeación
              </a>
            </div>

            <div class="plan-bottom-grid">
              <div class="plan-subslot">
                <span class="plan-slot-title">Ticket del Contratado</span>
                ${
                  ticket
                    ? `<div>
                        <p class="plan-box-text">Ticket #${escapeHtml(ticket.folio)} (${escapeHtml(formatearMoneda(ticket.monto))})</p>
                        ${
                          ticket.archivoDataUrl
                            ? `<a class="btn-download-sm" href="${escapeHtml(ticket.archivoDataUrl)}" download="${escapeHtml(ticket.archivoNombre || `ticket-${ticket.folio}`)}">Descargar</a>`
                            : `<span class="plan-slot-muted">Sin archivo adjunto</span>`
                        }
                      </div>`
                    : `<span class="plan-slot-muted">Aún no sube ticket</span>`
                }
              </div>

              <div class="plan-subslot">
                <span class="plan-slot-title">Factura para Descarga</span>
                ${
                  factura
                    ? `<div>
                        <p class="plan-box-text">Folio ${escapeHtml(factura.folio)} · ${escapeHtml(formatearMoneda(factura.monto))}</p>
                        <div class="record-actions" style="display:flex;gap:0.4rem;flex-wrap:wrap;margin-top:0.35rem;">
                          ${
                            linkFactura
                              ? `<a class="btn-download-sm" href="${escapeHtml(linkFactura)}" download="${escapeHtml(factura.archivoNombre || `${factura.folio}.pdf`)}" ${factura.archivoDataUrl ? "" : 'target="_blank" rel="noopener noreferrer"'}>Descargar</a>`
                              : ""
                          }
                          <button type="button" class="btn-outline btn-open-invoice-modal" data-event-id="${escapeHtml(ev.id)}">Actualizar</button>
                        </div>
                      </div>`
                    : `<button type="button" class="btn-upload-invoice btn-open-invoice-modal" data-event-id="${escapeHtml(ev.id)}">
                        ↑ Subir Factura
                      </button>`
                }
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  brandFilterSelect?.addEventListener("change", renderEjecutivoPlaneaciones);

  // Al enviar por WhatsApp, marcamos la planeación como Verificada si aún está pendiente
  executiveEventsGrid?.addEventListener("click", async (e) => {
    const waLink = e.target.closest("[data-wa-event-id]");
    if (waLink) {
      const eventId = waLink.dataset.waEventId;
      const evento = eventosCache.find((item) => item.id === eventId);
      if (evento && evento.estado !== "Verificado") {
        try {
          await updateDoc(doc(db, "eventos_planeacion", eventId), {
            estado: "Verificado",
            verificadoPor: usuarioActual?.email || "Ejecutivo",
            verificadoEn: serverTimestamp()
          });
        } catch (err) {
          console.error("No se pudo marcar como verificado:", err);
        }
      }
      return;
    }

    const btnModal = e.target.closest(".btn-open-invoice-modal");
    if (btnModal) {
      const eventId = btnModal.dataset.eventId;
      const evento = eventosCache.find((item) => item.id === eventId);
      if (!evento) return;

      eventoSeleccionadoParaFactura = evento;
      modalInvoiceSubtitle.textContent = `${evento.marca} — ${evento.titulo} (${evento.tienda})`;
      document.getElementById("modal-folio").value = `FAC-${Date.now().toString().slice(-5)}`;
      document.getElementById("modal-amount").value = evento.precio || "";
      document.getElementById("modal-url").value = "";
      document.getElementById("modal-file").value = "";
      setVisible(invoiceModal, true, "flex");
    }
  });

  btnCloseModal?.addEventListener("click", () => {
    eventoSeleccionadoParaFactura = null;
    setVisible(invoiceModal, false, "flex");
  });

  formModalInvoice?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!usuarioActual || !eventoSeleccionadoParaFactura) return;

    const btnSubmit = document.getElementById("btn-submit-modal-invoice");
    btnSubmit.disabled = true;

    try {
      const fileInput = document.getElementById("modal-file");
      const archivo = await leerArchivoComoDataUrl(fileInput?.files?.[0]);
      const enlaceUrl = document.getElementById("modal-url").value.trim();

      if (!archivo.dataUrl && !enlaceUrl) {
        throw new Error("Adjunta un archivo de factura o ingresa un enlace directo.");
      }

      await addDoc(collection(db, "facturas_emitidas"), {
        eventoId: eventoSeleccionadoParaFactura.id,
        marca: eventoSeleccionadoParaFactura.marca,
        tienda: eventoSeleccionadoParaFactura.tienda,
        folio: document.getElementById("modal-folio").value.trim(),
        monto: Number(document.getElementById("modal-amount").value || 0),
        archivoDataUrl: archivo.dataUrl,
        archivoNombre: archivo.name,
        enlaceFactura: enlaceUrl,
        emitidaPor: usuarioActual.displayName || usuarioActual.email,
        creadoEn: serverTimestamp()
      });

      eventoSeleccionadoParaFactura = null;
      setVisible(invoiceModal, false, "flex");
      mostrarAvisoPortal("Factura subida y habilitada para descarga.", "success");
    } catch (err) {
      console.error("Error al subir factura:", err);
      mostrarAvisoPortal(err.message || "No se pudo subir la factura.", "error");
    } finally {
      btnSubmit.disabled = false;
    }
  });

  function iniciarEscuchasEjecutivo() {
    limpiarEscuchas();

    suscripciones.push(
      onSnapshot(
        query(collection(db, "eventos_planeacion"), orderBy("creadoEn", "desc")),
        (snap) => {
          eventosCache = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          renderEjecutivoPlaneaciones();
        },
        (err) => console.error("Error escuchando planeaciones:", err)
      )
    );

    suscripciones.push(
      onSnapshot(
        query(collection(db, "tickets_counter"), orderBy("creadoEn", "desc")),
        (snap) => {
          ticketsCache = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          renderEjecutivoPlaneaciones();
        },
        (err) => console.error("Error escuchando tickets:", err)
      )
    );

    suscripciones.push(
      onSnapshot(
        query(collection(db, "facturas_emitidas"), orderBy("creadoEn", "desc")),
        (snap) => {
          facturasCache = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          renderEjecutivoPlaneaciones();
        },
        (err) => console.error("Error escuchando facturas:", err)
      )
    );
  }

  function limpiarEscuchas() {
    suscripciones.forEach((unsub) => {
      if (typeof unsub === "function") unsub();
    });
    suscripciones = [];
  }

  onAuthStateChanged(auth, async (user) => {
    if (user) {
      usuarioActual = user;
      const perfil = await sincronizarPerfilUsuario(user);
      const nombreFinal = perfil.nombre || user.displayName || user.email;
      const rolActivo = ROLES_SISTEMA.includes(perfil.rol) ? perfil.rol : "Ejecutivo Yello";

      userNameDisplay.textContent = nombreFinal;
      userRoleDisplay.textContent = `Perfil: ${rolActivo}`;
      if (topbarModuleBadge) topbarModuleBadge.textContent = rolActivo;
      welcomeName.textContent = nombreFinal;
      welcomeEmail.textContent = `Sesión iniciada como ${user.email}`;
      if (welcomeRoleDetail) {
        welcomeRoleDetail.textContent = `Perfil activo: ${rolActivo}`;
      }

      if (user.photoURL) {
        userAvatar.src = user.photoURL;
        setVisible(userAvatar, true, "block");
      } else {
        userAvatar.removeAttribute("src");
        setVisible(userAvatar, false, "block");
      }

      iniciarEscuchasEjecutivo();
      setVisible(authView, false, "grid");
      setVisible(dashboardView, true, "flex");
    } else {
      usuarioActual = null;
      limpiarEscuchas();
      setVisible(dashboardView, false, "flex");
      setVisible(authView, true, "grid");
    }
  });

  btnLogout.addEventListener("click", async () => {
    await signOut(auth);
  });
});
