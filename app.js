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

  const userAvatar = document.getElementById("user-avatar");
  const userNameDisplay = document.getElementById("user-name-display");
  const userRoleDisplay = document.getElementById("user-role-display");
  const welcomeName = document.getElementById("welcome-name");
  const welcomeEmail = document.getElementById("welcome-email");
  const welcomeRoleDetail = document.getElementById("welcome-role-detail");
  const btnLogout = document.getElementById("btn-logout");

  setVisible(formLogin, true, "flex");
  setVisible(formRegister, false, "flex");
  setVisible(dashboardView, false, "flex");
  setVisible(authView, true, "grid");
  setVisible(userAvatar, false, "block");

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

  onAuthStateChanged(auth, async (user) => {
    if (user) {
      const perfil = await sincronizarPerfilUsuario(user);
      const nombreFinal = perfil.nombre || user.displayName || user.email;
      const rolActivo = ROLES_SISTEMA.includes(perfil.rol) ? perfil.rol : "Supervisor";

      userNameDisplay.textContent = nombreFinal;
      userRoleDisplay.textContent = `Perfil: ${rolActivo}`;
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

      setVisible(authView, false, "grid");
      setVisible(dashboardView, true, "flex");
    } else {
      setVisible(dashboardView, false, "flex");
      setVisible(authView, true, "grid");
    }
  });

  btnLogout.addEventListener("click", async () => {
    await signOut(auth);
  });
});
