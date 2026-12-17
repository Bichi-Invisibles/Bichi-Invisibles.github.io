console.info("BICHI · versión 09-12-2026 · araña tigre (primera versión)");
// ---------- Estado del juego ----------
// Aquí guardamos todo lo que cambia durante la partida
const estado = {
  monedas: 0,
  regaloEntregado: false,
  esponjaSeleccionada: false,
  limpiezaCompleta: false,
  inventario: {},         // objetos comprados, por ejemplo: { "semillas-manzanilla": 1 }
  puedePlantar: false,        // true mientras el pololo pide plantar las semillas
  regaderaEnInventario: false,
  regaderaUsable: false,
  regaderaSeleccionada: false,
  tutorialTerminado: false,   // pasa a true cuando florece la manzanilla y termina el tutorial
  rosaComprada: false,
  aranaListo: false,              // la araña tigre ya se presentó
  finDemoMostrado: false,         // ya se mostró el mensaje final de la demo
  semillasCompradas: {},          // plantas ya compradas (cada una se compra una sola vez)
  puedeComprarManzanilla: false,  // el botón de la manzanilla se abre solo cuando el pololo lo indica
  manzanillaComprada: false,
  semillaSeleccionada: null,      // id de la semilla que el jugador tiene "en la mano"
  especiesPlantadas: [],          // para las misiones
  misionActual: 0,
  macetasColocadas: 0,            // macetas nuevas ya puestas en el piso
  plantasPlantadas: 0,            // cuántas plantas se han plantado en total (la 3ª atrae a la chinita y la 4ª al pulgón)
  tiendaAmpliada: false           // pasa a true cuando se descubre al abejorro en el diario: se desbloquean macetas, tierra y pasiflora
};

// Lugares del piso donde se pueden poner macetas nuevas (x e y = punto de la base de la maceta, en cqw)
const LUGARES_MACETAS = [
  { x: 30,   y: 30.5 },
  { x: 43.5, y: 30.5 },
  { x: 57,   y: 30.5 },
  { x: 70.5, y: 30.5 },
  { x: 21,   y: 47 },  // al frente, a la izquierda (sobre el menú de abajo y fuera del follaje)
  { x: 80,   y: 47 }   // al frente, a la derecha (sobre el menú de abajo y fuera del follaje)
];

function mostrarMonedas() {
  document.getElementById("saldo-cantidad").textContent = estado.monedas;
}

mostrarMonedas();

// El saldo "salta" y muestra un +N flotando, para que se note que sumó
function animarSaldo(cantidad) {
  const saldo = document.getElementById("saldo");
  saldo.classList.remove("saldo-suma");
  void saldo.offsetWidth;
  saldo.classList.add("saldo-suma");
  const aviso = document.createElement("span");
  aviso.className = "saldo-aviso";
  aviso.textContent = "+" + cantidad;
  saldo.appendChild(aviso);
  setTimeout(() => aviso.remove(), 1600);
}

// ---------- Productos de la tienda ----------
// Para agregar un producto, copia una línea y cambia sus datos.
//  - disponible: true si ya se puede comprar
//  - disponibleSi: (opcional) función que dice cuándo se puede comprar; reemplaza a "disponible"
//  - etiquetaNo: (opcional) texto del botón cuando no se puede comprar
//  - Los precios son PROVISORIOS, excepto el de la manzanilla (2 BP)
const PRODUCTOS = [
  { id: "saco-tierra",         nombre: "Saco de tierra",       precio: 3,  tipo: "herramienta", imagen: "assets/tienda/saco-tierra.png",         disponible: false,
    // 1 saco llena 1 maceta; se desbloquea al descubrir al abejorro
    disponibleSi: () => estado.tiendaAmpliada },
  { id: "maceta-terracota",    nombre: "Maceta de terracota",  precio: 4,  tipo: "herramienta", imagen: "assets/tienda/maceta-terracota.png",    disponible: false,
    // Solo se pueden comprar tantas como lugares libres hay en el piso (LUGARES_MACETAS)
    disponibleSi: () => estado.tiendaAmpliada && (estado.macetasColocadas + (estado.inventario["maceta-terracota"] || 0)) < LUGARES_MACETAS.length,
    etiquetaNo: () => (estado.tiendaAmpliada ? "Sin espacio" : "Comprar") },
  { id: "maceta-ceramica",     nombre: "Maceta de cerámica",   precio: 6,  tipo: "herramienta", imagen: "assets/tienda/maceta-ceramica.png",     disponible: false },
  { id: "jardinera",           nombre: "Jardinera",            precio: 8,  tipo: "herramienta", imagen: "assets/tienda/jardinera.png",           disponible: false },
  { id: "jardinera-madera",    nombre: "Jardinera de madera",  precio: 10, tipo: "herramienta", imagen: "assets/tienda/jardinera-madera.png",    disponible: false },
  { id: "semillas-manzanilla", nombre: "Manzanilla",           precio: 2,  tipo: "semilla",     imagen: "assets/tienda/semillas-manzanilla.png", disponible: false,
    // Solo se puede comprar cuando el pololo lo indica, y una sola vez
    disponibleSi: () => estado.puedeComprarManzanilla,
    etiquetaNo: () => "Comprar" },
  { id: "semillas-rosa",       nombre: "Rosa",                 precio: 4,  tipo: "semilla",     imagen: "assets/tienda/semillas-rosa.png",       disponible: false,
    // Se desbloquea al terminar el tutorial y se compra una sola vez (hay una sola maceta libre)
    disponibleSi: () => estado.tutorialTerminado && !estado.rosaComprada,
    etiquetaNo: () => "Comprar" },
  // Desde aquí, todas se desbloquean junto con las macetas y la tierra; ordenadas de la más barata a la más cara
  { id: "semillas-calle-calle", nombre: "Calle-calle chilena", precio: 5, tipo: "semilla", imagen: "assets/tienda/semillas-calle-calle.png", disponible: false,
    disponibleSi: () => estado.tiendaAmpliada },
  { id: "semillas-pasiflora", nombre: "Pasiflora", precio: 6, tipo: "semilla", imagen: "assets/tienda/semillas-pasiflora.png", disponible: false,
    disponibleSi: () => estado.tiendaAmpliada },
  { id: "semillas-lavanda", nombre: "Lavanda", precio: 10, tipo: "semilla", imagen: "assets/tienda/semillas-lavanda.png", disponible: false,
    disponibleSi: () => estado.tiendaAmpliada },
  { id: "semillas-malamadre", nombre: "Malamadre", precio: 13, tipo: "semilla", imagen: "assets/tienda/semillas-malamadre.png", disponible: false,
    disponibleSi: () => estado.tiendaAmpliada },
  { id: "semillas-salvia-chilena", nombre: "Salvia chilena", precio: 15, tipo: "semilla", imagen: "assets/tienda/semillas-salvia-chilena.png", disponible: false,
    disponibleSi: () => estado.tiendaAmpliada },
  { id: "semillas-lengua-de-suegra", nombre: "Lengua de suegra", precio: 20, tipo: "semilla", imagen: "assets/tienda/semillas-lengua-de-suegra.png", disponible: false,
    disponibleSi: () => estado.tiendaAmpliada }
];

// Objetos que NO se compran en la tienda pero sí van al inventario
const OBJETOS_EXTRA = [
  { id: "regadera", nombre: "Regadera", imagen: "assets/plantas/regadera.png", sinCantidad: true }
];

// ---------- Carga de imágenes ----------
// Se descargan en la primera carga (inicio -> niveles)
const RECURSOS_NIVELES = [
  "assets/fondos/fondo-inicio.gif",
  "assets/niveles/nivel-balcon.png",
  "assets/niveles/nivel-patio.png"
];

// Se descargan en la segunda carga (niveles -> juego)
const RECURSOS_JUEGO = [
  "assets/escenarios/balcon-sucio.png",
  "assets/escenarios/balcon-limpio.png",
  "assets/objetos/esponja.webp",
  "assets/pololo/pololo-cuerpo.png",
  "assets/pololo/pololo-ala-izq.png",
  "assets/pololo/pololo-ala-der.png",
  "assets/pololo/pololo-parpados.png",
  "assets/iconos/icono-tienda.png",
  "assets/iconos/icono-enciclopedia.png",
  "assets/iconos/icono-hotel.png",
  "assets/iconos/icono-bichipeso.png",
  "assets/iconos/icono-flecha.png",
  "assets/pololo/pololo-vuelo.png",
  "assets/abejorro/abejorro-vuelo.png",
  "assets/abejorro/abejorro-cuerpo.png",
  "assets/abejorro/abejorro-alas-izq.png",
  "assets/abejorro/abejorro-alas-der.png",
  "assets/plantas/rosa-mediana.png",
  "assets/plantas/rosa-sed.png",
  "assets/plantas/rosa-flor.png",
  "assets/enciclopedia/libro-abierto.png",
  "assets/enciclopedia/libro-cerrado.png",
  "assets/pololo/pololo-registro.png",
  "assets/plantas/rosa-marchita.png",
  "assets/plantas/manzanilla-marchita.png",
  "assets/plantas/maceta-vacia.png",
  "assets/plantas/maceta-sin-tierra.png",
  "assets/plantas/pasiflora-mediana.png",
  "assets/plantas/pasiflora-sed.png",
  "assets/plantas/pasiflora-flor.png",
  "assets/plantas/pasiflora-marchita.png",
  "assets/plantas/manzanilla-pequena.png",
  "assets/plantas/manzanilla-mediana.png",
  "assets/plantas/manzanilla-mediana-sed.png",
  "assets/plantas/manzanilla-grande.png",
  "assets/plantas/icono-gota.png",
  "assets/plantas/regadera.png",
  ...PRODUCTOS.map((producto) => producto.imagen)
];

// Tiempo mínimo de cada pantalla de carga, en milisegundos (5000 = 5 segundos)
const TIEMPO_MINIMO_CARGA = /[?&]dev\b/.test(window.location.search) ? 600 : 5000;   // en modo ?dev la carga es rápida

// Descarga una imagen y avisa cuando terminó (aunque falle, para no quedarse pegado)
function cargarImagen(ruta) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve();
    img.onerror = () => {
      console.warn("No se pudo cargar:", ruta);
      resolve();
    };
    img.src = ruta;
  });
}

// Espera una cantidad de milisegundos
function esperar(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Deja el GIF de carga listo de antemano, para que aparezca al tiro
cargarImagen("assets/iconos/icono-carga.gif");

// ---------- Pantallas ----------
const portada = document.getElementById("portada");
const niveles = document.getElementById("niveles");
const carga = document.getElementById("carga");
const partida = document.getElementById("partida");

const botonJugar = document.getElementById("btn-jugar");
const botonBalcon = document.getElementById("btn-nivel-balcon");

// Pasa de una pantalla a otra mostrando la carga en el medio
async function irConCarga(desde, hacia, recursos) {
  desde.hidden = true;
  carga.hidden = false;

  // Esperamos las dos cosas: que carguen las imágenes y el tiempo mínimo
  await Promise.all([
    Promise.all(recursos.map(cargarImagen)),
    esperar(TIEMPO_MINIMO_CARGA)
  ]);

  carga.hidden = true;
  hacia.hidden = false;
}

// Play: inicio -> carga -> niveles
botonJugar.addEventListener("click", async () => {
  botonJugar.disabled = true; // evita doble clic
  await irConCarga(portada, niveles, RECURSOS_NIVELES);
  botonJugar.disabled = false;
});

// Balcón: niveles -> carga -> partida (y empieza el tutorial)
async function entrarAlBalcon() {
  botonBalcon.disabled = true; // evita doble clic
  await irConCarga(niveles, partida, RECURSOS_JUEGO);
  botonBalcon.disabled = false;
  // Si este computador ya tiene una partida guardada (con el tutorial terminado), se continúa; si no, empieza el tutorial
  if (!restaurarPartida()) iniciarTutorial();
}

// ---------- Pantalla de bienvenida ----------
// Aparece primero, encima de la portada. Hay que llegar al final, marcar "acepto" y presionar la flecha.
const intro = document.getElementById("intro");
const textoIntro = document.getElementById("intro-texto");
const casillaAcepto = document.getElementById("intro-acepto");
const botonContinuar = document.getElementById("intro-continuar");

portada.inert = true; // la portada espera: no se puede usar mientras no se acepte
document.getElementById("btn-config").inert = true; // el botón de configuración también espera
textoIntro.focus({ preventScroll: true });

casillaAcepto.addEventListener("change", () => {
  botonContinuar.disabled = !casillaAcepto.checked;
});

// Mensaje temporal junto al engranaje de configuración
const avisoConfig = document.getElementById("aviso-config");
let timerAviso = null;

function mostrarAvisoConfig() {
  avisoConfig.hidden = false;
  avisoConfig.classList.remove("saliendo");
  timerAviso = setTimeout(ocultarAvisoConfig, 9000);
}

function ocultarAvisoConfig() {
  clearTimeout(timerAviso);
  avisoConfig.classList.add("saliendo");
  setTimeout(() => { avisoConfig.hidden = true; }, 500);
}

botonContinuar.addEventListener("click", () => {
  if (!casillaAcepto.checked) return;
  intro.classList.add("saliendo");
  setTimeout(() => {
    intro.hidden = true;
    portada.inert = false;
    document.getElementById("btn-config").inert = false;
    botonJugar.focus();
    mostrarAvisoConfig();
  }, 400);

  // Los navegadores solo dejan sonar música después de un clic: este es ese clic
  iniciarSonido();
});

// ---------- Sonido y configuración ----------
// Ajustes que puedes cambiar
const GANANCIA_MUSICA = 0.45;   // la música suena a este porcentaje del volumen general (0 a 1)
const GANANCIA_VUELO = 1;       // lo mismo para el zumbido del pololo
const GANANCIA_PULGON = 0.22;   // lo mismo para el aleteo del pulgón: suave, más bajito que el pololo y la chinita (sube o baja según cómo lo quieras)
const GANANCIA_CHINITA = 0.4;   // lo mismo para el zumbido de la chinita (su sonido es más fuerte que los otros; 1 = igual que el pololo)
const GANANCIA_AMBIENTE = 0.2;      // volumen del sonido ambiente (viento y pájaros): sutil, de fondo (0 a 1)
const UMBRAL_MUSICA_AMBIENTE = 0.10; // el ambiente aparece cuando la música está en este nivel o menos (0.10 = 10 %)
const CLAVE_AJUSTES = "bichi-ajustes";

const ajustes = { volumenMusica: 0.6, volumenAleteo: 0.6, volumenBotones: 0.6, musicaActiva: true };

// Recupera los ajustes de la última vez (si el navegador lo permite)
try {
  const guardados = JSON.parse(localStorage.getItem(CLAVE_AJUSTES) || "{}");
  const limitar = (n) => Math.min(1, Math.max(0, n));
  // "volumen" es el ajuste antiguo (una sola barra): se usa para las dos si no hay otro
  if (typeof guardados.volumen === "number") {
    ajustes.volumenMusica = limitar(guardados.volumen);
    ajustes.volumenAleteo = limitar(guardados.volumen);
    ajustes.volumenBotones = limitar(guardados.volumen);
  }
  if (typeof guardados.volumenBotones === "number") ajustes.volumenBotones = limitar(guardados.volumenBotones);
  if (typeof guardados.volumenMusica === "number") ajustes.volumenMusica = limitar(guardados.volumenMusica);
  if (typeof guardados.volumenAleteo === "number") ajustes.volumenAleteo = limitar(guardados.volumenAleteo);
  if (typeof guardados.musicaActiva === "boolean") ajustes.musicaActiva = guardados.musicaActiva;
} catch (error) {
  // sin ajustes guardados: se usan los de siempre
}

function guardarAjustes() {
  try {
    localStorage.setItem(CLAVE_AJUSTES, JSON.stringify(ajustes));
  } catch (error) {
    // si no se puede guardar, el juego sigue igual
  }
}

const musicaFondo = new Audio("assets/musica/spring-colors.mp3");
musicaFondo.loop = true;
musicaFondo.preload = "auto";

const sonidoVuelo = new Audio("assets/sonidos/vuelo-pololo.mp3");
sonidoVuelo.loop = true;
sonidoVuelo.preload = "auto";

// Sonido que se oye al apretar cualquier botón del juego
const sonidoClic = new Audio("assets/sonidos/clic-boton.mp3");
sonidoClic.preload = "auto";

// Un solo oyente para todos los botones (también funciona con teclado: Enter o espacio)
document.addEventListener("click", (evento) => {
  const boton = evento.target.closest("button, [role='button']");
  if (!boton || boton.disabled || boton.hasAttribute("data-sin-clic")) return;
  if (ajustes.volumenBotones <= 0) return;
  // Objetos del inventario, regadera de la mesa y macetas: suenan con el "plop"
  if (boton.matches(".slot, .zona-regadera")) {
    sonarPlop();
    return;
  }
  sonidoClic.volume = ajustes.volumenBotones;
  sonidoClic.currentTime = 0;
  sonidoClic.play().catch(() => {});
});

// "Plop" al tomar o guardar objetos del inventario y al enderezar las macetas (se controla con "Efectos de sonido")
const sonidoPlop = new Audio("assets/sonidos/plop.mp3");
sonidoPlop.preload = "auto";

function sonarPlop() {
  if (ajustes.volumenBotones <= 0) return;
  sonidoPlop.volume = ajustes.volumenBotones;
  sonidoPlop.currentTime = 0;
  sonidoPlop.play().catch(() => {});
}

// Brillos que suenan cuando el balcón pasa de sucio a limpio
const sonidoBrillos = new Audio("assets/sonidos/brillos-limpieza.mp3");
sonidoBrillos.preload = "auto";

// Sonido de pasar la página de la enciclopedia
const sonidoPagina = new Audio("assets/sonidos/pasar-pagina.mp3");
sonidoPagina.preload = "auto";

function sonarPagina() {
  if (ajustes.volumenBotones <= 0) return;
  sonidoPagina.volume = ajustes.volumenBotones;
  sonidoPagina.currentTime = 0;
  sonidoPagina.play().catch(() => {});
}

// Agua de la regadera (se controla con "Efectos de sonido")
const sonidoRegar = new Audio("assets/sonidos/regar.mp3");
sonidoRegar.preload = "auto";

function sonarRegar() {
  if (ajustes.volumenBotones <= 0) return;
  sonidoRegar.volume = ajustes.volumenBotones;
  sonidoRegar.currentTime = 0;
  sonidoRegar.play().catch(() => {});
}

function sonarBrillos() {
  if (ajustes.volumenBotones <= 0) return;
  sonidoBrillos.volume = ajustes.volumenBotones;
  sonidoBrillos.currentTime = 0;
  sonidoBrillos.play().catch(() => {});
}

// Zumbido del abejorro colorado (suena desde que se planta la rosa)
const sonidoAbejorro = new Audio("assets/sonidos/vuelo-abejorro.mp3");
sonidoAbejorro.loop = true;
sonidoAbejorro.preload = "auto";

let sonidoPermitido = false;   // pasa a true con el primer clic del jugador

function aplicarVolumen() {
  musicaFondo.volume = Math.min(1, ajustes.volumenMusica * GANANCIA_MUSICA);
}

function iniciarSonido() {
  sonidoPermitido = true;
  aplicarVolumen();
  if (ajustes.musicaActiva) musicaFondo.play().catch(() => {});
}

// El zumbido del pololo se oye mientras está en pantalla y se apaga al salir por un borde
let poloEnGuia = false;   // true mientras el pololo grande habla (el pequeñito del fondo se esconde)
function actualizarSonidoVuelo(x) {
  if (poloEnGuia) x = null;
  if (!sonidoPermitido || x === null) {
    if (!sonidoVuelo.paused) sonidoVuelo.pause();
    return;
  }
  const fuera = x < 0 ? -x : (x > 100 ? x - 100 : 0);   // cuánto está fuera de la pantalla (en cqw)
  const cercania = Math.max(0, 1 - fuera / VUELO.margen);
  const volumen = Math.min(1, ajustes.volumenAleteo * GANANCIA_VUELO * cercania);
  sonidoVuelo.volume = volumen;

  if (volumen > 0.003) {
    if (sonidoVuelo.paused) sonidoVuelo.play().catch(() => {});
  } else if (!sonidoVuelo.paused) {
    sonidoVuelo.pause();
  }
}

// Zumbido de la chinita chilena (suena desde que se planta la tercera planta)
const sonidoChinita = new Audio("assets/sonidos/vuelo-chinita.mp3");
sonidoChinita.loop = true;
sonidoChinita.preload = "auto";

// Zumbido del pulgón verde (suena desde que se planta la cuarta planta)
const sonidoPulgon = new Audio("assets/sonidos/vuelo-pulgon.mp3");
sonidoPulgon.loop = true;
sonidoPulgon.preload = "auto";

// Sonido ambiente (viento y pájaros): aparece de a poquito cuando la música está en 10 % o menos (o apagada)
const sonidoAmbiente = new Audio("assets/musica/ambiente-viento-pajaros.mp3");
sonidoAmbiente.loop = true;
sonidoAmbiente.preload = "auto";
let volumenAmbiente = 0;   // volumen actual (sube y baja suavemente hacia el objetivo)

function objetivoAmbiente() {
  const musicaBaja = !ajustes.musicaActiva || ajustes.volumenMusica <= UMBRAL_MUSICA_AMBIENTE + 0.0001;
  return (sonidoPermitido && !document.hidden && musicaBaja) ? GANANCIA_AMBIENTE : 0;
}

setInterval(() => {
  const objetivo = objetivoAmbiente();
  // sube despacio (unos 8 segundos) y baja un poco más rápido
  volumenAmbiente += (objetivo - volumenAmbiente) * (objetivo > volumenAmbiente ? 0.035 : 0.08);
  if (Math.abs(objetivo - volumenAmbiente) < 0.002) volumenAmbiente = objetivo;
  sonidoAmbiente.volume = Math.min(1, Math.max(0, volumenAmbiente));
  if (volumenAmbiente > 0.003) {
    if (sonidoAmbiente.paused) sonidoAmbiente.play().catch(() => {});
  } else if (!sonidoAmbiente.paused) {
    sonidoAmbiente.pause();
  }
}, 100);

// Si se cambia de pestaña, el sonido se pausa
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    musicaFondo.pause();
    sonidoVuelo.pause();
    sonidoAbejorro.pause();
    sonidoChinita.pause();
    sonidoPulgon.pause();
  } else if (sonidoPermitido && ajustes.musicaActiva) {
    musicaFondo.play().catch(() => {});
  }
});

// Menú de configuración
const botonConfig = document.getElementById("btn-config");
const panelConfig = document.getElementById("config");
const botonCerrarConfig = document.getElementById("config-cerrar");
const rangoVolumen = document.getElementById("config-volumen");
const valorVolumen = document.getElementById("config-volumen-valor");
const rangoBotones = document.getElementById("config-botones");
const valorBotones = document.getElementById("config-botones-valor");
const rangoAleteo = document.getElementById("config-aleteo");
const valorAleteo = document.getElementById("config-aleteo-valor");
const botonMusica = document.getElementById("config-musica");

function dibujarConfig() {
  const porcentaje = Math.round(ajustes.volumenMusica * 100);
  rangoVolumen.value = porcentaje;
  valorVolumen.textContent = porcentaje + " %";
  const porcentajeBotones = Math.round(ajustes.volumenBotones * 100);
  rangoBotones.value = porcentajeBotones;
  valorBotones.textContent = porcentajeBotones + " %";
  const porcentajeAleteo = Math.round(ajustes.volumenAleteo * 100);
  rangoAleteo.value = porcentajeAleteo;
  valorAleteo.textContent = porcentajeAleteo + " %";
  botonMusica.textContent = ajustes.musicaActiva ? "Desactivar música" : "Activar música";
  botonMusica.classList.toggle("apagada", !ajustes.musicaActiva);
}

let focoAntesDeConfig = null;

function abrirConfig() {
  if (!avisoConfig.hidden) ocultarAvisoConfig();
  focoAntesDeConfig = document.activeElement;
  panelConfig.hidden = false;
  rangoVolumen.focus();
}

function cerrarConfig() {
  panelConfig.hidden = true;
  if (focoAntesDeConfig) focoAntesDeConfig.focus();
}

botonConfig.addEventListener("click", abrirConfig);
botonCerrarConfig.addEventListener("click", cerrarConfig);
panelConfig.addEventListener("click", (evento) => {
  if (evento.target === panelConfig) cerrarConfig();   // clic en el fondo oscuro
});

rangoVolumen.addEventListener("input", () => {
  ajustes.volumenMusica = Number(rangoVolumen.value) / 100;
  aplicarVolumen();
  dibujarConfig();
  guardarAjustes();
});

rangoAleteo.addEventListener("input", () => {
  ajustes.volumenAleteo = Number(rangoAleteo.value) / 100;
  dibujarConfig();
  guardarAjustes();
  // el zumbido se ajusta solo en el siguiente cuadro del vuelo; si está sonando, se oye el cambio al tiro
  if (!sonidoVuelo.paused) sonidoVuelo.volume = Math.min(1, ajustes.volumenAleteo * GANANCIA_VUELO);
});

rangoBotones.addEventListener("input", () => {
  ajustes.volumenBotones = Number(rangoBotones.value) / 100;
  dibujarConfig();
  guardarAjustes();
});

botonMusica.addEventListener("click", () => {
  ajustes.musicaActiva = !ajustes.musicaActiva;
  if (sonidoPermitido) {
    if (ajustes.musicaActiva) musicaFondo.play().catch(() => {});
    else musicaFondo.pause();
  }
  dibujarConfig();
  guardarAjustes();
});

dibujarConfig();
aplicarVolumen();

// ---------- Enciclopedia de insectos ----------
// Cada apartado ocupa dos páginas (izquierda y derecha) y tiene sus casillas de insectos.
// Mientras no se descubra nada, todas muestran "?". Cuando existan insectos registrados,
// se cambia el null de la casilla por los datos del insecto.
const CASILLAS_POR_PLANA = 5;
// Los insectos que existen en el juego. Cuando se suma uno nuevo, se agrega aquí
// y se pone su id en la casilla que le corresponde dentro de ENCICLOPEDIA.
const INSECTOS = {
  pololo: {
    nombre: "Pololo verde",
    imagen: "assets/pololo/pololo-registro.png",
    foto: "assets/fotos/pololo-real.jpg",
    animado: true,   // en la ficha se muestra con sus alas aleteando
    // Datos del "carnet". Los tiempos vienen de fuentes (INIA y otras); la duración exacta de la vida
    // del adulto no aparece en ellas, por eso se muestra la época en que se le ve volar.
    ficha: {
      nombre: "Pololo verde",
      nombreCientifico: "Hylamorpha elegans",
      otroNombre: "San Juan verde",
      nacionalidad: "Chilena",
      // Fuente: INIA (vive de Coquimbo a Los Lagos, donde crecen los bosques de Nothofagus/robles).
      zona: "De Coquimbo a Los Lagos",
      // Regiones que se iluminan en el mapa (los nombres son los de los archivos assets/mapa/region-NOMBRE.png)
      regiones: ["coquimbo", "valparaiso", "metropolitana", "ohiggins", "maule", "nuble", "biobio", "araucania", "losrios", "loslagos"],
      descripcion: "¡Un pequeño escarabajo de color verde brillante! De adulto come hojas; de larva vive bajo tierra y come raíces. Algunas aves también se lo comen.",
      tiempos: [
        { etiqueta: "Como larva", valor: "8 a 9 meses bajo tierra" }
      ],
      sexo: {
        columnas: ["Macho", "Hembra"],
        filas: [
          { etiqueta: "Tibias delanteras", valores: ["Verdes", "Café"],
            partes: [ { x: 38.8, y: 54.5, w: 5.5, h: 25, giro: 12 }, { x: 61.2, y: 54.5, w: 5.5, h: 25, giro: -12 } ] },
          { etiqueta: "Uñas de las patas", valores: ["Una más larga", "Todas iguales"],
            partes: [ { x: 36.7, y: 68, w: 5, h: 8 }, { x: 38.3, y: 78, w: 5, h: 8 }, { x: 41.7, y: 88.5, w: 5, h: 8 },
                      { x: 63.3, y: 68, w: 5, h: 8 }, { x: 61.7, y: 78, w: 5, h: 8 }, { x: 58.3, y: 88.5, w: 5, h: 8 } ] },
          { etiqueta: "Primer tarsito", valores: ["Más corto", "Más largo"],
            partes: [ { x: 36.4, y: 62.5, w: 4, h: 8 }, { x: 63.6, y: 62.5, w: 4, h: 8 } ] },
          { etiqueta: "Tamaño", valores: ["Un poco menor", "Un poco mayor"],
            partes: [ { x: 50, y: 53, w: 42, h: 80, redondo: true } ] }
        ]
      }
    }
  }
};

INSECTOS.abejorro = {
  nombre: "Abejorro colorado",
  imagen: "assets/abejorro/abejorro-registro.png",
  foto: "assets/fotos/abejorro-real.jpg",
    animado: "abejorro",   // en la ficha se muestra con sus alas aleteando
  ficha: {
    nombre: "Abejorro colorado",
    nombreCientifico: "Bombus dahlbomii",
    otroNombre: "Abejorro gigante",
    nacionalidad: "Chilena y argentina",
    // Fuentes: Lista Roja de la UICN (En Peligro), prensa chilena y Wikipedia. Antes vivía de Coquimbo a Magallanes;
    // hoy ha desaparecido de gran parte del norte de esa zona.
    zona: "Antes, de Coquimbo a Magallanes",
    regiones: ["coquimbo", "valparaiso", "metropolitana", "ohiggins", "maule", "nuble", "biobio", "araucania", "losrios", "loslagos", "aysen", "magallanes"],
    descripcion: "¡El abejorro más grande del mundo! Es peludito, de cuerpo rojo anaranjado, con la cabeza, las alas y las patas negras. Come néctar y polen. Además, poliniza flores nativas del sur de Chile. Está en peligro de extinción porque llegaron abejorros de otros países y se pierden los lugares donde vive. Así lo clasifica la UICN, la Unión Internacional para la Conservación de la Naturaleza.",
    tiempos: [
      { etiqueta: "Conservación", valor: "En peligro de extinción" },
      { etiqueta: "Reina", valor: "Hasta unos 4 cm de largo" }
    ]
    // No se agrega la tabla "macho / hembra" porque las fuentes no describen cómo distinguirlos
  }
};

INSECTOS.chinita = {
  nombre: "Chinita chilena",
  imagen: "assets/chinita/chinita-registro.png",
  foto: "assets/fotos/chinita-real.jpg",
  animado: "chinita",   // en la ficha se muestra con sus alas aleteando
  // Los datos salen de la ficha de Guardianes de la Fauna (guardiandelafauna.cl), escrita a partir de
  // Grez, González y Zaviezo (2021), González, Cotoras y Grez (2020) y Eizaguirre (2004).
  fuente: "Datos: Guardianes de la Fauna (guardiandelafauna.cl), según Grez, González y Zaviezo (2021); González, Cotoras y Grez (2020); Eizaguirre (2004).",
  ficha: {
    nombre: "Chinita chilena",
    nombreCientifico: "Eriopis chilensis",
    nacionalidad: "Chilena",
    zona: "De Copiapó a Chiloé",
    regiones: ["atacama", "coquimbo", "valparaiso", "metropolitana", "ohiggins", "maule", "nuble", "biobio", "araucania", "losrios", "loslagos"],
    descripcion: "¡Una chinita que vive solo en Chile! Es pequeñita y redondeada, de colores negro y anaranjado. Come pulgones, tanto de adulta como de larva, y así ayuda a cuidar las plantas. Se la ve en jardines, cultivos y bosques. Hoy compite con chinitas que llegaron de otros países.",
    tiempos: [
      { etiqueta: "Tamaño", valor: "3,6 a 4,7 mm" },
      { etiqueta: "Conservación", valor: "Preocupación menor" }
    ]
  }
};

INSECTOS.pulgon = {
  nombre: "Pulgón verde",
  imagen: "assets/pulgon/pulgon-registro.png",
  foto: "assets/fotos/pulgon-real.jpg",
  animado: "pulgon",   // en la ficha se muestra con sus alas aleteando
  // Los datos salen de la ficha de Myzus persicae del Currículum Nacional (curriculumnacional.cl)
  fuente: "Datos: Currículum Nacional, MINEDUC (curriculumnacional.cl), ficha de Myzus persicae.",
  ficha: {
    nombre: "Pulgón verde",
    nombreCientifico: "Myzus persicae",
    nacionalidad: "Introducida (Asia)",
    zona: "De Arica a Los Lagos",
    // Las regiones iluminadas siguen un mapa de distribución que encontró Paula (ilumina de Arica a Los Lagos; Aysén y Magallanes quedan apagadas).
    // Si quieres cambiarlas, los nombres están en NOMBRES_REGIONES.
    regiones: ["arica", "tarapaca", "antofagasta", "atacama", "coquimbo", "valparaiso", "metropolitana", "ohiggins", "maule", "nuble", "biobio", "araucania", "losrios", "loslagos"],
    regionesTexto: "Amplia distribución, de Arica y Parinacota a Los Lagos",
    nota: "Si bien no es nativa de Chile, se consideró por su amplia distribución y abundancia.",
    notaFuente: "https://www.curriculumnacional.cl/",
    descripcion: "Es un pulgoncito verde amarillento que hoy se ve por todas partes. Se encuentra en hojas, brotes y flores, y se alimenta chupando la savia de las plantas. Algunos tienen alas y pueden volar a otras plantas. Es parte de la vida de un jardín, aunque en cultivos puede ser una plaga.",
    tiempos: [
      { etiqueta: "Tamaño", valor: "2 a 2,4 mm" }
    ]
  }
};

INSECTOS.arana = {
  nombre: "Araña tigre",
  imagen: "assets/arana/arana-registro.png",
  foto: "assets/fotos/arana-real.jpg",
  animado: "arana",   // en la ficha se muestra con sus patitas moviéndose
  // Datos tomados de Wikipedia (Scytodes globula) y del resumen de una tesis de la Universidad de Chile (repositorio.uchile.cl)
  fuente: "Datos: Wikipedia (Scytodes globula), tesis de la Universidad de Chile (repositorio.uchile.cl) y distribución en Chile según búsqueda en Google.",
  ficha: {
    nombre: "Araña tigre",
    nombreCientifico: "Scytodes globula",
    otroNombre: "Araña escupidora",
    nacionalidad: "Sudamericana",
    zona: "Común en Chile; también vive en Argentina, Uruguay y Bolivia",
    // Distribución en Chile según lo que encontró Paula en Google: de Coquimbo a Los Lagos, muy habitual en la zona central
    regiones: ["coquimbo", "valparaiso", "metropolitana", "ohiggins", "maule", "nuble", "biobio", "araucania", "losrios", "loslagos"],
    regionesTexto: "De Coquimbo a Los Lagos; muy común en la zona central",
    descripcion: "¡Una araña de patas larguísimas que no hace daño a las personas! Vive cerca de la gente, en lugares oscuros y escondidos, y sale de noche a cazar moscas, mosquitos y otros insectos. Para cazar, escupe una tela pegajosa que deja quieta a su presa. Se dice que también se come a la araña de rincón, pero eso todavía no está comprobado.",
    tiempos: [
      { etiqueta: "Patas", valor: "3 a 4 veces más largas que su cuerpo" },
      { etiqueta: "Sale a cazar", valor: "De noche" }
    ]
  }
};

const casillasVacias = () => new Array(CASILLAS_POR_PLANA * 2).fill(null);
const ENCICLOPEDIA = [
  { titulo: "Terraza", casillas: ["pololo", "abejorro", "chinita", "pulgon", "arana", ...casillasVacias().slice(5)] },
  { titulo: "Patio",   casillas: casillasVacias() },
  { proximamente: true }
];

const insectosDescubiertos = [];   // ids de los insectos que ya se registraron
const insectosNuevos = [];         // descubiertos que el jugador aún no ha visto en el libro

const encicloPanel = document.getElementById("enciclo");
const botonEnciclo = document.getElementById("menu-enciclopedia");
const botonEncicloCerrar = document.getElementById("enciclo-cerrar");
const botonPagAnterior = document.getElementById("enciclo-anterior");
const botonPagSiguiente = document.getElementById("enciclo-siguiente");
const planaIzq = document.getElementById("plana-izq");
const planaDer = document.getElementById("plana-der");
const textoProximamente = document.getElementById("enciclo-proximamente");
const encicloEstado = document.getElementById("enciclo-estado");

// -1 = libro cerrado (la tapa); 0, 1, 2... = cada apartado de la lista de arriba
let apartadoActual = -1;
let focoAntesDeEnciclo = null;
const libroEl = document.getElementById("libro");
const libroFondo = document.getElementById("libro-fondo");
const libroTapa = document.getElementById("libro-tapa");

let ultimoRevelado = null;
let revelacionEl = null;
let revelacionTimer = null;
let revelacionAnim = null;

function cancelarRevelacion() {
  clearTimeout(revelacionTimer);
  if (revelacionAnim) revelacionAnim.cancel();
  revelacionAnim = null;
  if (revelacionEl) revelacionEl.remove();
  revelacionEl = null;
}

// Si en esta página hay un insecto recién descubierto: primero se ve grande en el centro,
// luego viaja hasta su casilla y, al llegar, suenan los brillitos.
function iniciarRevelacion() {
  cancelarRevelacion();
  const casilla = planaIzq.querySelector("[data-nuevo]") || planaDer.querySelector("[data-nuevo]");
  if (!casilla) return;
  const id = casilla.dataset.nuevo;
  const datos = INSECTOS[id];

  revelacionEl = document.createElement("div");
  revelacionEl.className = "revelacion";
  const etiqueta = document.createElement("p");
  etiqueta.className = "revelacion-etiqueta";
  etiqueta.textContent = "¡Nuevo insecto!";
  const dibujo = document.createElement("img");
  dibujo.src = datos.imagen;
  dibujo.alt = "";
  const nombre = document.createElement("p");
  nombre.className = "revelacion-nombre";
  nombre.textContent = datos.nombre;
  revelacionEl.append(etiqueta, dibujo, nombre);
  libroEl.appendChild(revelacionEl);
  encicloEstado.textContent = "¡Nuevo insecto! " + datos.nombre;

  revelacionTimer = setTimeout(() => volarACasilla(id, casilla, dibujo), 2300);
}

function volarACasilla(id, casilla, dibujo) {
  const el = revelacionEl;
  const terminar = () => {
    cancelarRevelacion();
    const posicion = insectosNuevos.indexOf(id);
    if (posicion !== -1) insectosNuevos.splice(posicion, 1);
    ultimoRevelado = id;
    dibujarEnciclo();
    sonarBrillos();
    // Al descubrir al abejorro se desbloquean en la tienda las macetas, la tierra y la pasiflora
    if (id === "abejorro") ampliarTienda();
  };

  el.classList.add("viajando");   // el texto se desvanece
  if (prefiereQuietud) {
    revelacionTimer = setTimeout(terminar, 400);
    return;
  }
  const r1 = dibujo.getBoundingClientRect();
  const r2 = casilla.getBoundingClientRect();
  const dx = (r2.left + r2.width / 2) - (r1.left + r1.width / 2);
  const dy = (r2.top + r2.height / 2) - (r1.top + r1.height / 2);
  const escala = (r2.width * 0.8) / r1.width;
  revelacionAnim = dibujo.animate(
    [
      { transform: "translate(0, 0) scale(1)" },
      { transform: "translate(" + dx + "px, " + dy + "px) scale(" + escala + ")" }
    ],
    { duration: 900, easing: "ease-in-out", fill: "forwards" }
  );
  revelacionAnim.onfinish = terminar;
}

function dibujarCasillas(lista, casillas) {
  lista.replaceChildren();
  casillas.forEach((id) => {
    const item = document.createElement("li");
    item.className = "casilla";
    if (id && insectosNuevos.includes(id)) {
      // descubierto pero todavía no mostrado: espera a que termine la revelación
      item.textContent = "?";
      item.dataset.nuevo = id;
      item.setAttribute("aria-label", "Insecto por descubrir");
    } else if (id && insectosDescubiertos.includes(id)) {
      const datos = INSECTOS[id];
      item.classList.add("descubierta");
      const boton = document.createElement("button");
      boton.className = "casilla-boton";
      boton.setAttribute("aria-label", datos.nombre + ": ver información");
      const dibujo = document.createElement("img");
      dibujo.src = datos.imagen;
      dibujo.alt = "";
      const nombre = document.createElement("span");
      nombre.textContent = datos.nombre;
      boton.append(dibujo, nombre);
      boton.addEventListener("click", () => abrirFicha(id, boton));
      item.appendChild(boton);
      // el insecto recién revelado aparece con un pequeño "pop"
      if (id === ultimoRevelado) {
        item.classList.add("nuevo");
        ultimoRevelado = null;
      }
    } else {
      item.textContent = "?";
      item.setAttribute("aria-label", "Insecto por descubrir");
    }
    lista.appendChild(item);
  });
}

// ---------- Ficha de un insecto ----------
const fichaCapa = document.getElementById("ficha-capa");
const fichaDibujo = document.getElementById("ficha-dibujo");
const fichaGiro = document.getElementById("ficha-giro");
const fichaReal = document.getElementById("ficha-real");
const fichaRealImg = document.getElementById("ficha-real-img");
const fichaCredito = document.getElementById("ficha-credito");
const fichaVoltear = document.getElementById("ficha-voltear");
let yaVolteoFoto = false;   // después de la primera vez, el botón deja de llamar tanto la atención

fichaVoltear.addEventListener("click", () => {
  const volteada = fichaGiro.classList.toggle("volteada");
  fichaReal.setAttribute("aria-hidden", String(!volteada));
  fichaDibujo.setAttribute("aria-hidden", String(volteada));
  fichaVoltear.setAttribute("aria-label", volteada ? "Ver el dibujo del insecto" : "Ver foto real del insecto");
  yaVolteoFoto = true;
  fichaVoltear.classList.add("ya-usado");
});
const fichaTexto = document.getElementById("ficha-texto");
const botonFichaCerrar = document.getElementById("ficha-cerrar");
let botonDeFicha = null;

function crearPololoAnimado() {
  // Mismas capas que el pololo del tutorial: las alas aletean y el cuerpo flota
  const flota = document.createElement("div");
  flota.className = "guia-flota";
  const capas = document.createElement("div");
  capas.className = "guia-capas";
  [
    ["capa ala ala-izq", "assets/pololo/pololo-ala-izq.png"],
    ["capa ala ala-der", "assets/pololo/pololo-ala-der.png"],
    ["pololo-cuerpo", "assets/pololo/pololo-cuerpo.png"],
    ["capa parpados", "assets/pololo/pololo-parpados.png"]
  ].forEach(([clase, ruta]) => {
    const pieza = document.createElement("img");
    pieza.className = clase;
    pieza.src = ruta;
    pieza.alt = "";
    capas.appendChild(pieza);
  });
  flota.appendChild(capas);
  return flota;
}

// Abejorro de frente, con sus alas aleteando (mismo lienzo para todas las capas)
function crearAbejorroAnimado() {
  const flota = document.createElement("div");
  flota.className = "guia-flota";
  const capas = document.createElement("div");
  capas.className = "guia-capas capas-abejorro";
  capas.append(...capasAbejorro());
  flota.appendChild(capas);
  return flota;
}

// Chinita de frente: los élitros (alas negras) atrás, las alas transparentes aleteando, el cuerpo y los párpados
function crearChinitaAnimada() {
  const flota = document.createElement("div");
  flota.className = "guia-flota";
  const capas = document.createElement("div");
  capas.className = "guia-capas capas-chinita";
  capas.append(...capasChinita());
  flota.appendChild(capas);
  return flota;
}

// Pulgón de frente: las alas atrás (aletean) y el cuerpo adelante
function crearPulgonAnimado() {
  const flota = document.createElement("div");
  flota.className = "guia-flota";
  const capas = document.createElement("div");
  capas.className = "guia-capas capas-pulgon";
  capas.append(...capasPulgon());
  flota.appendChild(capas);
  return flota;
}

function capasPulgon() {
  return [
    ["capa ala ala-izq", "assets/pulgon/pulgon-alas-izq.png"],
    ["capa ala ala-der", "assets/pulgon/pulgon-alas-der.png"],
    ["pololo-cuerpo", "assets/pulgon/pulgon-cuerpo.png"]
  ].map(([clase, ruta]) => {
    const pieza = document.createElement("img");
    pieza.className = clase;
    pieza.src = ruta;
    pieza.alt = "";
    return pieza;
  });
}

function capasChinita() {
  return [
    ["capa elitro", "assets/chinita/chinita-elitros-izq.png"],
    ["capa elitro", "assets/chinita/chinita-elitros-der.png"],
    ["capa ala ala-izq", "assets/chinita/chinita-alas-izq.png"],
    ["capa ala ala-der", "assets/chinita/chinita-alas-der.png"],
    ["pololo-cuerpo", "assets/chinita/chinita-cuerpo.png"],
    ["capa parpados", "assets/chinita/chinita-parpados.png"]
  ].map(([clase, ruta]) => {
    const pieza = document.createElement("img");
    pieza.className = clase;
    pieza.src = ruta;
    pieza.alt = "";
    return pieza;
  });
}

function capasAbejorro() {
  return [
    ["capa ala ala-izq", "assets/abejorro/abejorro-alas-izq.png"],
    ["capa ala ala-der", "assets/abejorro/abejorro-alas-der.png"],
    ["pololo-cuerpo", "assets/abejorro/abejorro-cuerpo.png"],
    ["capa parpados", "assets/abejorro/abejorro-parpados.png"]
  ].map(([clase, ruta]) => {
    const pieza = document.createElement("img");
    pieza.className = clase;
    pieza.src = ruta;
    pieza.alt = "";
    return pieza;
  });
}

// Pequeña ayuda para crear elementos
function elemento(etiqueta, clase, texto) {
  const el = document.createElement(etiqueta);
  if (clase) el.className = clase;
  if (texto !== undefined) el.textContent = texto;
  return el;
}

// Un campo del carnet: etiqueta chica arriba y el dato abajo
function campoCarnet(etiqueta, valor, clase) {
  const campo = elemento("div", "campo" + (clase ? " " + clase : ""));
  campo.append(elemento("span", "campo-etiqueta", etiqueta), elemento("span", "campo-valor", valor));
  return campo;
}

const NOMBRES_REGIONES = {
  arica: "Arica y Parinacota", tarapaca: "Tarapacá", antofagasta: "Antofagasta", atacama: "Atacama",
  coquimbo: "Coquimbo", valparaiso: "Valparaíso", metropolitana: "Metropolitana", ohiggins: "O'Higgins",
  maule: "Maule", nuble: "Ñuble", biobio: "Biobío", araucania: "La Araucanía", losrios: "Los Ríos",
  loslagos: "Los Lagos", aysen: "Aysén", magallanes: "Magallanes"
};

// "Coquimbo, Valparaíso y Maule"
function listaDeRegiones(ids) {
  const nombres = ids.map((id) => NOMBRES_REGIONES[id] || id);
  if (nombres.length < 2) return nombres.join("");
  return nombres.slice(0, -1).join(", ") + " y " + nombres[nombres.length - 1];
}

function abrirFicha(id, botonOrigen) {
  const datos = INSECTOS[id];
  const ficha = datos.ficha;
  botonDeFicha = botonOrigen;

  // Reverso de la foto: la foto real del insecto
  fichaGiro.classList.remove("volteada");
  fichaVoltear.setAttribute("aria-label", "Ver foto real del insecto");
  fichaVoltear.classList.toggle("sin-foto", !datos.foto);
  fichaVoltear.hidden = !datos.foto;
  if (datos.foto) {
    fichaRealImg.src = datos.foto;
    fichaRealImg.alt = "Foto real: " + datos.nombre;
    fichaCredito.hidden = !datos.fotoCredito;
    fichaCredito.textContent = datos.fotoCredito || "";
  }
  fichaReal.setAttribute("aria-hidden", "true");

  // "Foto de carnet": el insecto (animado si tiene capas)
  fichaDibujo.replaceChildren();
  if (datos.animado) {
    fichaDibujo.appendChild(datos.animado === "abejorro" ? crearAbejorroAnimado() : datos.animado === "chinita" ? crearChinitaAnimada() : datos.animado === "pulgon" ? crearPulgonAnimado() : datos.animado === "arana" ? crearAranaAnimada() : crearPololoAnimado());
  } else {
    const dibujo = document.createElement("img");
    dibujo.src = datos.imagen;
    dibujo.alt = datos.nombre;
    fichaDibujo.appendChild(dibujo);
  }

  // Fuente de los datos (letra pequeña, abajo del carnet)
  const fuente = document.getElementById("ficha-fuente");
  fuente.hidden = !datos.fuente;
  fuente.textContent = datos.fuente || "";
  document.getElementById("ficha").classList.toggle("con-fuente", Boolean(datos.fuente));

  // Debajo de la foto: tiempos de cada etapa
  const tiempos = document.getElementById("ficha-tiempos");
  tiempos.replaceChildren();
  ficha.tiempos.forEach((t) => tiempos.appendChild(campoCarnet(t.etiqueta, t.valor)));

  // Datos del carnet
  fichaTexto.replaceChildren();
  const cabecera = elemento("div", "carnet-cabecera");
  cabecera.append(elemento("span", "carnet-titulo", "Carnet de insecto"), elemento("span", "carnet-sub", "Diario de campo de Bichi"));
  const nombre = campoCarnet("Nombre", ficha.nombre, "campo-nombre");
  nombre.querySelector(".campo-valor").id = "ficha-titulo";
  if (ficha.nombreCientifico) nombre.appendChild(elemento("span", "campo-cientifico", ficha.nombreCientifico));
  // Si el insecto no tiene "otro nombre", ese cuadro no se muestra
  const fila1 = elemento("div", "campo-fila " + (ficha.otroNombre ? "campo-fila-3" : "campo-fila-2"));
  fila1.append(nombre);
  if (ficha.otroNombre) fila1.append(campoCarnet("Otro nombre", ficha.otroNombre));
  fila1.append(campoCarnet("Nacionalidad", ficha.nacionalidad));
  // Nombres de las regiones (para que no haya que saberlas de memoria)
  const filaRegiones = ficha.regiones
    ? campoCarnet("Regiones", ficha.regionesTexto || listaDeRegiones(ficha.regiones), "campo-regiones")
    : null;
  // Si el insecto no tiene mapa, la zona se escribe como un campo más
  const fila2 = ficha.regiones ? null : campoCarnet("¿Dónde vive?", ficha.zona);
  const descripcion = campoCarnet("Descripción", ficha.descripcion, "campo-descripcion");

  // Sexo: pequeña tabla macho / hembra (solo si hay datos confiables de cómo distinguirlos)
  let sexo = null;
  if (ficha.sexo) {
  sexo = elemento("div", "campo campo-sexo");
  sexo.appendChild(elemento("span", "campo-etiqueta", "Sexo: cómo distinguirlos"));
  const tabla = elemento("table", "sexo-tabla");
  const encabezado = elemento("tr");
  encabezado.append(elemento("th"), ...ficha.sexo.columnas.map((c) => elemento("th", "", c)));
  tabla.appendChild(encabezado);
  // Capa transparente sobre el dibujo del insecto, donde se iluminan las partes del cuerpo
  const capaPartes = elemento("div", "partes-cuerpo");
  capaPartes.setAttribute("aria-hidden", "true");
  const contenedorDibujo = fichaDibujo.querySelector(".guia-capas") || fichaDibujo;
  contenedorDibujo.appendChild(capaPartes);

  ficha.sexo.filas.forEach((fila) => {
    const tr = elemento("tr");
    tr.append(elemento("th", "", fila.etiqueta), ...fila.valores.map((v) => elemento("td", "", v)));
    tabla.appendChild(tr);

    if (!fila.partes) return;
    const piezas = fila.partes.map((p) => {
      const pieza = elemento("span", "parte-cuerpo" + (p.redondo ? " parte-redonda" : ""));
      pieza.style.left = p.x + "%";
      pieza.style.top = p.y + "%";
      pieza.style.width = p.w + "%";
      pieza.style.height = p.h + "%";
      if (p.giro) pieza.style.setProperty("--giro", p.giro + "deg");
      capaPartes.appendChild(pieza);
      return pieza;
    });
    const encender = (si) => {
      tr.classList.toggle("fila-activa", si);
      piezas.forEach((pieza) => pieza.classList.toggle("activa", si));
    };
    tr.tabIndex = 0;
    tr.addEventListener("pointerenter", () => encender(true));
    tr.addEventListener("pointerleave", () => encender(false));
    tr.addEventListener("focus", () => encender(true));
    tr.addEventListener("blur", () => encender(false));
    // En pantallas táctiles no existe "pasar el cursor": un toque enciende o apaga la parte
    tr.addEventListener("click", () => encender(!tr.classList.contains("fila-activa")));
  });
  sexo.appendChild(tabla);
  }

  // Mapa de Chile: se iluminan las regiones donde vive
  const mapa = document.getElementById("ficha-mapa");
  mapa.replaceChildren();
  if (ficha.regiones) {
    const base = document.createElement("img");
    base.className = "mapa-base";
    base.src = "assets/mapa/mapa-base.png";
    base.alt = "";
    mapa.appendChild(base);
    ficha.regiones.forEach((region) => {
      const luz = document.createElement("img");
      luz.className = "mapa-region";
      luz.src = "assets/mapa/region-" + region + ".png";
      luz.alt = "";
      mapa.appendChild(luz);
    });
    mapa.setAttribute("role", "img");
    mapa.setAttribute("aria-label", "Mapa de Chile con la zona donde vive: " + ficha.zona);
    mapa.parentElement.hidden = false;
    document.getElementById("ficha-mapa-texto").textContent = ficha.zona;
  } else {
    mapa.parentElement.hidden = true;
  }

  fichaTexto.append(cabecera, fila1);
  if (filaRegiones) fichaTexto.append(filaRegiones);
  fichaTexto.append(descripcion);
  if (sexo) fichaTexto.append(sexo);
  if (fila2) fichaTexto.insertBefore(fila2, descripcion);
  // Nota aclaratoria antes de la descripción (con su fuente en letra pequeña)
  if (ficha.nota) {
    const nota = elemento("p", "campo-nota", ficha.nota);
    if (ficha.notaFuente) nota.append(" ", elemento("small", "campo-nota-fuente", ficha.notaFuente));
    fichaTexto.insertBefore(nota, descripcion);
  }
  fichaTexto.scrollTop = 0;
  fichaCapa.hidden = false;
  botonEncicloCerrar.classList.add("oculto");   // mientras el carnet está abierto solo se ve su X
  botonFichaCerrar.focus();
}

function cerrarFicha() {
  fichaCapa.hidden = true;
  botonEncicloCerrar.classList.remove("oculto");
  fichaDibujo.replaceChildren();   // así la animación se detiene
  if (botonDeFicha) botonDeFicha.focus();
  botonDeFicha = null;
}

botonFichaCerrar.addEventListener("click", cerrarFicha);
fichaCapa.addEventListener("click", (evento) => {
  if (evento.target === fichaCapa) cerrarFicha();   // clic fuera del rectángulo
});

// Registra un insecto y hace tintinear el botón de la enciclopedia hasta que se abra
function descubrirInsecto(id) {
  if (insectosDescubiertos.includes(id)) return;
  insectosDescubiertos.push(id);
  insectosNuevos.push(id);
  botonEnciclo.classList.add("tintinea");
  botonEnciclo.setAttribute("aria-label", "Diario de campo: ¡hay un insecto nuevo!");
  revisarMisiones();
}

function dibujarEnciclo() {
  const cerrado = apartadoActual === -1;
  const apartado = cerrado ? {} : ENCICLOPEDIA[apartadoActual];

  libroEl.classList.toggle("cerrado", cerrado);
  libroTapa.hidden = !cerrado;
  libroFondo.hidden = cerrado;
  planaIzq.hidden = cerrado || !!apartado.proximamente;
  planaDer.hidden = cerrado || !!apartado.proximamente;
  textoProximamente.hidden = !apartado.proximamente;

  if (cerrado) {
    encicloEstado.textContent = "Enciclopedia cerrada. Pasa la página para abrirla.";
  } else if (apartado.proximamente) {
    encicloEstado.textContent = "Próximamente";
  } else {
    document.getElementById("titulo-izq").textContent = apartado.titulo;
    dibujarCasillas(document.getElementById("casillas-izq"), apartado.casillas.slice(0, CASILLAS_POR_PLANA));
    dibujarCasillas(document.getElementById("casillas-der"), apartado.casillas.slice(CASILLAS_POR_PLANA));
    encicloEstado.textContent = apartado.titulo + ". Páginas con " + CASILLAS_POR_PLANA + " casillas de insectos cada una.";
  }

  // Con el libro cerrado no hay "anterior"; en la última página no hay "siguiente"
  botonPagAnterior.hidden = cerrado;

  cancelarRevelacion();
  if (!cerrado && !apartado.proximamente) iniciarRevelacion();
  botonPagSiguiente.hidden = apartadoActual === ENCICLOPEDIA.length - 1;
}

function cambiarPagina(paso) {
  const nuevo = apartadoActual + paso;
  if (nuevo < -1 || nuevo >= ENCICLOPEDIA.length) return;
  apartadoActual = nuevo;
  sonarPagina();
  dibujarEnciclo();
  // si el botón que se usó desapareció, el foco pasa al otro para no perderse
  if (document.activeElement.hidden || document.activeElement === document.body) {
    (botonPagSiguiente.hidden ? botonPagAnterior : botonPagSiguiente).focus();
  }
}

let objetivoDiarioActivo = false;   // el objetivo "abre el diario" tras conocer al abejorro

function abrirEnciclo() {
  if (objetivoDiarioActivo) {
    objetivoDiarioActivo = false;
    ponerMision(null);
  }
  botonEnciclo.classList.remove("tintinea");
  botonEnciclo.setAttribute("aria-label", "Diario de campo");
  focoAntesDeEnciclo = document.activeElement;
  apartadoActual = -1;   // siempre se abre con el libro cerrado
  dibujarEnciclo();
  encicloPanel.hidden = false;
  botonPagSiguiente.focus();
}

function cerrarEnciclo() {
  if (!fichaCapa.hidden) cerrarFicha();
  cancelarRevelacion();
  encicloPanel.hidden = true;
  if (focoAntesDeEnciclo) focoAntesDeEnciclo.focus();
}

botonEnciclo.addEventListener("click", abrirEnciclo);
botonEncicloCerrar.addEventListener("click", cerrarEnciclo);
botonPagSiguiente.addEventListener("click", () => cambiarPagina(1));
botonPagAnterior.addEventListener("click", () => cambiarPagina(-1));
encicloPanel.addEventListener("click", (evento) => {
  if (evento.target === encicloPanel) cerrarEnciclo();   // clic en el fondo oscuro
});
document.addEventListener("keydown", (evento) => {
  if (encicloPanel.hidden) return;
  if (!fichaCapa.hidden) {
    // con la ficha abierta, Esc la cierra y las flechas no pasan la página
    if (evento.key === "Escape") { evento.stopPropagation(); cerrarFicha(); }
    return;
  }
  if (evento.key === "Escape") cerrarEnciclo();
  else if (evento.key === "ArrowRight") cambiarPagina(1);
  else if (evento.key === "ArrowLeft") cambiarPagina(-1);
});

// La enciclopedia se activa cuando termina el tutorial
function activarEnciclopedia() {
  botonEnciclo.disabled = false;
  botonEnciclo.setAttribute("aria-label", "Diario de campo");
}

// ---------- Carrusel de niveles ----------
// El nivel de adelante es el activo. Se cambia arrastrando, con las flechas o con el teclado.
const carrusel = document.getElementById("carrusel");
const tarjetasNivel = Array.from(carrusel.querySelectorAll(".nivel-tarjeta"));
const botonNivelAnterior = document.getElementById("nivel-anterior");
const botonNivelSiguiente = document.getElementById("nivel-siguiente");
const ayudaCarrusel = document.getElementById("carrusel-ayuda");

const AYUDA_ARRASTRAR = "Mantén el clic presionado y arrastra hacia un lado para cambiar de nivel.";
const SEPARACION = 0.72;   // qué tan separadas quedan las tarjetas (en anchos de tarjeta)
const REDUCCION = 0.28;    // cuánto se achica la tarjeta que queda al lado

let nivelActivo = 0;
let suprimirClic = false;

// Coloca las tarjetas. "posicion" puede tener decimales mientras se arrastra
function colocarTarjetas(posicion, animar) {
  tarjetasNivel.forEach((tarjeta, i) => {
    const distancia = i - posicion;
    const lejos = Math.abs(distancia);
    const signo = Math.sign(distancia);

    const desplazamiento = signo * (SEPARACION * Math.min(lejos, 1) + 0.45 * Math.max(lejos - 1, 0));
    const escala = Math.max(0.45, 1 - REDUCCION * Math.min(lejos, 1) - 0.17 * Math.max(lejos - 1, 0));

    tarjeta.style.transition = animar ? "transform 0.4s ease, opacity 0.4s ease" : "none";
    tarjeta.style.transform =
      "translateX(calc(-50% + var(--ancho-tarjeta) * " + desplazamiento.toFixed(3) + ")) scale(" + escala.toFixed(3) + ")";
    tarjeta.style.opacity = Math.max(0.4, 1 - 0.3 * lejos).toFixed(2);
    tarjeta.style.zIndex = String(100 - Math.round(lejos * 10));
  });
}

function irANivel(indice) {
  nivelActivo = Math.max(0, Math.min(tarjetasNivel.length - 1, indice));
  colocarTarjetas(nivelActivo, true);

  tarjetasNivel.forEach((tarjeta, i) => {
    if (i === nivelActivo) tarjeta.setAttribute("aria-current", "true");
    else tarjeta.removeAttribute("aria-current");
  });
  botonNivelAnterior.disabled = nivelActivo === 0;
  botonNivelSiguiente.disabled = nivelActivo === tarjetasNivel.length - 1;
  ayudaCarrusel.textContent = AYUDA_ARRASTRAR;
}

// Clic en un nivel: si está atrás, pasa al frente; si es el Balcón y está al frente, se entra
tarjetasNivel.forEach((tarjeta, i) => {
  tarjeta.addEventListener("click", () => {
    if (suprimirClic) return;
    if (i !== nivelActivo) {
      irANivel(i);
    } else if (tarjeta === botonBalcon) {
      if (!botonBalcon.disabled) entrarAlBalcon();
    } else if (tarjeta.classList.contains("nivel-bloqueado")) {
      ayudaCarrusel.textContent = tarjeta.id === "btn-nivel-patio"
        ? "El Patio todavía está bloqueado."
        : "Pronto habrá nuevos lugares por descubrir.";
    }
  });
});

botonNivelAnterior.addEventListener("click", () => irANivel(nivelActivo - 1));
botonNivelSiguiente.addEventListener("click", () => irANivel(nivelActivo + 1));

carrusel.addEventListener("keydown", (evento) => {
  if (evento.key === "ArrowLeft") irANivel(nivelActivo - 1);
  if (evento.key === "ArrowRight") irANivel(nivelActivo + 1);
});

// Arrastrar: mantener el clic y mover hacia un lado
let arrastreNivel = null;

carrusel.addEventListener("pointerdown", (evento) => {
  if (evento.pointerType === "mouse" && evento.button !== 0) return;
  arrastreNivel = {
    inicioX: evento.clientX,
    base: nivelActivo,
    paso: tarjetasNivel[0].offsetWidth * SEPARACION,
    movido: false
  };
});

carrusel.addEventListener("pointermove", (evento) => {
  if (!arrastreNivel) return;
  const dx = evento.clientX - arrastreNivel.inicioX;

  if (!arrastreNivel.movido && Math.abs(dx) > 8) {
    arrastreNivel.movido = true;
    carrusel.setPointerCapture(evento.pointerId);
    carrusel.classList.add("arrastrando");
  }
  if (!arrastreNivel.movido) return;

  const posicion = arrastreNivel.base - dx / arrastreNivel.paso;
  colocarTarjetas(Math.max(-0.3, Math.min(tarjetasNivel.length - 0.7, posicion)), false);
});

function soltarCarrusel(evento, cancelado) {
  if (!arrastreNivel) return;
  const { movido, inicioX, base, paso } = arrastreNivel;
  arrastreNivel = null;
  carrusel.classList.remove("arrastrando");
  if (!movido) return;

  // Después de arrastrar, el navegador manda un clic: lo ignoramos
  suprimirClic = true;
  setTimeout(() => { suprimirClic = false; }, 0);

  const dx = evento.clientX - inicioX;
  let destino = Math.round(base - dx / paso);
  // Un arrastre corto pero decidido también cambia de nivel
  if (!cancelado && destino === base && Math.abs(dx) > 40) destino = base + (dx < 0 ? 1 : -1);
  irANivel(cancelado ? base : destino);
}

carrusel.addEventListener("pointerup", (evento) => soltarCarrusel(evento, false));
carrusel.addEventListener("pointercancel", (evento) => soltarCarrusel(evento, true));

irANivel(0);
colocarTarjetas(0, false);

// ---------- Elementos de la partida ----------
const escena = document.querySelector(".escena");
const fondoEscena = document.getElementById("escena-fondo");
const barraObjetos = document.querySelector(".hotbar");
const slotEsponja = document.getElementById("slot-esponja");
const botonTienda = document.getElementById("menu-tienda");

// ---------- Misiones ----------
// Un pequeño recuadro arriba dice qué toca hacer. Durante el tutorial lo manda el pololo;
// después se usan las misiones de abajo, que dan BP al cumplirse.
const cuadroMision = document.getElementById("mision");
const textoMision = document.getElementById("mision-texto");
const progresoMision = document.getElementById("mision-progreso");
const etiquetaMision = document.getElementById("mision-etiqueta");
const simboloMision = document.getElementById("mision-simbolo");
const iconoMision = document.getElementById("mision-icono");
const panelMision = document.getElementById("mision-panel");
const puntoMision = document.getElementById("mision-punto");
let timerMision = null;

// etiqueta: "Objetivo" = lo que toca hacer para avanzar; "Misión" = retos que dan BP
function ponerMision(texto, progreso, etiqueta) {
  clearTimeout(timerMision);
  etiquetaMision.textContent = etiqueta || "Objetivo";
  simboloMision.textContent = etiqueta === "Misión" ? "!" : "?";
  cuadroMision.classList.remove("cumplida");
  if (!texto) {
    cuadroMision.hidden = true;
    return;
  }
  const cambio = textoMision.textContent !== texto;
  textoMision.textContent = texto;
  progresoMision.textContent = progreso || "";
  cuadroMision.hidden = false;
  ubicarMision();
  if (cambio) {
    // El icono se mueve y deja un puntito hasta que el jugador lo abre
    cuadroMision.classList.remove("nueva");
    void cuadroMision.offsetWidth;   // reinicia la animación
    cuadroMision.classList.add("nueva");
    if (!panelMision.hidden) return;
    puntoMision.hidden = false;
  }
}

// El icono va en la esquina superior izquierda del escenario; si el engranaje de configuración
// (que flota sobre la página) tapa esa esquina, se pone justo a su lado, en la misma fila
function ubicarMision() {
  const caja = escena.getBoundingClientRect();
  if (!caja.width) return;
  const engranaje = document.getElementById("btn-config").getBoundingClientRect();
  const margen = Math.max(8, caja.width * 0.01);
  let izq = margen;
  let arriba = margen;
  if (engranaje.right + 8 > caja.left && engranaje.left < caja.right) {
    izq = Math.max(margen, engranaje.right + 8 - caja.left);
    arriba = Math.max(margen, engranaje.top - caja.top);
  }
  cuadroMision.style.left = izq + "px";
  cuadroMision.style.top = arriba + "px";
}
window.addEventListener("resize", ubicarMision);

// Clic en el icono: muestra u oculta el objetivo
function abrirMision(abrir) {
  panelMision.hidden = !abrir;
  iconoMision.setAttribute("aria-expanded", String(abrir));
  if (abrir) puntoMision.hidden = true;
}
iconoMision.addEventListener("click", () => abrirMision(panelMision.hidden));

// Misiones de después del tutorial (se pueden agregar más; van en orden)
//  - progreso: función que dice cuánto lleva el jugador;  meta: cuánto necesita;  recompensa: BP
const MISIONES = [
  { texto: "Planta dos plantas diferentes", meta: 2, recompensa: 4, progreso: () => estado.especiesPlantadas.length },
  { texto: "Registra 3 insectos en la enciclopedia", meta: 3, recompensa: 5, progreso: () => insectosDescubiertos.length }
];

function mostrarMisionLibre() {
  const mision = MISIONES[estado.misionActual];
  if (!mision) {
    ponerMision("¡Cumpliste todas las misiones por ahora!", "", "Misión");
    timerMision = setTimeout(() => ponerMision(null), 6000);
    return;
  }
  ponerMision(mision.texto, Math.min(mision.progreso(), mision.meta) + " / " + mision.meta, "Misión");
}

// Se llama cada vez que pasa algo que podría cumplir la misión (plantar, descubrir un insecto...)
function revisarMisiones() {
  if (!estado.tutorialTerminado) return;
  const mision = MISIONES[estado.misionActual];
  if (!mision) return;
  if (mision.progreso() < mision.meta) {
    mostrarMisionLibre();
    return;
  }
  // ¡Cumplida!
  estado.monedas += mision.recompensa;
  mostrarMonedas();
  animarSaldo(mision.recompensa);
  sonarBrillos();
  estado.misionActual++;
  ponerMision("¡Misión cumplida! +" + mision.recompensa + " BP", "", "Misión");
  abrirMision(true);   // se muestra sola un momento
  cuadroMision.classList.add("cumplida");
  timerMision = setTimeout(() => { mostrarMisionLibre(); abrirMision(false); }, 3200);
}

// ---------- Tutorial del pololo verde ----------
// Cada secuencia es una lista de mensajes. Se pueden cambiar sin tocar el resto del código.
//  - texto:         lo que dice el pololo
//  - desenfoque:    false si el fondo debe verse nítido (si no se escribe, se desenfoca)
//  - resalta:       id del elemento que se marca con borde amarillo
//  - regalo:        BichiPesos que recibe el jugador en ese paso
//  - espera:        el pololo espera a que el jugador haga algo (no hay flecha)
//  - requiereTienda: la tienda debe estar abierta en ese paso
//  - alMostrar:     algo que ocurre cuando aparece ese mensaje

// 1) Presentación y limpieza
const PASOS_INTRO = [
  { texto: "¡Oh, hola, y bienvenido a Bichi!", mision: "Habla con el pololo" },
  { texto: "Yo soy San Juan verde, o para los amigos, Pololo verde. Habito aquí en Chile y…" },
  { texto: "Mmm… veo que observas el fondo. Sí, está un poco descuidado, y en esas telarañas ya no vive nadie.", desenfoque: false },
  { texto: "¿Te parece si arreglamos un poco?", desenfoque: false },
  { texto: "Antes de que se me olvide, te explicaré unas cositas muy importantes para hacer el cambio en este lugar." },
  { texto: "Al costado izquierdo tienes un menú con distintos íconos.", resalta: "menu-izq" },
  { texto: "El ícono de la H es para ir a la fabricación de tu hotel de insectos, pero eso lo veremos más adelante.", resalta: "menu-hotel" },
  { texto: "También tienes tu propio diario de campo, donde podrás ver todos los insectos que encuentres durante tu experiencia.", resalta: "menu-enciclopedia" },
  { texto: "Y luego tenemos la tienda. En ella podrás comprar distintas herramientas y artículos para ir mejorando esta terraza, para que distintos insectos se acerquen aquí.", resalta: "menu-tienda" },
  { texto: "Pero… te preguntarás cómo comprar. Para eso tenemos los increíbles BichiPesos (BP). ¡Los conseguirás al regar tus plantas y al encontrar insectos nuevos!", resalta: "saldo" },
  { texto: "Pero, por el momento, ¡yo te daré 10 BP para que comencemos!", resalta: "saldo", regalo: 10 },
  { texto: "¿Ves esa esponja en tu inventario? ¡Utilicémosla para limpiar este lugar! Haz clic en ella y, con el clic presionado, muévela por la pantalla hasta limpiar todo.", desenfoque: false, resalta: "slot-esponja", mision: "Limpia el balcón con la esponja" }
];

// 2) Después de limpiar: el pololo muestra la tienda
const PASOS_DESPUES_DE_LIMPIAR = [
  { texto: "¡Buen trabajo! Ahora está mejor.", desenfoque: false, mision: "Habla con el pololo" },
  {
    texto: "Pero podría ser mucho mejor… ¡te mostraré la tienda!",
    resalta: "menu-tienda",
    mision: "Abre la tienda",
    espera: "abrir-tienda",
    alMostrar: () => { botonTienda.disabled = false; }
  }
];

// 3) Con la tienda abierta
const PASOS_EN_LA_TIENDA = [
  { texto: "¡Mira cuántas cosas! Aquí arriba están las herramientas y los materiales para mejorar tu terraza.", resalta: "tienda-herramientas", requiereTienda: true, mision: "Habla con el pololo" },
  { texto: "Y aquí abajo están las semillas. Cada planta puede atraer insectos distintos, ¡así que elige con cuidado!", resalta: "tienda-semillas", requiereTienda: true },
  { texto: "Cada cosa tiene su precio en BP. Si no te alcanzan, ¡tendrás que juntar más!", resalta: "saldo", requiereTienda: true },
  { texto: "Para empezar, compremos semillas de manzanilla. ¡Cuestan 2 BP!", resalta: "comprar-semillas-manzanilla", requiereTienda: true, espera: "comprar-manzanilla",
    mision: "Compra semillas de manzanilla",
    // recién ahora se abre el botón de la manzanilla
    alMostrar: () => { estado.puedeComprarManzanilla = true; actualizarTienda(); } }
];

// 4) Después de comprar la manzanilla
const PASOS_COMPRA_HECHA = [
  { texto: "¡Excelente! Mira cómo bajó tu saldo y cómo llegaron tus semillas al inventario.", resalta: "slot-semillas-manzanilla", mision: "Habla con el pololo" }
];

// 5) Plantar: el jugador arrastra las semillas hasta la maceta de la derecha
const PASOS_PLANTAR = [
  {
    texto: "Ahora haz clic en tus semillas del inventario y luego haz clic sobre la maceta de la derecha para plantarlas.",
    desenfoque: false,
    mision: "Planta las semillas en la maceta de la derecha",
    resalta: ["slot-semillas-manzanilla", "zona-maceta"],
    espera: "plantar",
    alMostrar: () => {
      cerrarTienda();
      estado.puedePlantar = true;
      aplicarEstadoSlots();
    }
  }
];

// 6) Ya plantada
const PASOS_PLANTADA = [
  { texto: "¡Mira, ya brotó! Debajo de la maceta hay una barra que muestra cuánto le falta para crecer.", desenfoque: false, resalta: "barra-crecimiento", mision: "Habla con el pololo" },
  { texto: "Te dejo mirando cómo crece. ¡Ya vuelvo!", desenfoque: false }
];

// 7) La planta tiene sed
const PASOS_SED = [
  { texto: "¡Oh, oh! ¿Ves esa gotita? Tu manzanilla tiene sed y dejó de crecer.", desenfoque: false, resalta: "icono-gota", mision: "Habla con el pololo" },
  { texto: "Las plantas necesitan agua para crecer sanas. ¡Hay una regadera sobre la mesa de la derecha! Haz clic en ella para guardarla en tu inventario.",
    desenfoque: false,
    resalta: "zona-regadera",
    mision: "Toma la regadera de la mesa",
    espera: "tomar-regadera",
    alMostrar: () => {
      zonaRegadera.hidden = false;
      zonaRegadera.disabled = false;
    }
  }
];

// 8) Regar
const PASOS_REGAR = [
  {
    texto: "¡Muy bien! Ahora selecciona la regadera en tu inventario y haz clic sobre tu manzanilla para regarla.",
    desenfoque: false,
    resalta: ["slot-regadera", "zona-maceta"],
    mision: "Riega tu manzanilla con la regadera",
    espera: "regar",
    alMostrar: () => {
      estado.regaderaUsable = true;
      aplicarEstadoSlots();
    }
  }
];

// 9) La planta se recupera
const PASOS_RECUPERADA = [
  { texto: "¡Funcionó! Tu manzanilla se recuperó y volvió a crecer. Además, regar te dio 1 BP: cada vez que riegues una planta recibirás la mitad de lo que costaron sus semillas.", desenfoque: false, resalta: "saldo", mision: "Habla con el pololo" }
];

// 10) La manzanilla florece
const PASOS_FINAL = [
  { texto: "¡Mira esa manzanilla! Ya floreció gracias a tus cuidados.", desenfoque: false, mision: "Habla con el pololo" },
  { texto: "¿Ves la otra maceta, la de la izquierda? Aún está vacía. Pasa por la tienda, compra semillas de rosa y plántalas ahí.", desenfoque: false, resalta: "zona-maceta-izq" },
  { texto: "Esto es todo por ahora. Me haré pequeñito para volar por tu terraza. ¡Pronto habrá más cosas por descubrir!", desenfoque: false }
];

const guia = document.getElementById("guia");
const textoGlobo = document.getElementById("globo-texto");
const botonSiguiente = document.getElementById("btn-siguiente");

let secuencia = [];
let pasoActual = 0;
let alTerminarSecuencia = null;
let esperaActual = null;
let elementosResaltados = [];

// Quita el borde amarillo de los elementos que estaban marcados
function quitarResaltado() {
  elementosResaltados.forEach((elemento) => elemento.classList.remove("resaltado"));
  elementosResaltados = [];
}

// Entrega los BP del regalo, una sola vez
function entregarRegalo(cantidad) {
  if (estado.regaloEntregado) return;
  estado.regaloEntregado = true;
  estado.monedas += cantidad;
  mostrarMonedas();
}

// Muestra el mensaje del paso actual
function mostrarPaso() {
  const paso = secuencia[pasoActual];

  textoGlobo.textContent = paso.texto;
  if (paso.mision !== undefined) ponerMision(paso.mision);
  fondoEscena.classList.toggle("desenfocado", paso.desenfoque !== false);

  // Si el paso espera una acción del jugador, no hay flecha
  esperaActual = paso.espera || null;
  botonSiguiente.hidden = Boolean(esperaActual);

  if (paso.requiereTienda && tienda.hidden) abrirTienda();
  if (paso.regalo) entregarRegalo(paso.regalo);
  if (paso.alMostrar) paso.alMostrar();

  quitarResaltado();
  if (paso.resalta) {
    // "resalta" puede ser un id o una lista de ids
    const ids = Array.isArray(paso.resalta) ? paso.resalta : [paso.resalta];
    elementosResaltados = ids
      .map((id) => document.getElementById(id))
      .filter(Boolean);
    elementosResaltados.forEach((elemento) => elemento.classList.add("resaltado"));
  }

  // Foco para quien use el teclado
  const primero = elementosResaltados[0];
  if (!botonSiguiente.hidden) {
    botonSiguiente.focus({ preventScroll: true });
  } else if (primero && primero.tagName === "BUTTON" && !primero.disabled) {
    primero.focus({ preventScroll: true });
  }
}

function iniciarSecuencia(pasos, alTerminar) {
  secuencia = pasos;
  pasoActual = 0;
  alTerminarSecuencia = alTerminar || null;
  guia.hidden = false;
  mostrarPaso();
}

// Pasa al siguiente mensaje; si no quedan, termina la secuencia
function avanzar() {
  pasoActual++;
  if (pasoActual < secuencia.length) {
    mostrarPaso();
    return;
  }

  const secuenciaTerminada = secuencia;
  if (alTerminarSecuencia) alTerminarSecuencia();

  // Si no empezó otra secuencia, el pololo se despide
  if (secuencia === secuenciaTerminada) {
    guia.hidden = true;
    fondoEscena.classList.remove("desenfocado");
  }
}

botonSiguiente.addEventListener("click", avanzar);

function iniciarTutorial() {
  iniciarSecuencia(PASOS_INTRO, () => {
    // Ahora sí se puede usar la esponja (sigue resaltada hasta que la elijas)
    slotEsponja.disabled = false;
  });
}

// ---------- Tienda ----------
const tienda = document.getElementById("tienda");
const botonCerrarTienda = document.getElementById("tienda-cerrar");
const listaHerramientas = document.getElementById("lista-herramientas");
const listaSemillas = document.getElementById("lista-semillas");
const avisoTienda = document.getElementById("tienda-aviso");
const tarjetasTienda = {};  // guarda la tarjeta y el botón de cada producto

// Crea la tarjeta de un producto
function crearTarjeta(producto) {
  const tarjeta = document.createElement("article");
  tarjeta.className = "producto";

  const foto = document.createElement("div");
  foto.className = "producto-foto";
  const imagen = document.createElement("img");
  imagen.src = producto.imagen;
  imagen.alt = "";
  imagen.onerror = () => imagen.remove(); // si falta la imagen, queda el cuadro verde
  foto.appendChild(imagen);

  const nombre = document.createElement("p");
  nombre.className = "producto-nombre";
  nombre.textContent = producto.nombre;

  const precio = document.createElement("p");
  precio.className = "producto-precio";
  const iconoPrecio = document.createElement("img");
  iconoPrecio.src = "assets/iconos/icono-bichipeso.png";
  iconoPrecio.alt = "BichiPesos";
  const cifra = document.createElement("span");
  cifra.textContent = producto.precio;
  precio.append(iconoPrecio, cifra);

  const boton = document.createElement("button");
  boton.className = "producto-comprar";
  boton.id = "comprar-" + producto.id;
  boton.addEventListener("click", () => comprar(producto));

  tarjeta.append(foto, nombre, precio, boton);
  tarjetasTienda[producto.id] = { tarjeta, boton };
  return tarjeta;
}

// ¿Se puede comprar este producto ahora?
// Cada planta (semilla) se compra UNA sola vez
const yaCompradaUnaVez = (producto) => producto.tipo === "semilla" && !!estado.semillasCompradas[producto.id];

function estaDisponible(producto) {
  if (yaCompradaUnaVez(producto)) return false;
  return producto.disponibleSi ? producto.disponibleSi() : producto.disponible;
}

// Actualiza los botones de la tienda según lo que el jugador ya puede comprar
function actualizarTienda() {
  PRODUCTOS.forEach((producto) => {
    const { tarjeta, boton } = tarjetasTienda[producto.id];
    const disponible = estaDisponible(producto);
    tarjeta.classList.toggle("no-disponible", !disponible);
    boton.disabled = !disponible;
    boton.textContent = disponible
      ? "Comprar"
      : (yaCompradaUnaVez(producto) ? "Comprada" : (producto.etiquetaNo ? producto.etiquetaNo() : "Comprar"));
    boton.setAttribute(
      "aria-label",
      (disponible ? "Comprar " : "No disponible aún: ") + producto.nombre
    );
  });
}

PRODUCTOS.forEach((producto) => {
  const lista = producto.tipo === "herramienta" ? listaHerramientas : listaSemillas;
  lista.appendChild(crearTarjeta(producto));
});
actualizarTienda();

function ampliarTienda() {
  if (estado.tiendaAmpliada) return;
  estado.tiendaAmpliada = true;
  actualizarTienda();
  avisarTiendaNueva();
  aplicarEstadoSlots();
}

// El botón de la tienda tintinea cuando hay productos nuevos por descubrir (se apaga al abrirla)
function avisarTiendaNueva() {
  botonTienda.classList.add("tintinea");
  botonTienda.setAttribute("aria-label", "Tienda: ¡hay productos nuevos!");
}

function abrirTienda() {
  botonTienda.classList.remove("tintinea");
  botonTienda.setAttribute("aria-label", "Tienda");
  tienda.hidden = false;
  escena.classList.add("tienda-abierta");
  avisoTienda.textContent = "";
  // Si el pololo esperaba que se abriera la tienda, sigue con la explicación
  if (esperaActual === "abrir-tienda") avanzar();
}

function cerrarTienda() {
  tienda.hidden = true;
  escena.classList.remove("tienda-abierta");
}

botonTienda.addEventListener("click", abrirTienda);
botonCerrarTienda.addEventListener("click", cerrarTienda);

// Compra un producto: descuenta el saldo y lo guarda en el inventario
function comprar(producto) {
  if (!estaDisponible(producto)) return;
  if (estado.monedas < producto.precio) {
    avisoTienda.textContent = "Te faltan BP para comprar esto.";
    return;
  }

  estado.monedas -= producto.precio;
  mostrarMonedas();
  estado.inventario[producto.id] = (estado.inventario[producto.id] || 0) + 1;
  if (producto.tipo === "semilla") estado.semillasCompradas[producto.id] = true;
  if (producto.id === "semillas-rosa") estado.rosaComprada = true;
  if (producto.id === "semillas-manzanilla") {
    // una sola compra: el botón se bloquea para que no gasten todos los BP aquí
    estado.manzanillaComprada = true;
    estado.puedeComprarManzanilla = false;
  }
  dibujarInventario();
  actualizarTienda();
  avisoTienda.textContent = "¡Compraste " + producto.nombre + "!";

  if (esperaActual === "comprar-manzanilla" && producto.id === "semillas-manzanilla") {
    avanzar();
  }
}

// ---------- Barra de objetos (inventario) ----------
function hayObjetosEnLaBarra() {
  return !slotEsponja.hidden || barraObjetos.querySelector(".slot-dinamico") !== null;
}

// Muestra la barra si tiene objetos y la esconde si quedó vacía
function actualizarBarra() {
  if (hayObjetosEnLaBarra()) {
    barraObjetos.hidden = false;
    barraObjetos.classList.remove("saliendo");
  } else {
    barraObjetos.classList.add("saliendo");
    setTimeout(() => {
      if (!hayObjetosEnLaBarra()) barraObjetos.hidden = true;
    }, 600);
  }
}

// Dibuja una casilla por cada objeto comprado
function dibujarInventario() {
  barraObjetos.querySelectorAll(".slot-dinamico").forEach((slot) => slot.remove());

  [...PRODUCTOS, ...OBJETOS_EXTRA].forEach((producto) => {
    const cantidad = estado.inventario[producto.id] || 0;
    if (cantidad <= 0) return;

    const slot = document.createElement("button");
    slot.className = "slot slot-dinamico";
    slot.id = "slot-" + producto.id;
    slot.disabled = true; // se activa solo cuando el juego lo permite (ver aplicarEstadoSlots)
    slot.setAttribute("aria-label", producto.nombre + ", cantidad " + cantidad);

    const imagen = document.createElement("img");
    imagen.src = producto.imagen;
    imagen.alt = "";
    imagen.onerror = () => {
      // Si falta la imagen, se escribe el nombre para que la casilla no quede vacía
      imagen.remove();
      const etiqueta = document.createElement("span");
      etiqueta.className = "slot-etiqueta";
      etiqueta.textContent = producto.nombre;
      slot.prepend(etiqueta);
    };

    const numero = document.createElement("span");
    numero.className = "slot-cantidad";
    numero.textContent = cantidad;

    if (producto.sinCantidad) slot.append(imagen);
    else slot.append(imagen, numero);
    barraObjetos.appendChild(slot);
  });

  aplicarEstadoSlots();
  actualizarBarra();
}

// Activa o apaga las casillas según lo que el jugador puede hacer en ese momento
function aplicarEstadoSlots() {
  // Cada casilla de semillas se activa solo si hay una maceta donde plantarla
  barraObjetos.querySelectorAll('.slot-dinamico[id^="slot-semillas-"]').forEach((slot) => {
    const idSemilla = slot.id.replace("slot-", "");
    slot.disabled = !macetaParaSemilla(idSemilla);
    slot.classList.toggle("seleccionado", estado.semillaSeleccionada === idSemilla);
    slot.setAttribute("aria-pressed", String(estado.semillaSeleccionada === idSemilla));
  });

  // Maceta: se activa si queda un lugar libre en el piso. Saco de tierra: si hay una maceta sin tierra.
  const slotMaceta = document.getElementById("slot-maceta-terracota");
  if (slotMaceta) {
    slotMaceta.disabled = !hayLugarLibre();
    slotMaceta.classList.toggle("seleccionado", estado.semillaSeleccionada === "maceta-terracota");
    slotMaceta.setAttribute("aria-pressed", String(estado.semillaSeleccionada === "maceta-terracota"));
  }
  const slotTierra = document.getElementById("slot-saco-tierra");
  if (slotTierra) {
    slotTierra.disabled = !macetaParaSemilla("saco-tierra");
    slotTierra.classList.toggle("seleccionado", estado.semillaSeleccionada === "saco-tierra");
    slotTierra.setAttribute("aria-pressed", String(estado.semillaSeleccionada === "saco-tierra"));
  }

  const regadera = document.getElementById("slot-regadera");
  if (regadera) {
    regadera.disabled = !estado.regaderaUsable;
    regadera.classList.toggle("seleccionado", estado.regaderaSeleccionada);
    regadera.setAttribute("aria-pressed", String(estado.regaderaSeleccionada));
  }

  actualizarZonas();
}

// ---------- Limpieza con la esponja ----------
const esponjaCursor = document.getElementById("esponja-cursor");
const lienzo = document.getElementById("fondo-sucio");
const ctx = lienzo.getContext("2d");

// Ajustes que puedes cambiar
const RADIO_ESPONJA = 85;     // tamaño de la zona que limpia (en píxeles de la imagen de 1920x1080)
const META_LIMPIEZA = 0.85;   // 0.85 = cuando se limpia el 85 %, el resto se desvanece solo

// El lienzo tiene el mismo tamaño que tus escenarios
const ANCHO_LIENZO = 1920;
const ALTO_LIENZO = 1080;
lienzo.width = ANCHO_LIENZO;
lienzo.height = ALTO_LIENZO;

// Dibuja el balcón sucio en el lienzo
const imagenSucia = new Image();
imagenSucia.onload = () => ctx.drawImage(imagenSucia, 0, 0, ANCHO_LIENZO, ALTO_LIENZO);
imagenSucia.onerror = () => console.warn("No se pudo cargar el balcón sucio");
imagenSucia.src = "assets/escenarios/balcon-sucio.png";

// Para saber cuánto se ha limpiado, dividimos la imagen en una cuadrícula de celdas
// y marcamos las que la esponja ya pasó
const TAMANO_CELDA = 40;
const COLUMNAS = Math.ceil(ANCHO_LIENZO / TAMANO_CELDA);
const FILAS = Math.ceil(ALTO_LIENZO / TAMANO_CELDA);
const TOTAL_CELDAS = COLUMNAS * FILAS;
const celdasLimpias = new Uint8Array(TOTAL_CELDAS);
let cantidadLimpias = 0;

function marcarCeldas(x, y) {
  const r = RADIO_ESPONJA * 0.8;
  const col0 = Math.max(0, Math.floor((x - r) / TAMANO_CELDA));
  const col1 = Math.min(COLUMNAS - 1, Math.floor((x + r) / TAMANO_CELDA));
  const fila0 = Math.max(0, Math.floor((y - r) / TAMANO_CELDA));
  const fila1 = Math.min(FILAS - 1, Math.floor((y + r) / TAMANO_CELDA));

  for (let fila = fila0; fila <= fila1; fila++) {
    for (let col = col0; col <= col1; col++) {
      const indice = fila * COLUMNAS + col;
      if (celdasLimpias[indice]) continue;
      const centroX = col * TAMANO_CELDA + TAMANO_CELDA / 2;
      const centroY = fila * TAMANO_CELDA + TAMANO_CELDA / 2;
      if ((centroX - x) ** 2 + (centroY - y) ** 2 <= r * r) {
        celdasLimpias[indice] = 1;
        cantidadLimpias++;
      }
    }
  }
}

// Borra la suciedad en un punto, con bordes suaves
function borrarEn(x, y) {
  ctx.globalCompositeOperation = "destination-out";
  const degradado = ctx.createRadialGradient(x, y, 0, x, y, RADIO_ESPONJA);
  degradado.addColorStop(0, "rgba(0, 0, 0, 1)");
  degradado.addColorStop(0.7, "rgba(0, 0, 0, 0.85)");
  degradado.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = degradado;
  ctx.beginPath();
  ctx.arc(x, y, RADIO_ESPONJA, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = "source-over";
  marcarCeldas(x, y);
}

// Convierte la posición del mouse a la posición dentro de la imagen
function posicionEnLienzo(evento) {
  const caja = lienzo.getBoundingClientRect();
  return {
    x: (evento.clientX - caja.left) * (ANCHO_LIENZO / caja.width),
    y: (evento.clientY - caja.top) * (ALTO_LIENZO / caja.height)
  };
}

// Selecciona o guarda la esponja
function seleccionarEsponja(activa) {
  estado.esponjaSeleccionada = activa;
  slotEsponja.classList.toggle("seleccionado", activa);
  escena.classList.toggle("modo-esponja", activa);
  esponjaCursor.hidden = !activa;
  if (activa) {
    quitarResaltado();
    if (!estado.limpiezaCompleta) { barraLimpieza.hidden = false; dibujarBarraLimpieza(); }
  }
}

slotEsponja.addEventListener("click", () => {
  if (estado.limpiezaCompleta) return;
  seleccionarEsponja(!estado.esponjaSeleccionada);
});

// Atajos: tecla 1 para tomar o guardar la esponja, Esc para guardarla o cerrar la tienda
document.addEventListener("keydown", (evento) => {
  if (evento.key === "Escape" && !panelConfig.hidden) {
    cerrarConfig();
    return;
  }
  if (evento.key === "Escape" && !tienda.hidden) {
    cerrarTienda();
    return;
  }
  if (slotEsponja.disabled || slotEsponja.hidden || estado.limpiezaCompleta) return;
  if (evento.key === "1") seleccionarEsponja(!estado.esponjaSeleccionada);
  if (evento.key === "Escape") seleccionarEsponja(false);
});

// La esponja sigue al mouse dentro de la escena
escena.addEventListener("pointermove", (evento) => {
  const caja = escena.getBoundingClientRect();
  esponjaCursor.style.left = (evento.clientX - caja.left) + "px";
  esponjaCursor.style.top = (evento.clientY - caja.top) + "px";
});

escena.addEventListener("pointerenter", () => {
  if (estado.esponjaSeleccionada) esponjaCursor.hidden = false;
});

escena.addEventListener("pointerleave", () => {
  esponjaCursor.hidden = true;
});

// Frotar: mantener el clic presionado y mover
let frotando = false;
let ultimoPunto = null;

lienzo.addEventListener("pointerdown", (evento) => {
  if (!estado.esponjaSeleccionada || estado.limpiezaCompleta) return;
  frotando = true;
  lienzo.setPointerCapture(evento.pointerId);
  ultimoPunto = posicionEnLienzo(evento);
  borrarEn(ultimoPunto.x, ultimoPunto.y);
  esponjaCursor.classList.add("frotando");
});

lienzo.addEventListener("pointermove", (evento) => {
  if (!frotando) return;
  const punto = posicionEnLienzo(evento);

  // Borramos también los puntos intermedios para que no queden huecos al mover rápido
  const dx = punto.x - ultimoPunto.x;
  const dy = punto.y - ultimoPunto.y;
  const pasos = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (RADIO_ESPONJA / 4)));
  for (let i = 1; i <= pasos; i++) {
    borrarEn(ultimoPunto.x + (dx * i) / pasos, ultimoPunto.y + (dy * i) / pasos);
  }

  ultimoPunto = punto;
  comprobarLimpieza();
});

function soltarEsponja() {
  frotando = false;
  ultimoPunto = null;
  esponjaCursor.classList.remove("frotando");
  comprobarLimpieza();
}

lienzo.addEventListener("pointerup", soltarEsponja);
lienzo.addEventListener("pointercancel", soltarEsponja);

// ¿Ya está lo suficientemente limpio?
const barraLimpieza = document.getElementById("barra-limpieza");
const limpiezaRelleno = document.getElementById("limpieza-relleno");
const limpiezaBurbujas = document.getElementById("limpieza-burbujas");

// Dibuja el nivel de limpieza (0 a 1): 100 % = lo necesario para dar por limpio el balcón
function dibujarBarraLimpieza() {
  const nivel = Math.max(0, Math.min(1, cantidadLimpias / (TOTAL_CELDAS * META_LIMPIEZA)));
  const pct = Math.round(nivel * 100);
  limpiezaRelleno.style.width = pct + "%";
  limpiezaBurbujas.style.left = pct + "%";
  barraLimpieza.setAttribute("aria-valuenow", String(pct));
}

function comprobarLimpieza() {
  dibujarBarraLimpieza();
  if (estado.limpiezaCompleta) return;
  if (cantidadLimpias / TOTAL_CELDAS >= META_LIMPIEZA) completarLimpieza();
}

function completarLimpieza() {
  if (estado.limpiezaCompleta) return;   // por si se llama dos veces
  estado.limpiezaCompleta = true;
  frotando = false;
  seleccionarEsponja(false);
  slotEsponja.disabled = true;
  dibujarBarraLimpieza();
  barraLimpieza.classList.add("completa");
  setTimeout(() => { barraLimpieza.hidden = true; }, 1600);
  quitarResaltado();

  // La suciedad que queda se desvanece y se ve el balcón limpio
  sonarBrillos();
  lienzo.classList.add("desvanecer");
  setTimeout(() => { lienzo.hidden = true; }, 1300);

  // Ya limpio, la esponja se guarda y sale del inventario
  setTimeout(() => {
    slotEsponja.hidden = true;
    actualizarBarra();
  }, 1300);

  // Primero las macetas: sin diálogo, solo el objetivo arriba
  setTimeout(() => {
    ponerMision("Levanta las dos macetas");
    activarMacetas();
  }, 1600);

  // Cuando las dos están de pie, vuelve el pololo: felicita, muestra la tienda y guía la primera compra
  alLevantarMacetas = () => {
    setTimeout(() => {
      iniciarSecuencia(PASOS_DESPUES_DE_LIMPIAR, () => {
        iniciarSecuencia(PASOS_EN_LA_TIENDA, () => {
          iniciarSecuencia(PASOS_COMPRA_HECHA, () => {
            iniciarSecuencia(PASOS_PLANTAR, () => {
              iniciarSecuencia(PASOS_PLANTADA, () => ponerMision("Espera a que crezca tu manzanilla"));
            });
          });
        });
      });
    }, 500);
  };
}

// ---------- Plantar y crecer ----------
const zonaRegadera = document.getElementById("zona-regadera");
const semillaArrastre = document.getElementById("semilla-arrastre");
const regaderaCursor = document.getElementById("regadera-cursor");

// Cuánto mide, en cqw, 1 píxel de las imágenes de los escenarios (1672 px de ancho = 100 cqw)
const ESCALA_CQW = 100 / 1672;

// Cada especie tiene sus imágenes por etapa y los datos para calzar su lienzo sobre la maceta:
//  - anclaX / anclaY: punto del lienzo que se apoya en la base de la maceta
//  - escala: tamaño de la imagen en el escenario (si la planta se ve muy grande o chica, cambia este número)
const ESPECIES = {
  manzanilla: {
    etapaInicial: "pequena",
    imagenes: {
      pequena: "assets/plantas/manzanilla-pequena.png",
      mediana: "assets/plantas/manzanilla-mediana.png",
      sed:     "assets/plantas/manzanilla-mediana-sed.png",
      grande:  "assets/plantas/manzanilla-grande.png",
      marchita: "assets/plantas/manzanilla-marchita.png"
    },
    lienzo: { ancho: 1054, anclaX: 552, anclaY: 1153, escala: 0.292 }
  },
  rosa: {
    etapaInicial: "pequena",   // parte desde el brote más pequeño, como todas
    imagenes: {
      pequena: "assets/plantas/manzanilla-pequena.png",   // el brote en maceta que ya teníamos
      mediana: "assets/plantas/rosa-mediana.png",
      sed:     "assets/plantas/rosa-sed.png",
      grande:  "assets/plantas/rosa-flor.png",
      marchita: "assets/plantas/rosa-marchita.png"
    },
    lienzo: { ancho: 619, anclaX: 313.06, anclaY: 848.36, escala: 0.415 },
    // El brote es la imagen de la manzanilla: se achica para que su maceta mida igual que la de la rosa
    lienzoEtapa: { pequena: { ancho: 1054, anclaX: 552, anclaY: 1153, escala: 0.262 } }
  },
  pasiflora: {
    etapaInicial: "pequena",   // como todas: parte desde el brote más pequeño
    imagenes: {
      pequena: "assets/plantas/manzanilla-pequena.png",   // el brote en maceta que ya teníamos
      mediana: "assets/plantas/pasiflora-mediana.png",
      sed:     "assets/plantas/pasiflora-sed.png",
      grande:  "assets/plantas/pasiflora-flor.png",
      marchita: "assets/plantas/pasiflora-marchita.png"
    },
    lienzo: { ancho: 619, anclaX: 313.06, anclaY: 848.36, escala: 0.415 },
    lienzoEtapa: { pequena: { ancho: 1054, anclaX: 552, anclaY: 1153, escala: 0.262 } }
  },
  "calle-calle": {
    etapaInicial: "pequena",
    imagenes: {
      pequena: "assets/plantas/calle-calle-pequena.png",
      mediana: "assets/plantas/calle-calle-mediana.png",
      sed: "assets/plantas/calle-calle-sed.png",
      grande: "assets/plantas/calle-calle-flor.png",
      marchita: "assets/plantas/calle-calle-marchita.png"
    },
    lienzo: { ancho: 529, anclaX: 276.0, anclaY: 734.5, escala: 0.584, cimaSed: 135 }
  },
  lavanda: {
    etapaInicial: "pequena",
    imagenes: {
      pequena: "assets/plantas/lavanda-pequena.png",
      mediana: "assets/plantas/lavanda-mediana.png",
      crecida: "assets/plantas/lavanda-crecida.png",
      sed: "assets/plantas/lavanda-sed.png",
      grande: "assets/plantas/lavanda-flor.png",
      marchita: "assets/plantas/lavanda-marchita.png"
    },
    lienzo: { ancho: 529, anclaX: 276.0, anclaY: 734.5, escala: 0.584, cimaSed: 144 }
  },
  malamadre: {
    etapaInicial: "pequena",
    imagenes: {
      pequena: "assets/plantas/malamadre-pequena.png",
      mediana: "assets/plantas/malamadre-mediana.png",
      crecida: "assets/plantas/malamadre-crecida.png",
      sed: "assets/plantas/malamadre-sed.png",
      grande: "assets/plantas/malamadre-flor.png",
      marchita: "assets/plantas/malamadre-marchita.png"
    },
    lienzo: { ancho: 529, anclaX: 276.0, anclaY: 734.5, escala: 0.584, cimaSed: 287 }
  },
  "salvia-chilena": {
    etapaInicial: "pequena",
    imagenes: {
      pequena: "assets/plantas/salvia-chilena-pequena.png",
      mediana: "assets/plantas/salvia-chilena-mediana.png",
      crecida: "assets/plantas/salvia-chilena-crecida.png",
      sed: "assets/plantas/salvia-chilena-sed.png",
      grande: "assets/plantas/salvia-chilena-flor.png",
      marchita: "assets/plantas/salvia-chilena-marchita.png"
    },
    lienzo: { ancho: 529, anclaX: 276.0, anclaY: 734.5, escala: 0.584, cimaSed: 166 }
  },
  "lengua-de-suegra": {
    etapaInicial: "pequena",
    imagenes: {
      pequena: "assets/plantas/lengua-de-suegra-pequena.png",
      mediana: "assets/plantas/lengua-de-suegra-mediana.png",
      crecida: "assets/plantas/lengua-de-suegra-crecida.png",
      sed: "assets/plantas/lengua-de-suegra-sed.png",
      grande: "assets/plantas/lengua-de-suegra-flor.png",
      marchita: "assets/plantas/lengua-de-suegra-marchita.png"
    },
    lienzo: { ancho: 529, anclaX: 276.0, anclaY: 734.5, escala: 0.584, cimaSed: 218 }
  }
};

// Las dos macetas del balcón. x e y son el punto de la base de cada maceta, en cqw
const MACETAS = [
  {
    nombre: "derecha", x: 86.54, y: 30.5,
    sprite: document.getElementById("maceta-sprite"),
    sombra: document.getElementById("sombra-der"),
    zona: document.getElementById("zona-maceta"),
    planta: document.getElementById("planta"),
    barra: document.getElementById("barra-crecimiento"),
    relleno: document.getElementById("barra-relleno"),
    gota: document.getElementById("icono-gota")
  },
  {
    nombre: "izquierda", x: 17.08, y: 30.5,
    sprite: document.getElementById("maceta-sprite-izq"),
    sombra: document.getElementById("sombra-izq"),
    zona: document.getElementById("zona-maceta-izq"),
    planta: document.getElementById("planta-izq"),
    barra: document.getElementById("barra-crecimiento-izq"),
    relleno: document.getElementById("barra-relleno-izq"),
    gota: document.getElementById("icono-gota-izq")
  }
];

// Lo que cambia en cada maceta durante la partida
MACETAS.forEach((maceta) => {
  maceta.especie = null;    // manzanilla, rosa o null (vacía)
  maceta.etapa = "ninguna"; // pequena, mediana, sed, grande
  maceta.progreso = 0;      // de 0 (recién plantada) a 1 (florecida)
  maceta.pausada = false;
  maceta.regada = false;
  maceta.terminada = false;
  maceta.levantada = false; // las macetas empiezan tiradas
});

// Al limpiar el balcón las macetas se pueden tocar; cada clic la enderezan
function activarMacetas() {
  MACETAS.forEach((maceta) => {
    if (maceta.levantada) return;
    maceta.sprite.disabled = false;
    maceta.sprite.classList.add("activa");
  });
}

function levantarMaceta(maceta) {
  if (maceta.levantada) return;
  maceta.levantada = true;
  maceta.sprite.disabled = true;
  maceta.sprite.classList.remove("activa", "caida");
  setTimeout(() => maceta.sombra.classList.remove("caida"), 450);   // la sombra vuelve bajo la maceta al caer de pie
  maceta.sprite.classList.add("levantando");
  sonarPlop();
  setTimeout(() => {
    maceta.sprite.classList.remove("levantando");
    if (MACETAS.every((m) => m.levantada)) alLevantarMacetas();
  }, 1000);
}

MACETAS.forEach((maceta) => {
  maceta.sprite.addEventListener("click", () => levantarMaceta(maceta));
});

// Cuando las dos macetas están de pie, el pololo vuelve y sigue el tutorial
let alLevantarMacetas = () => {};

// Tiempos del crecimiento (PROVISORIOS, solo para probar; los puedes cambiar)
const CRECIMIENTO = {
  duracion: 15000,      // milisegundos desde que se planta hasta que florece (si nunca tuviera sed)
  etapaMediana: 0.5,    // a la mitad del camino el brote pasa a planta mediana
  etapaSed: 0.65,       // un poco después le da sed y se detiene
  marchitarDespues: 90000 // milisegundos que una planta florecida aguanta antes de secarse otra vez
};

// BP que entrega regar una planta: la mitad de lo que costaron sus semillas
// (manzanilla 2 BP -> 1 BP; rosa 4 BP -> 2 BP). Si el precio fuera impar, se redondea hacia abajo.
function recompensaDeRiego(especie) {
  const producto = PRODUCTOS.find((p) => p.id === "semillas-" + especie);
  return producto ? Math.floor(producto.precio / 2) : 0;
}

// Pequeño "+1 BP" que sube desde la maceta
function mostrarGanancia(maceta, cantidad) {
  const aviso = document.createElement("div");
  aviso.className = "bp-gana";
  aviso.textContent = "+" + cantidad + " BP";
  aviso.style.left = maceta.x + "cqw";
  aviso.style.top = (maceta.y - 16) + "cqw";
  escena.appendChild(aviso);
  setTimeout(() => aviso.remove(), 1600);
}

// La manzanilla de la maceta derecha es la del tutorial (el pololo la acompaña)
function esDelTutorial(maceta) {
  return maceta === MACETAS[0] && maceta.especie === "manzanilla" && !estado.tutorialTerminado;
}

const ESPECIES_NUEVAS = ["calle-calle", "pasiflora", "lavanda", "malamadre", "salvia-chilena", "lengua-de-suegra"];

// ¿Esta maceta puede recibir ahora este objeto (semilla o saco de tierra)?
function macetaAcepta(maceta, id) {
  if (id === "saco-tierra") return maceta.sinTierra === true;
  if (id === "semillas-manzanilla") return estado.puedePlantar && maceta === MACETAS[0] && !maceta.especie;
  if (id === "semillas-rosa") return estado.tutorialTerminado && maceta === MACETAS[1] && !maceta.especie;
  // La pasiflora va en las macetas nuevas, ya con tierra
  // Todas las demás plantas van en las macetas nuevas, ya con tierra
  if (ESPECIES_NUEVAS.includes(id.replace("semillas-", ""))) return estado.tiendaAmpliada && maceta.extra === true && !maceta.sinTierra && !maceta.especie;
  return false;
}

// ¿En qué maceta se puede usar este objeto ahora mismo? (null = en ninguna)
function macetaParaSemilla(id) {
  return MACETAS.find((m) => macetaAcepta(m, id)) || null;
}

function necesitaAgua(maceta) {
  return maceta.etapa === "sed" || maceta.etapa === "marchita" || maceta.etapa === "marchitaFlor";
}

// La zona de cada maceta solo se puede usar cuando recibe una semilla o cuando la planta tiene sed
function actualizarZonas() {
  MACETAS.forEach((maceta) => {
    // La zona (maceta y planta) responde cuando llevas una semilla para ella o la planta pide agua
    const recibeSemilla = Boolean(estado.semillaSeleccionada) && macetaAcepta(maceta, estado.semillaSeleccionada);
    maceta.zona.disabled = !maceta.levantada || !(recibeSemilla || necesitaAgua(maceta));
    maceta.zona.classList.toggle("objetivo", recibeSemilla);
    maceta.zona.classList.toggle("vacia", !maceta.especie);   // vacía: la caja se ajusta solo a la maceta
  });
  actualizarLugares();
}

// Cambia la imagen de la planta, con un pequeño "pop"
function mostrarPlanta(maceta, etapa) {
  const especie = ESPECIES[maceta.especie];
  const lienzoEsp = (especie.lienzoEtapa && especie.lienzoEtapa[etapa]) || especie.lienzo;
  maceta.etapa = etapa;

  // Ubica la imagen para que su ancla quede sobre la base de la maceta
  const px = ESCALA_CQW * lienzoEsp.escala;
  maceta.planta.style.left = (maceta.x - lienzoEsp.anclaX * px).toFixed(2) + "cqw";
  maceta.planta.style.top = (maceta.y - lienzoEsp.anclaY * px).toFixed(2) + "cqw";
  maceta.planta.style.width = (lienzoEsp.ancho * px).toFixed(2) + "cqw";

  maceta.planta.src = especie.imagenes[etapa];
  maceta.planta.hidden = false;
  maceta.sprite.hidden = true;   // la imagen de la planta ya trae su propia maceta
  maceta.planta.classList.remove("cambia");
  void maceta.planta.offsetWidth; // reinicia la animación
  maceta.planta.classList.add("cambia");
}

function dibujarBarra(maceta) {
  const porcentaje = Math.round(maceta.progreso * 100);
  maceta.relleno.style.width = porcentaje + "%";
  maceta.barra.setAttribute("aria-valuenow", porcentaje);
  maceta.barra.classList.toggle("pausada", maceta.pausada);
}

// Reloj del crecimiento: avanza cada 0,1 segundos (se enciende una sola vez)
let ultimoTick = 0;
let relojEncendido = false;
function encenderReloj() {
  if (relojEncendido) return;
  relojEncendido = true;
  ultimoTick = performance.now();
  setInterval(avanzarCrecimiento, 100);
}

function avanzarCrecimiento() {
  const ahora = performance.now();
  const pasado = Math.min(ahora - ultimoTick, 500);
  ultimoTick = ahora;

  if (!guia.hidden) return; // mientras el pololo grande habla, las plantas esperan

  MACETAS.forEach((maceta) => {
    if (!maceta.especie) return;

    // Planta florecida: tras un buen rato se seca otra vez y hay que volver a regarla
    if (maceta.terminada) {
      if (maceta.etapa === "grande") {
        maceta.hastaMarchitar -= pasado;
        if (maceta.hastaMarchitar <= 0) marchitar(maceta);
      }
      return;
    }
    if (maceta.pausada) return;

    maceta.progreso = Math.min(1, maceta.progreso + pasado / CRECIMIENTO.duracion);
    dibujarBarra(maceta);

    if (maceta.progreso >= 1) {
      florecer(maceta);
    } else if (maceta.progreso >= CRECIMIENTO.etapaSed && !maceta.regada) {
      darSed(maceta);
    } else if (maceta.progreso >= CRECIMIENTO.etapaMediana && maceta.etapa === "pequena") {
      mostrarPlanta(maceta, "mediana");
    }
  });
}

// En las macetas nuevas la gota se pone justo encima de la punta de la planta (así no tapa capullos ni flores)
function ubicarGota(maceta) {
  if (!maceta.extra) return;
  const lienzo = ESPECIES[maceta.especie].lienzo;
  if (lienzo.cimaSed === undefined) return;
  const px = ESCALA_CQW * lienzo.escala;
  // Si una especie tiene su imagen de "flor seca" (más alta que la que tiene sed), la gota sube un poco más
  const cimaPx = (maceta.etapa === "marchitaFlor" && lienzo.cimaMarchitaFlor !== undefined) ? lienzo.cimaMarchitaFlor : lienzo.cimaSed;
  const cima = maceta.y - (lienzo.anclaY - cimaPx) * px;   // y de la punta de la planta, en cqw
  maceta.gota.style.top = Math.max(0.5, cima - 5.6).toFixed(2) + "cqw";
}

function darSed(maceta) {
  maceta.pausada = true;
  mostrarPlanta(maceta, "sed");
  ubicarGota(maceta);
  maceta.gota.hidden = false;
  dibujarBarra(maceta);
  actualizarZonas();

  // En el tutorial, el pololo vuelve a explicar el riego
  if (esDelTutorial(maceta)) {
    setTimeout(() => {
      iniciarSecuencia(PASOS_SED, () => {
        iniciarSecuencia(PASOS_REGAR, () => {
          iniciarSecuencia(PASOS_RECUPERADA, () => ponerMision("Espera a que florezca tu manzanilla"));
        });
      });
    }, 1200);
  }
}

function marchitar(maceta) {
  // Si ya había florecido y la especie tiene su imagen de "flor seca", se usa esa; si no, la marchita normal
  const secaDeFlor = maceta.terminada && ESPECIES[maceta.especie].imagenes.marchitaFlor;
  mostrarPlanta(maceta, secaDeFlor ? "marchitaFlor" : "marchita");
  ubicarGota(maceta);
  maceta.gota.hidden = false;
  actualizarZonas();
}

function florecer(maceta) {
  maceta.terminada = true;
  maceta.hastaMarchitar = CRECIMIENTO.marchitarDespues;
  maceta.barra.hidden = true;   // ya no hace falta la barra de crecimiento
  mostrarPlanta(maceta, "grande");
  revisarEventoArana();   // si ya florecieron todas, llega la araña tigre

  if (esDelTutorial(maceta)) {
    setTimeout(() => iniciarSecuencia(PASOS_FINAL, terminarTutorial), 1200);
  }

  // La primera rosa que florece atrae al abejorro colorado, unos segundos después
  if (maceta.especie === "rosa" && !estado.abejorroProgramado) {
    estado.abejorroProgramado = true;
    setTimeout(iniciarEventoAbejorro, ABEJORRO.esperaTrasFlor * 1000);
  }
}

// Para ajustar el tamaño de las "cajas de clic": abre el juego con ?cajas al final de la dirección
// (por ejemplo index.html?cajas) y verás las zonas marcadas en rojo.
if (/[?&]cajas\b/.test(window.location.search)) document.documentElement.classList.add("ver-cajas");

// Fin del tutorial: se desbloquea la rosa y el pololo pequeñito empieza a volar
function terminarTutorial() {
  estado.tutorialTerminado = true;
  activarEnciclopedia();
  descubrirInsecto("pololo");   // el pololo pequeñito es el primer insecto registrado
  mostrarMisionLibre();
  actualizarTienda();
  avisarTiendaNueva();   // la rosa ya se puede comprar
  aplicarEstadoSlots();
  iniciarVueloLibre();
}

// ---------- Semillas: clic en la semilla y clic en la maceta ----------
// Igual que la esponja y la regadera: se elige con un clic y se usa con otro clic.

function moverObjeto(elemento, evento) {
  const caja = escena.getBoundingClientRect();
  elemento.style.left = (evento.clientX - caja.left) + "px";
  elemento.style.top = (evento.clientY - caja.top) + "px";
}

// Si la imagen del objeto no cargó, se deja el cursor normal para no quedarse sin puntero
function imagenLista(imagen) {
  return imagen.complete && imagen.naturalWidth > 0;
}

function actualizarModoObjeto() {
  const conSemilla = Boolean(estado.semillaSeleccionada) && imagenLista(semillaArrastre);
  const conRegadera = estado.regaderaSeleccionada && imagenLista(regaderaCursor);
  escena.classList.toggle("modo-objeto", conSemilla || conRegadera);
}

// Toma una semilla "en la mano" (o la suelta si id es null)
function seleccionarSemilla(id) {
  if (id && estado.regaderaSeleccionada) seleccionarRegadera(false);
  estado.semillaSeleccionada = id;
  if (id) {
    const producto = PRODUCTOS.find((p) => p.id === id);
    if (producto) semillaArrastre.src = producto.imagen;
    quitarResaltado();
  } else {
    semillaArrastre.hidden = true;
  }
  actualizarModoObjeto();
  aplicarEstadoSlots();
}

barraObjetos.addEventListener("click", (evento) => {
  const slot = evento.target.closest('.slot-dinamico[id^="slot-semillas-"], #slot-maceta-terracota, #slot-saco-tierra');
  if (!slot || slot.disabled) return;
  const id = slot.id.replace("slot-", "");
  seleccionarSemilla(estado.semillaSeleccionada === id ? null : id);
});

function plantar(maceta, semillaId) {
  if (!macetaAcepta(maceta, semillaId)) return;

  // Se gasta una semilla
  seleccionarSemilla(null);
  if (maceta === MACETAS[0]) estado.puedePlantar = false;
  estado.inventario[semillaId] = Math.max(0, (estado.inventario[semillaId] || 0) - 1);

  maceta.especie = semillaId.replace("semillas-", "");
  estado.plantasPlantadas++;
  if (estado.plantasPlantadas === 3) setTimeout(iniciarEventoChinita, CHINITA.esperaTrasPlantar * 1000);   // la 3ª planta atrae a la chinita
  if (estado.plantasPlantadas === 4) setTimeout(iniciarEventoPulgon, PULGON.esperaTrasPlantar * 1000);     // la 4ª planta atrae al pulgón verde
  if (!estado.especiesPlantadas.includes(maceta.especie)) estado.especiesPlantadas.push(maceta.especie);
  maceta.progreso = 0;
  maceta.pausada = false;
  maceta.regada = false;
  maceta.terminada = false;
  mostrarPlanta(maceta, ESPECIES[maceta.especie].etapaInicial);
  maceta.barra.hidden = false;
  dibujarBarra(maceta);
  encenderReloj();
  dibujarInventario();

  revisarMisiones();
  if (maceta === MACETAS[0] && esperaActual === "plantar") avanzar();
}

// ---------- Regadera ----------
// Una vez tomada, la regadera ya no está sobre el mesón (se tapa con un parche del fondo)
function vaciarMesonDeRegadera(animar) {
  // El parche va incluido aquí mismo (no depende de otro archivo ni del CSS): así siempre aparece
  let parche = document.getElementById("parche-sin-regadera");
  if (!parche) {
    parche = document.createElement("img");
    parche.id = "parche-sin-regadera";
    parche.alt = "";
    document.querySelector(".fondo-limpio").after(parche);
  }
  parche.src = PARCHE_SIN_REGADERA;
  parche.hidden = false;
  // Calza con el fondo de 1672 x 941 px: esquina en (1500, 200), tamaño 172 x 230
  Object.assign(parche.style, {
    position: "absolute", left: "89.713cqw", top: "11.962cqw", width: "10.287cqw", height: "auto",
    display: "block", pointerEvents: "none", opacity: "0",
    transition: animar ? "opacity 0.5s ease" : "none"
  });
  void parche.offsetWidth;
  parche.style.opacity = "1";
}
const PARCHE_SIN_REGADERA = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAKwAAADmCAYAAABI8m7SAADwIElEQVR4Xoz9ecxt2XUfiK197vANbx6qWFWsuahikSySmiiXSMmmbEtoB4kTpNtpMy4HDQMB2BGBjhvpIEH7nwBOJ0AH7jZAdRe6kfwRVZqG0Wp3qxVroDjJFEVJFqkSWWSRIqtY06vhvVdvft9w7zk7+A1rn3O/VzRypeL73vvuPfecvddew2/91lrlv/iPn44SJWrohT+HOsTQ579MX3hf5Zv4Z4Q+W/xB/kOJoUbMuy4OV31890evx9mTx+KXPvbhOLG7Hav1KrpSolZ/Hj/ntUrRDfh6+Gtes0y+E2/AZ/JrcQ/4oN6Pa/M2+G/8mT/WqLy+/6EWvQf/jj9KjTL4M7xMx3tc92ve76zrNlYin33yiXYtXHi89fFZ89HymdrLv8hP5XocfeU1fQGte75401pTL62/ZvNT+cp/zn34ca9csh97LyW4N3hjXov3P12Dd7m4dk87+a6viUyNItHF3PK3sYYd3t3hwb3hFCq/LJ3j4rb1s6SlOEVw/3n74/9tvCifuPV8JN/axs5a4LAwk81o+9De6yds0qqDtblDuaG62HQhteiTg9deKahH7pGP6y/Y/GPjuu8mEJuPp4O0cSB1krQuZfPQvcuDt1Uen2f6DT7avsdRULU3P/ZFgdPR2dBHG/uN29O/8JCkojlytKav/NqC50qRSqXi9cx/pwLjPvpbS8Q8H7dpKV9kFiV6i9vmc935kOMDTQSuSlx52Joot3+ywGhJmtC2G5towrYalJD2iXxvak++DYs8Eez8XggNPpnaHIuV8pxaNu+VJ38iyRRXHtzU4HooLaa1hLX5uLUTgZnsdtO6G1t4pziUtoN65qk9G+XF1miyH+POTL4hLcm7qbkf89Kz5Xr7G97t8xNZyvXzlo9vb0LnK6ZkHznk44pN7X27Dd9F1X6kJc6vgQnM/dDv9H/jI+ghKGjY3+ke2x5x41NYIYhYOP6bjEG6ElOhatqoHb08uqktpW3yPkftZcHx803eonu225FCR3sx0Y78PV2DfEZZCd4b12KiRfI7bH1wP829SQHjetjo2T1Jd4XXsvZqWq8Jjle1/UM+b8rDUWUx+bsfKc1zbqCuNRFlfj32LTV4WhvtT66FH8wap/IQSdh8T1Pd5Lcd+SbtE9dnPBlQKnbCpDh8f5trMHnltX2N+dRt5BfaXOJx4BoMMTR/Ub8fN3UUHC+Jb47Pkkdmolamn0ytOpXNdi9cQ2tZG8em+CabSd1jbYSTlz+nTq92SjaUg33WUQRSU0k4x2e0EKeliIjRjf0x3mY7uPqhrUO+JkqR/rS3WEs11bTpoUu4NjZ8Q7jH19RVbc87PppezQyP99/uot17qsIjQtPiBmv8I+Z6YlM27OmGEtHibgj2ZvQ0WYOjZ9MfnTflPbUi1AqpmvULBFJt3a2R2gZPbiTvpnajxJbO2pUbqVvMJRs9pc0HVZA0Kofpdnr1Q1HSuNXTAKH5an5QPkXb/ImwNGk4urubK9a8lOlGUkv5kKfG2VDvvgZN52Trjgirfj9Z36m+ObruU+nf+Mz4agfX2j2tHf/eDontQV5wcpgyZsn3prDm9x31g+8w4nS5xk9Pb7m5CNMoaDTxzRg073C6DenDNqvhBdDmDM0cUnMPPul2EfLPFEUJbd6abnj0hXT/qRFLoT4c5W483j6ER4RlPCntGvo6BCsNEpDI895T5eMvA7/KAIDdl+kpT390092YvtLtyZ1KPwzWKH83NYsbTn+uqddkFFzf78ajbtiCd3292zu0rht3vHkLLSIa9ZnFdeNY5r9tqg6pCgqlrRmt8EQKm5XkW6ffPT1t/oAP9uinT5Ahn6hxLalupidRKMFE4Vh4N84xBQ/mEDfcO5ZK4bDktFOHDUCwln5tW4SMzCf+bjuZhkYEh0xjnmmg4+BnY6n8RbkW9JOtD9oJ2kQEpB1GM7uJdmxuhEWqxcopGBnVp1965LRuLnJTXfaT8nzxTB2BKvw8/MZ3MYlTBdAWfrp5bR2mYMJEUu5cvHad9pPk885Xwld2U6a7tPGyFeN2N+2dlkYHPJ/t6DPm+srbmApmrmmJeftnv2liIRquOF2odF144z6x+W+UZQdhOi0jXopATtG1vrxdM03paK9STeo9RxZPgdMRPZOYn/3TNEaj6XIQyUeS5aA5b2ZrCq1JG2/4Vg6w2mvjkKd0TKP2yf2la0NrkFYmXa6NcKj98t3kZfzuZucnUnnna3NfLd7vdj68k9qVI1Cg95OrwQuOjpxeFsCUp3w1ob/jhEz+ZRPMbNfLe3iXvcd151znDcjmztf09N1pflLARg3C49V5KSjATYp1x9DWTUiOnqSU9clRnLw2Ds/RW/VCcZk2Ha2JE+DF3xAqb2hbtomJpb/+LgIxeXNDBDblVH+dONM/Vtn5EKeAvNv3pUy052/L826qePI8GxFbAzzH73q3NZyut4PZd1V6bZ02d0LP3f6nHX4dGH1jIkybtnzzM3cmRig66QYYx/Tfc9MbzEF5hJaYwjwZdGRmIxfiXU6qX7rBOzWn7mKEQdINHU37+BoNvx+fbx4jay1kjaEhAsJR27V8cdyLMJDx5PPn6S6OyEt7X/v1xNrKzfC1Ng7AeHC9qJam8Vs3kwt3HMP2ujMrtClu0+fYeHl9JCjvcpUfI/O5ztOX1nFy717ro5dIOdJ3bsYVTUXlZY6o6On5bRfwaz6GjjqyUy2Qrya0E7hJAp1QUjfmRJo5GPFdXtMnbgpK52FpadbJU+sMpCM0bmJ+vmWGpgp6w/dW6jLNXPNV2+L4yzbMl8x2uzE+Q5rD6RdpE/Kf5K9NYvuJILdj1BZsdHlGLa8PHD2c+fep+4QU8p1KdYIgp2abOIobmn7y0jNkkjR3Ywzk84nzkj56GwI8UaSbgj352zSw3DgcUz+3KTE/S/ua/EF/dvLjxkitnaBJtE1IPTfa1p0WP09bHZqP3ATKG137GnVQpD51PVs0314TMH8j2ILgGQrbQAByobU0koMJMpE2zILfAPQ0AunPTbTFdCtG7TIu/eTY2Fn3zVNiU3Pmv41yTwWXyQQK3OiH51nePKyToLCpG6ujo9otVUUme0bJ17Xb/+RB9L0yHTyeTt1H8jOmadOJj+7rNTfv6Jrno08OizRPitg0aeRvm0h8SyT4mUfFm0elKDXL6/sYcKPsH+FtMJl51BLaSKGEP9FbEhlQTIRh3F3f8NGUfFvAtMeJyPpcN38Lv084qy3JKOdNmFNLWYBz0Y4A+E3oNhTmqB3l6x81m3gzHsDvmyYIuGu6mNblzgi/XTPX2AHFeIDHgCuFYPO1qdXaCc21zRObyttr6rsalzrXaPL+yUIe2ZLMhGWMY5HOg+jY5E6uhN8wtVQVSmeMOFsWNIX1XYLBBp01+dDL8P4Et5wEGYiWp6clHWVqCG4QaTJj9N+0in1RXIHxVwrT6CymyZ8cch8cb/pENpuSsQlr6+3rNkXXLqZPSzD8xNNU7IYxngphosqWiQ1/bTMNPWqvMcmixxu1gV76tqMIaOowfcafmliIvMdJymVy15MfeYHcVWvv6WFvAW+yqZxitZCMhyZ19YhHT8263ODRfGz+feKnbrzazvg5UrsftRYtWbtxaDYCYysek1+8pFOtY7+sHX5DGgkr5Sntum4jC5aCQhNVS8xns9haLmI2gZ4SB7vD2d9Q0d4V5Vwn7t74UOkGjE+ZofPUSkyXPf3ulMhRpsalHb+qeUsb7szoV0+1i9Zjkp8f9fGGxfJR2EBtpu7R9NY29Wpq4SP37uM73TsK+9HHTm3GRZv6rY7cDZyOB04CKqx4vFgTkck12vY0BTLVTLmgo3BNb+XIMWyLNT2D0xeDrrbY3G9pHKRi320TGzCRflgVgtUPxlih/vE7/GMJsr4WZUZeQsvLN801zd87wEmz1nw1+bAtu2RTlVp3TDboPaNmThPUDLl9cWtfnSxZVfqYcgSaBfI+SZNOdbKFchKs8HmbHI2nQCQb69nGF92wlRK3iXDptn3gJjs1+rJHD9lErBtneGJjvQ5H5LchFtM91s0eFayNu/Bi6W0b4Ro/6vemUmnx4VQTjtfLj7R/Sdgrb3/z5vi6k5U83dAj/hgvnBdpms4m0Jvv7WleIXkEFt7pqk2DBFwh3YYUxDyFFIz2xd7gtmkJoifbanzxmk34R6HZeFHQJidz+rLg6Eny//z404XYcOo2fI1NxKVdL3Xi0Zc+rGW80w9OyGwU3KkQTIQ4mWm52JtqevJKBZMBa2rFyQcm1oyvOxCKiSZN2Zh+nz2AcdeOHJsxHmsf/ze9cGm6BGO0ODGZDj5SyrRHR/DTFu06YBrVm2+tECEYhl4L3ogvuuwIl8mUZ9CSt5+cgKmPl+d6zMr4S2UmJhI7QtQj6WXU6PmaLuGUoDJVGP/mVXRAaAFKgZO2l0Yalf0I3KcuawEIv0S/bwpqwxUxh7cJRKruiSU8cjC1JFON9mOl1zDGuwjghihN3ZLNA9OW/92+omnjSUZxKsypOP7/eEnDts21JmEmyrfqjNW7HjybSgiaOLTT02n5xrWPOlS5OU0hGYymJz/5ba5Jxk5N4Camu11rClMcDQKObMTkRTeA/NDJI6am9PcquTAmGKaphrZOvg/Jxyh1SZAZ12/qPNgl4feNGDitj/WDt2fU8ROlkI++GblPzmzu4SSYTF823f1R7Lz2Gyf4qASlOs5f5AnRYeMqT92A/IfJs2h5pvsxgb1y7ycykMuZL8Fa/ltqibYAdrxl7v0lttUjhDM+8jR4QMCl64AqBZwWWKxNtzFDoQ7SNaOps5RYaKabIa062ZFmzqYnf8zpt9u2qT0iXeOGt43NzN3EtL/LawTyJ/fdlGd+eKwx032O2KtYT1OmmT4jH3rEnEctnFp3mjTI3/ox2kGZuKK+6lSEc7syVklIbkMFNNz4zmRGkzf9NH55o6Pma9QAKd93WNCN0zF1t3zt9PgmQXdDCZJd09hhKRvTU5Zr5BM1nhy9qZluH4IBgVhEzObzUTCPajtec1oQmHeZu5QkGEnElPwykpuz8ND3Mf2sH17nbKJF8r0TAX83gdb+T3XUeMKnprvtz5FEFN4z+OQ0R2nDN/S/cn9TAEZZSK4Yg90NF0EBsk6DXQ9/uTKE6Xbl+/JUtlO+sV8br6OuX8qm7ysx0g0lM3G3pKe0FwogR5XYMo7tt7Cu6d5sLt64THoYfGYD1sr14inPa0yDqx8XnzTL0AzjqJEH1OHMonMVaksCMNDKB0uMcHJiLRiZMeODNn9sXHT5iGONlVCDMREgVpY2tSWkeHujac7vapDOxO/TCR51sJ0N34+tv4WpZdO8UNPzfdS/zA3Oo56HZfO2Rm2RG9ys1rtpMv9bIintLE4w6PYFozvdLNx0TZrlm0qyrWsefB0gqwTfYHuevJcNy5Paf7RkKLAuMcwZPwyxjhLrVAlpd5pVh8BubFvb6DGRMJ6i0S9sUftE4+Xp1+kazcFgEweB7coQfboUeVwtLePnRxC9KYVMyaaQ54M3Q5qEjEzPjiD3eML1+Pm/zaCm1kpllcDOUcvS7jc1hjUbL+g3O7hginEj3pm4B+me4J7NLR4zUFr3RFzaho2Xb+pd6MZEnNqPhvesrRp6Y1eheSyT9VAgm3s2asN85PFbxlJuPUYqKCq+RYBfjedKjJbwZdaJpYUT6mMe1SxqnCpR7qK+L+VijXq1RDmMqKvKC0GUO/iTPb7ePuyULzo1xVnmPZX5iQfdzMBogthzwAVuszKLYRhib38/+r5nEqEdslz7TAMbzkk136xDavrpiW2KWJoV/6GXQpr/DQXpb5R/OJpfaRgFOk02U01snIjx8E4jwg0MslWmjrD7eA+O7ieCuiH7kxhC2cMJnHnE8mxCcHdaiDz8zb2YqscjGnXTZkxT0Rs6VX+jjNVZLTGz7Z3VKDO58HVWIk5FiXujlFN4n3031rji8CJoVSBp0y43Bf+7KBH3DNH9Gk9viV8ttbxWS1yKGm93BUyUWNaot6PGtRrDvlTxlPiciEFuZN7/ZDM2Nd9ke01oQHUC3aiuBL7xcLUi1Q9ZMQl0qrHRHDWna+I7b/pIRhu40v7OqeBys8fFngaOacn4yYn8Wem0gOPdBL45p/nmdgCkQqmRNxpnMMZsr/EwjD5+HlYeNB/cMbCdivD42hQj3VYLtDa+beIOTbT8+K8NgBv93A1rYDskP5jnfIhYlihnS43TEKAS5UTUOB6FwrmsNe6NqJ/V3nXRDSWGbmDgLTK81qSjD5hqA8pwFlSekK2eJS2/NkB2UABbhn9Ya6xqKZ+NWv9BiXgxIi7M2862AHx69kYT1BzcifYZ/ZWjy4m/o3PKmiU1q8GZMy7CeBIytZlylhHyuMsOsrwhG4p+Iqx5b+nLbsQ0+crn20jWTGAl+6E/7qWlzjtozqv9JCy6bqi5Nl7G0dTmwRgPqa/S1FgLmlrRpzTTqK0nIVh+eOq6TMVyU4WaljgGj+m13eH58J0VpVPQfrDAIPmfrzU+XGr5b0sX/7gO8Y/0XRkIQixnLVs4dLAnnd0Pu2GdiFQMlPsOqlpwIW5g6NBoh39CseETQ539Z3hvt67Rd+X/ZZ/6P1TQNY0r8uW9aVCEXYW2ZQxkmqiMGrL5rAnlVLX56boW9CSEMgqABKdBP5NgcSp8zbtK/yxdko3S7TtfDT6h6Z7Yxo37T9/R757sZPPZJ4c1T9VoXyaBYMrgRp5lAppv/qJ5k5vHfnoDk1M31bpN4vWN1PbTxZvuZdNt1rXtQE3eVYd5rWWnRJwtJe4bZOp3osb9XYl/ChNfa/1HguQkrB2KUzsoWrR0mqm+aIiYdTUGKIcBWrTX+3F/EM6AO6qCbd2NzRIFHf5HF1C4EM5hNotZGWJg0Fz+iVGC9J3s8WUZt30oCo3txsbBPaqMU/L5C9HxposmDQi/Bhmw3sqWR20UBV8z8xW5ESkEfOjM3fPGLHWT/eVZyg1p/kDbzka2zmTAVIM3J3KEczdeY3A44ZMegaSmpJnmg0xutbkX7Z5tpimA/nmSYh1x38mSTp834753TdCM7temWhl3RpF67NTozpUuHqxDPFGje6YwLpBgDtiQ2rsvmoqRmWCadeQ8F5CguBdwdOG3dhEzxEpjhRwEEftFwhTvBmoX1xyrmhH34As7HI5YkYPSQVi7IboBvbXezZqn+Ws22E75JnbRsLGpKToiozGbdVEcbKXU8QZd6p2ElaOyv2HpplrF1kCLn6XnR1OGSZHQVfi/0xTmhgjmAqT4bngkk5PkH63WdA6mN5P3MF591L4+QBsad+OpdJ8Min3dic2S69R0UQP/m5aku5PPaqVzdCPyCr49h5vzEmUnopyrpTxYoj4REc9AEhFR9R2CeAktdTdiEjvdUKrQhzMKs60HfFf8A76kG6IOBaFZU0g6vDD3uKKKQXEQGLRCdnlv+F6rqSo3I/18uAuEtZrWOnKqG745VVf5s49r4myjaDgaTNa8T0zl3aj6oHY6J7kRwkp9H1nN2q5vP26yvyTKTBrV4YUkhQ5E84QlBBP0x+sx2Uo//Yi9t1euSzuz00MzHhcdhMzqMcWrexuPwfiS3Fn4LIQKQKcssSlM4Ks4ozZFP5q6bK8REhsTyRPz31w0QirYAApqlPJg1Hgioj6T5eswzT1q9YFBAhdId6mvwtMhQnYJ1xBbuHvUnIquKOKUWT0LvALs66yXWwjtiXfhetBldbZmAAZN2hcIco2umrbqmAOWGV/ZmsHlq52m5HZaIpsinuzkeIrvQFVbPjyFRj6vWnHi8YAgVCyKT35CYVxsA3WyMA6MUuW0G536YhP9jOMIWnqaYH5wonWOWhS/+PaJdDYA/90l1qch/2g/jJubWrUJaR4U+3LJF/Ah4x/tMcab3Ph960t15JUH3p8bcd3NA1sKQ56t6OKuqOXRKPWJGvEMQ6RJNx9acXp0QxRoSQZBqoQWPAhLPouOvuksepj1bk4hLDGjxoW2ZWDXgVpa2b4VGpoC7UML1ACKbGyPhTWg1LOSBQKM11BnUboa3WyIuQ56apoJTnlUhDdO+XjypxveRMMai1WrPU6rar4SFcC/A5GF0A69+wQ4vbgJyqT/dQSqad90JBttkztB/MZ7mrh/I/wll2Izw7XZd5Xro/9pz7rR+WRyVpoK940kbpoaakQObD6Oqsk8XJNUNS81/Q6uyQRtaVj5NITdVCB5JmvU7YhyX4n4WC3xucQMKCPTM+imKQUKZQau8xBza0X4piQ6zQRL0R2ANkSCihqV7xBHusP+QBsj6Maj9M3XJT/araZg+vWjXAllQ+G34np41j6K8K5JarYJ7ZRgnvn7fJrJpvl3FM7UxunWTdLHPU5L7Q3sZ4O1Sf4cp2zD1uXyTldwDES0YUelJL3FzZ21tZ24CRM/ZsMDT3dC/zoqVfuWE4WWoraxwZNM0YYlmrocE4HfvMhUeMerjsK96X9zI9sNTg/R6PtsfBflGAmibqfWck9X4uf6Wn8dsBOVJvcvm4tAUqVeabQRIFN4ZjTV8EkVNmWqu8YMfiuEEtH/Ai4fBAtRPZ1buXoQal52FpWBm7FqyA19XqQfOrYMgpWAFkV+dgbti3viAcI1ibGNkNKGMDRccezAkq3XRh9Jq3mHVrTkNu3k1U8fEmaAKh8mhmZOMeMY5G6iFvrgBINs2OQEoZ8ENnmddGtHxEECOXqxqb6mBA1Jg3xqB2KM3Ce+xOgB+FKTFXDslQGEl8iHZ+pQj/cxNXJ8Y2syl+vbRH/C8poiIT5YdqHa1+gxtiLgAtRHSylP1j4+y3XHU/aUKVeDQHGsIwqyqwqUZkT7i+CpniIuFENKkP3W1giKasQCJnOtLxwgfKxAASKkimlaJXOEcVkhTyxVkQ884LsLEwg9kAYIK0OzNd0OupEQ5qnvtpEpsqM91Rgbgrnh5L3Li4Ttkevo09BgqE0je0TkJ1mcKZc29egovg6w+PDphGrDdTiO2tJJvnzqsMpRnDxEqjB6ay0oGt+h6/64BAW/ZuOa0/swSwpaxvfX1t1fkKvxbhh0PpP2ezzESgT4k14ouAAlyn21lo+ViM81iDAtHNWrFk94AJFP2QsEOcTOB72N/yOlQnCfZU+wnyAQMCtAD5YCPkDzJh/alEkKrs063Am4iuzZNqPywvexpBVxDnyRJGVXFbri0JBIRcHZMPUjd4WaqrkD0k4bEMsR37IpsIRZnN+XVXJgmVrDD96QiKm8pNmx3HAjmvUbc6stAz6eA2syPZzFaiKIDYoYbcORAKc5AZZtbWdeIzNjI/eiZe8y4PF66nMCwvOVyJeN2ih0XhP/S+NHpFC218SX1iOP9Dne4wib4Wu3S3T3lShPRcTn2ketvZk+B97pw762v9g4F7xZpFchuDXqWq4IhLKDBjWsQ8UJIYUQQnOTEuCRA4qAZQf5hbhexBoAAd4DF4DBFVwTrxTcB2hZxm24JhIQhvsqMNnm8WSmJA/xxATzxLXjP0bvU7+s6VBLT2uyAWREkjf1rZoLQPYOolT5VE3LTASp7Wfb+XEPUxdKFtWeaLSxEv3N19G/NznR4ie06gOalRQ8nL4/e9Qj18HPunG+82w0gR/Xb7qWEkr/T8ZSzcefavrcg8kRyBvKg+QTCs1aS9wXUZ/qa30W7xPJRyQPCADIQkynQiCcDq1lzaCKThr8UBrkNTUmhRaRvyP+MgwUcmKt0LO0/ArGIM+Ms/hdCJ4MZ/I69ifw7jmSDrIUiHOopQkjiRIKmZgNSiHo1plrS9NiCMSGpWGk1hjajDH9M/39KKwTJZtaj5tgvZW+LG4qNS4f1HhmqyyV1m+GdNN/2JDBIwYglZQ1aErjVNKnGjef1tfMAHKSZEjl0A5cExJdWwZv9ONHrT6a23YXk0NILNn/yVKNa8L3C1Zp3mvahNT808doAq9/JRIQtT5Vh3iWlsbOPCIHng1zO2DQY6UnSH+fNgHbwT1CAIQ8v9qtUkPiAsBpYfaB9iAeoauAvD/q92DcJHww+bywhYHXpoDbEq7XEmb+JttdJZFCVdZ1pmBvGKDQdOTacqfpmwpLrvbGqf8xGZsNq+67yn1pgk9BHMM2YcsyFSgJP+IZtCAklaXDhQ2pnShm6oc0a0fFqEmOhU5/HK1QTaDc8jQ9juYiNk07NQnWpPpOhWhTdyBdZrkQuqjIltpQ/pP8syNHygeefnn6zuOmj0qW37AdpdxXajxVazzbDjx9EP2tb1wJpU1FBqRqM1ZemX1SRstWBFrQmHmPKA3/buhrYPpV5pvsPJNY6PLhmjQSwl7FDMThUG+AlA36vvaTIN/IVygsF0ZLGfHPHpIynuT8UQ69taqXX5m1yQa3SNpr7c1VrKWNmQpsCm1mtVJb6BDeqWUNkk78hFSuKUbp7+VuTwOtycfb+9P/dbTL99xxRI5o8KkL4Z9TUK36N4+P30MzPB6vSSRmQZhgpa1qYsrOssi3i6eO9Z+NX2p/okKzyg0Yoj7LxYZfShxKFD5Vf0BmUAEiKiCFjfKjMqYOyqNF8X2snXnqyWvB76E9PdAKXz3MqU1h6dfRU08Cf1ULq3QPzQdwahb/LtNPB1j8sIH63llMcRTYImBQCYDkmbCaFnhK9WO8llWwPpxtW3kPo2vQVN/GtjUD5uUc6+2bOky1aKFWvIngMNsf/bjXKNjtMPCDgqZ4LtPdwDXbAcsn2BTA1FvjYcv1mIAM3JmRzGNFaP04ar7UgFllkRp99AQ2HIbNl9+kCl5rn3Ygde8gjUz9aH1fLbUiIVDviwi6Afp+CCXFRsEQySjCNAO0T1P+IbTQsli5AaQURWPCTat8SKZas1GKMj70h5mJgslG+naGbwBaYK3MrxJLT1d34DyTqmb2i6QWwGsOGFEsk6p8cHaMbqIRBByIo5H+VIM2CqHlc9zqtr3NELbd8TZO/94MvT/WAiOjDvxnmAJ2OVRuuh2MqdLMrx1D3tEiNB9csMumaKRmnWjrpiXHMzRaFAHY1JJOdmxmu0aduqmf06edvFLh8hTpfnX7k4OTrTr9fW3oWlv31Lzy9iZOHKz5dtS4L2p5qo/6LPZM7uZ69EuRuFG4RJeAvCObZPwuU7Ed3QGzq+SvxNBBuO3CWbkiICtdr0wWrgdtCT/T5tkhCpVQAbbbdTHHeZGOpjMkSg18XgVYMPvAfbP/MBUXAkIsIL4LqQQ/G3dsOpkSmFmDuhqeZN+q7ZCd8yaaG95e29KE3JvGnu6TCTH5ysBjA5Xgda1Lpkdmqigph1Szm+dm44iNSYYNuffr6GGUnldUvGlQrFEnkaD85vz6BsK2V5uc1OQ8tTjWcPRpbdwnmVcfu9S+Pr2pWQOaFWhAqU+t60BhFTqBQhWYWlkGaagkTCtHD9MPHzP9eF4aLgPJK9KCyi6JbM3arDrwZ+4II60SHbRjNzCB0NFP7aMDSaZZKuGy+C5UGPb0nVdEftcJyxDaQjmV3AR+P3EtWXOmZWn19RxNw/Gntn4TxlFLvWYwIfM7BhWpm6Z2VFdWCDKVrhEiS1OZAR0WhafZ5TSpNbV4FsipwFtdpYbW9TRfbOoAJM45areGTMjRFC6EIrqdyv/qYgS58kQmNKTv2FCQFmr+pp0Z/ZDeikW0FSgqoPHfJxBYWrWmmXVem1rIZa21biHAqlGe6vv67EBk3fdmFTcwekHXHewBmaU080h7Al9lWhw1zfZjcYkeURNTqoCgHJQiJWvHVjoGaQaRl6gDIaBEBeQ20cxbRWNtSOzOnmv4bNdFP6w9IjYTFT1dF5V2dQrSrAQGaFgEcKpyHNdCJ9jxQQYjtBATw+ftpYKRe3LHqwXCG79L2zh9+8i6GDWNbpQamWpBN5Qub26KNk4Pe2Q773hNdK98PhKWy0IRA5KHdVZqORVR7/KeX6y1XkOykQ5flJV+HtMXTWgnClUp4JGjm4c1hXsU5k1mWFteBp7j87RmpqMsprxi35Bu/dgwAA0AaRqaTDA9OQAtgEGRvfNXKDxlPl8KTIGYSCYZCFOHAYOlX2kTjqQAOYImVXODRf+TNRQkBZM+5TnnNCGtqRQJESF+EL6z2GAYDTMQCSukG1Ko1pmc0D0Ck8U/q7dW22JVOdqo+Df6rc+BFqzxN/V3o4hN2KcQ2NTk5XLnN7Ysl7fBj29N6HQdTmAeDj9L09iTTNv0bOTvU6sJVizzUuoyall2UU5HxL21dqdKobAuI+o9fa2/hnuY1fjVWuLNErFXolyLWi5Ere/g71EK6+axZ83JSDOZK2auw4Ypb8/o/Wt354c68so1nTpathS4+k5EPLoa4nPcLZJYTPtjcJMNhNWfFziRxqcCOMwA1XdECMuVAhR2rHcX3Yxsj4DmniGNSgAUuCnKAIn282z1CLLYgR3ZLmhrGHQlJGZkcfVyMU3mhnmHBaBCgrDi+5EU7uAkiN9A0Wb8xsyWzjDv0Rp2tDq5xeNr+i+bQpEXmUI34ys14qgwNlRr7loTclllbR6kgRREXiSvnyZCbsZ4AW+4HyqPmw8FC+pKjZ0ocTZqQSR9vka9v9b6a8AaWY4E99+bxv3NsuOcjxv107WWF6IUVG5e7CIOkrnZBNGLI6zRfl4uWArHhr+qX2ZAm4LUlGx6QIb7/Ly4+DZLo2s8mU4H75nvm8nNIKYK5dOTCD1msxj5SHvOwBEQGqBWJ2JD4fPUyPIHokPgYyI2NKtMc+Y0xCcA0sA7Y3YMBBZlq+gO9ErbUudDm6frktAwymvI3oLg99HNZ9GDaEO9AJ45HdnoEYRBw+qyU8A+9cRRfzRDkGyMsPkpLbgeJFtn5mZq48bMjTZlFMQsUEvSSpbNCFD2piaZ4ogmkscwXksf6eDjkVVfancuSjwYUZ4YhnhGCscuBjmd2FyYyTxiBqWID8qBqLU8g++fzeqnuog/rSUuRJR9Q4MjnzZPfjt7mz3D6M03oVUcwGXzv3EnfMLH4RumX1LlDlsIsoba/dx6GD7Le6T0DCSRsH8Z06ddzOhUAqYa66+QgUJzAa4Q46rUxICY7LdCOJi7F/OfqVqSVoAm6MEQoOPHAd4StTYapMgXhgAqLeshlHA38F2ZAsahyhS6oa7kM+i7JCvdAD85w0scKKwdarqoDTbFIE/9nRpAR0tsHmNnGQwdebWAKiX5XV4MDpzFSCRAwb4Whn4RHHZmIpoKMzNpStqxsCGFCO5EjS10E4kYHq2lPBE1nhlL4Yxb0EVD1KDSYhwyaByUfOB30Djp2DGViV3qh8/FvDxdIr4edbhQStnPBKwgKS32mDgZ1zUfq6mnTBxMcF8t1USoc20EU+AA0m9d9f2vU4YMP8ATh9kmo4rRO0y5XYQeeKn4rjS5LpDKuyUWCu3G4Mf8U6ADlDFVuMrXFceAUKt/RjW0WFg4AOC2ZjsopG4VqLF+C4dGLrE0Jn1mkQczFUw4k4pEDVF8lJt7Se8BFQdTQ50eqbRkVjZqM0fBfHcnIRsmcCMmIbSc8qkFlwan833ETZCmSVNp3xnaA3AGOZPpNSbykJAGpRvPO49SoVXviag/PQz1c1Je8IkYxureyM7AZxQ5E++zCmf0jMgabkkv2p2sWa9gpq/Pzmbd0xHx9X6oF7rS7WcaPP3O9KHTl8znpAj5AItwsjkDN21Yc4/4dsJquPGdKOXRwx7PJOI045EYCO7n/MastGZg42fLXrVWkFHWgr0QffNdsudcBxxialvsA8x6v4gCsJ+wlOoOKLgz0wgBQzGYU2TPX0X/ma6UN0qJFWydNJ8Yg+2V5shtRrtaSi1Eau5dl+6z0o2qE6OQu8aL1YBcUNpphf0NIchvmshbmiyCxBn0jEei6WpBSGOe/F082KYp/Tz2IEZckvrKA+Lgz6ov1+gfpg9HcAgwT5S7asSjtdQnY4jP8v5swhgc4J3whUAaxoWGWQyznptPC+mONeLR4aBpc2CqYEoh07iHoR+enUNou/L1WuuFOpR9SAU1a06ATD+vqYF0HTa1rp/Gwpo3YRUzWhsEx+eGiCdU8KioXO4gbMHaHVdgoTPNh+yTeawo/qNyNG5hjjYzWTD7/UALgiLBPPnDeiCNkLnDHp9FIIVSa10z77gr8ZnZrLxRaz2EOi5dvVajvFECrYW4rNImtBIT97MJhH4nfKHD3Z+al+ETpZRT8LgZKA9xbhX1v5pH/dVx/Hxml6wFMhu1qU/9xUxRp9neTNqMIjsRUTla46+a2OV77DfzhJrDYBNBX8jlbSKa5exCuQziXIBOVwCgf2zd188Jb4QZxI4pU8OoEx1HFApEmdcoKyEQAr2hURG3iHbHP5G9QaBhgrPMsHzEfhienXXxdI34eo16oQu4BxDascpXBJGMK+3YWhhHZloSLuxOpKtDrUfBwFfulCgPrtf1mdSk6TPKz5vFDNoSkkhXgD5NVBxMHMamqW2bHciQ8zKTZp3TsqtfBG4cS8ecQJvTa9wdrsUsfrXr6msxxKVahjdKLddKrYTQS6moO0BmAA7uyHOlpjliU/mw4yGRMqo3apS3otQ59YU4QscWXX2ilu5wo6HxqLHGc998S61nq27VlxlzmLrA6WpaRpsAHrEGGfy2EG+0lqPV4JfIe5cY4ZkzZ9PcRaUmke3ph2fxWwqoQXkwj8ihhC+HrTRrnYRkQY6GmnUcqE1A3mBmJx9Rd0+iMYMNCAcqQgqFlj5t1AsF7kGe3wni32C/O7RrvqaB75GwEmUAJc7VCu1qUVMYT/WlKeswz3annNUCaaWbobgvS5xguhU80RJgaaUuxZOVcz1islkBoCMTi1n5TNTyakS9VEt5I2pcjaiHpcYhMWr7pZB+yYqbYSTA6xf31HpKsdBEx0moVyVixbBcwQD84OvcLfZQyhcLvsZ+/Klp5cJNbHFqSsrSptbIU9Q0Kl9jnkuxg/0lKpBcubzOJBORv7fzw1kJLKnQA5oXuT0QqqpP9ev6LM03fy+yMb6D5XQ8qg4qTK4RgUleJEuQ4JvNAcP4UII4jMWCBoILR8hQQkLIiNEHIurh2XmR0MI9iK4jejCe58RvNl2dMf83PeEOhbyJxBhK3ekiHjwc4hkdGvhGbmPJZhWK0om49z1hOgQ68GtpjWDWTVwh958S4i9Yz+h3Uv49sDpLaM2iiNm8wh99vpZ4uZRyNWj66yF7E/EhbEYm8kBXNYPQRIR4attT86FTQZpCtik+8k3yj3Uuo12CI6c613iiAZovZthBGjJX1l+d6hLvTmob752hl6PnNJFHTcTEhfCNGtTYDM7kucPz2i7QrIE8Ouh0kGJsHjSIyzryHnvhk/DvdI9yESi8rJ9n5VzUNehxquxkDAtXAZvdCV9U2hDRr/LsEGBY0HUXzy667ulSgB7EhSixX6ubsjeXILHLqfkan3ny9NNln5eunB1qfULxwORdsP5k4yvqFoiKHgH4IrO9iD1lHOtuLGVBiiCDSnVkU1WrxKUFvTiSs9nwv+lK/GmU+mapcTtTEIbK2TKTnxv/xz+P7l9hVeOwQHXjGIzXdZRCn3eMUDfibWFErY3pqIWNEqjet71hsqZZcUrhod2eogBHYJu21NoVqX+lDQWKuCaMmQ8hEUd3qolnq80fnRInO2Artmst9w11eGpd41miOcycaCPGKlkTVwjBSTPxpBJywd9XARpRWQspWKs8lK7BbCb2PPM9SvMo905CmcghZNTzF0Oshvrscp7uQVwoEft8XCuKxJ6JlaZBScOVuG2DWtLAoZVlvW+1Ls+kW4RAkEeWqUvIG3EmPbfnWpL5n+gImFqg/jFahFADT2Uobz6B09uCIhwjoG5r+NWo8XyNAtMPa7TjTq8U01Y1QnmwDc6CQxlWRP34llOllnvRWM7IGnxcpL1fK1EvRukOJY/oPwuUAN4zDRlcDYB0vpwuChho1J7pyUxKux31mOySWmIc2em8oOvOJy5CE2ZlraCjXJHTZHQjZdEwyyPt403bsItQhqFuz2YorqtPrVEC4oBMfhNgKPRrUv5ZET4egSwNM9KsbSlNsyhr5VJACcEB0mbMGCXjNK8Bp3DzNViEfjBBepU3C+NUFL7qoWnj6Sjx9VLj9Rr1AI7YBOVLL2mjQlnyuekyaMXrskScJ4Bf5zErCCCdIGDlqUF8+IvIKBlLbn67/VuUaAMvVTAqn5atiGZrubG8A3V3g3XquuH/IwJQeSzKcD84hy01Ly9qVEjyGa3QphEPI9ZFLfXede0+q6oSORr4/0U3fCpq+WaUeok7V+NURHdPjTheI26WEq/VoV6k4MIHcwsFd37JjgM+GqmB8+T79mQ4RroJ9Qt9nymTKW969M2woEjpNa4jPdAxq7PxymjMGl1KTPhOV8Cqr/fVWp9ar3v6rAqHrSXsTjWvO2EtBqOwPwmiO3CjyU+ShUAfmPiuQ68naVAWIWZ8CQcRyIL7oapLX4kBOsMB3GHEs4tSPjVEHJYob6Jqqrl39plyfdMiTWPX0UoRfEID4ft1sEGwhoJ0qQnTn1AGsmQkUKempYJwW0vsNctY4MvCaxJeCqCfcBeXz1JIY0FL+vf6Wv4erqAEhKwW7YrwMVclKO5hWtVUHd4r7wsxgH9H6zdaUyAp66H73KwM/0GJ8rol5Z5+KJ9Nt3Le1U9FxDcj4kqN2C7MWgZQAothczvSL7Xi5cFLnFYgs3S0zK0026g50g1qm0TzCs2FTnRTB1aC3QI6rtMIe0x9OifjKKwoW16t1s8KAZMOZQ8Hgt7MbDOaJxHZ/fVFiUPWDI3oUMuhnDpPPPw4dtmRr4psDRQyEhXURgGiMj4/I34LpJDAOkF1R9UkNJcAoAPBOFzXz23NyieHqNd09ZbUk2uSZctHX35oLudQljXi3sO+/lrSA1H0hwQGDhnkUPTRCWPNi4738zA1k6k3J/ph0oAYVC5ByT3EwVuzcYXcCmN5TNfiDMFaJQbPQJTMGyd17Ifi0EuM7EI64WOPWwQO8WP/ae6RXJ7mSce61s91Ef/7UuMtdPzuh/JfdWX41fmYfkj9OcrfhiCaTTj1b3FXLdJ3H1DD81oMCHopsVxsxWKhjoWZ0r1Di5sw0iSV957/U7dLgWaNp/qhf1YHxYAzWzxGzIk3oh0jfM+R8pYcAR06ED5K9MBgs68DO45gI1QwRx8VG0DFpC57MPsQdALcyYsFsE4A3o3UoLFmjITkLkd9stR4IwqUbjnwEW82SiObdOKVDBoxbsEQToRkCTaRLB+MVBaC5O0uZcZKAOAaRBJ3FcQqEuFA3Rbv0xBWVlyjlT9J1lhDcK2SjiZUgYkKmpBemV9XsDJgY3KBDFuZW96UfGpBW0BugFvb8rrPLNeY+4SdROwx54Hk4aQWRweY+p/nM8pN7X4NzzH6UH5lNov34MhAmlR+XAYS1LX2XyY4hTNGFE/Vh+WBc6lFOh7qeZ/VUhLhVNbi6DD/SDSARGXW2CtXjyWilYHQ0DSpeA6RszAvV+G6NFllGF2sgSR4w+V/CzgHuMPSHGJ/yH6hDY9odNSovfzhPKAzMGqTUIzfI3hjc15BdUNfP4v0cNS4qzLbryfTgL0s5JTg5A74bzDYyxKz81HLQ+lXaznxjTM4gLIOTCmLCE7NZ8YZYDy6MrThqukmnZW+Bw6eDgcPDZbLRocWBuvj8hhAZeZkC792GheaWj63OKrQ+HA1mo9KArgSLAljoiM3d1sbKx5EIjV1JrYYhQFpXgiwrBVHx+CrgNoZOjbUY9TEC9NKWhIOS6mbvqwAk+yRqIBSvcYJgAL3ffRrBDVHqw2MJFhLSHxTaOlAsCFELdCsA6ErWlQ3adAhMhSIB/OipOiLYmfw2d9FmArm3ZWjrV2Q2/YQ5hKDAPkjBVX4+xw8WQUujuEoyCpZHoBKSmsQDoNG7pBY+Bx6WsVQ0Xa9eTnjsdTmNZHVjYNCcqZGfXI1DP/UjyjlAI2EaOlASAPkytbVJSRCMWAtvN9q0c4gMfkBZl/lDUGY+VxiQ4GaaDCb9ERJ6ZqKQZ6K/sRa63AKmVFKD10GxQFMHgOlwM+ojoW6CJYD6W51+QZqlIcJh0QVCoIfjexQfpkEcozYQNSJ92iuCTUj34aHl8aUH+tcFGEraTX+LqvQjEus1qtYM+XnU+5Xvo0My0njDKfHtmtIsw7D8CxNOGvdwcl01+ZsSrbSQjhxI3wS5rwTkUO4us0uWz7aUvD+pWL427VMrquf9DzYcHxRz0S5+KHebHo8WRVh+hw+xeSDwZg61CdK1HO19sIh7U8rAJtqWPMuGCXVk4fr/jf4Wwq/rIgkVH63CM4QMET6QgFoafB/SCZwv03mVh19C0qIohjTVWzREWXQZ40/e3/FixWRm1wOWlgBT+pKCFfPtWRzfS+DOcxkQ2zALok6omx+jM+qBMLC7INC5GkWa7wB5BydT7kdqZV5GKWmmt6cKtIUyuZYTmT5jle28pn6ohmVuRKWf2U15KQmyntmg8mnQFRYWQkaTw1Dz7JlmiF33ZMbs1a063QxEcSZWpizGA6qyv5f65DNFQC4blfGyWqa9OR/Zik/zBHbpvsG8f2AkrCsSCRwSrkbPfDcS2PA5MrTSay2e2aI8lCwNfu4gonB8oEn6+rHOVx25TPMxCGljGAOa4CNSyXCn5X3H6DREgvFlzNBIkxVY4XEbWWHQGkNBbik/+Hu5b+TZ0GFJJJfz1otl7TQhRUXQbukpAOCQK4KDg2RC55yuR1oW0QtrIOa9pRMNaS/0x/N9DL8bmcr6cq1bKSqT6gyrUcm8I0NliW3dQ90wiChmbF7gCU0Fz1VrQ6QzwJb3E4+o5lN8iicgVPaVpWgtd4XRd1LlDAbqFW5UhR6PMnCf4EwG0w09MLNYY0THHlsmiN6ayxR1owStEZkrslHCEEsUpWfWPBknbE3FKAj+MlzTTrBptDPJ8PbZBoBQRYMbu8HI8o9hYwy+z/adccIXmykRNBltYvdKADqYZIrMqjNxOekFa0zPgcXBd+PIEZIDLETVwFoH3ABCRuZA4b1gK9gfyEm/BRhQA+yxpwXNn3TvdEfpq/s+04FQnnsoiKtzZQ43udqBWcLFSrI55esK3bAtuE+FWTBWxULTW6V7i0ZidTiRDraCU+XX88oB92bQcGzFm4Ol3Wh1YPXf1MJN6EftQhv2tfY0DJ4C4UVHaLZce9ZM35lfljKgi560CzQCPKv5E44UGC8o3w/fVf0zncNPCNhahVgsUYZzGapZSULiU1GbREUF84EHX03UOJmspaBAQQWmy0laSdXimqlAxT5MiaY0cT2tfxaiXiylO6Mrjqq1dQ6ElZ2b7m3RPmpw6H+pxJouITaagZ+rI2Sr6Wtkkbn7WP0kCIXR/ruju1mWvANsw2QJF6TWUTsVrML3Dd5BTioDDTVFhNKQmXcUnNEOJRx0RA5s728BHbxVEEgBeuW8eTy2sa76ZtwaDnJUlDSwMLPdaep2CTAdnHsdt0ZuU4aU6TXRWxTatESbr979C50arkYSnNueGx3vLFuyWetT0UUQ1f28uGzqf2TuBnAk9i4weYfStR+T05iUTEbej2JMKOyZbeTILfWUSZPsTtN4z3w5WBSQSZxgZ18Pv0HA7gicUhag6TlYUGBmZOJL19SALzY+ri/VS2/UaOegDpq3Ao6mla0buKGAPNgXX9d0KWqATQCMzsCuoug5lbx4zQ+5ErIkWfjDKeg6aJwrVWakjVcTdux6wvmB+iQU2B0egOj5Vj3xbhS6Vh+nskEwFW6F5ZxW2vSF+XMA1sdxjfWuCzhkfbX/QvPlguydjxg18G9vCTagMW0X/LQdDybtZKmckDV2DZunDFViz7jd6QeJ6/0iVtk3IINnUJnsKFE7ooSH6sd0q1KpXIyXoLRaU7IV9WCiVTdRYfKNGtQaS9SLfQjFonOvxFiqhhVbPLagK8sEFhQ8Z9VyJcNzIgMuIkDzF8WR5JnapSCcusiVWo5luvYDNKDqP/biLInarjzB77b4r5YENbVanh2ZJc4kDIPl4Mxsh07syOqLCWVkopBPQXEJjNhm5rLAZW/l26Aiy8Z4FjDMvBy5E7h4ver0pbfY0KTmGoOjkg91vXZgtMZTcJ3HJAghkumyfFZJSES4jNRB3LGSojx714pmtjUL623ljTtxMc4oiklxBnlp3uQ729yMqpRrkLemMV145oN44XHA4Lyo6WWz2GTQQFF7Mk2j5RbbT5dKoWqmr7X6NyOjl1QyIdn5aiiVFZt+sADj8QG+g9pWvqZakYGvxSAO4ItmmvySFGsjCHpZOR6JgCLmd1QTVPKy3Jg4MchbMMQPbBJptS4Pu9ExK3sA2gLA1Ej+bxGPHWw6p+lYqYGw4Fx1I0H8eggplz5MMqPKkK3ODjrRSSDqWUFXkQumJjQ9qDLCg87oSI1hsvyFXUAgtCjnDuhMFkzkc4NN4Hn5zgE02QyGCNV0z4zXBRUdGTrTrhuQAGQR+Oye9YuLB/4x+wWgdRgNiJk9xqVmGeVhbuLpc86ugepGZsgc9GnDqw0WboU+WMq6qkzu2kC9c5RU0O7Yl5UPEEtiAdCFG7t0k5AFrLZjGIROMDBYDoK5hAgsScJ/g1uAyLeufieY4wqnJTbOKiQmIttrUSrik0DNGNuHojQpPGR7ZV9rgRq07flxjmzg1ZSbGOpKlS6DCo9WImuMrrw2cQNGbzDFfpiZeZMaysjoS0iwQrVo/YiGPwwfexGe2VGso6dFQWMLBK0m8IgCZdFFq93JWsKvBvxMe1svhOaXAjQsrDDf1YsgRc7xCCFS8THjiZ9L31fIg0i0/i7ER8YF2c/WWteHGpOMbBfzO+lMYHFw2/B0UKbJM068MsbZ+FNBenYveGkzVWwCPwbX9Ngyz/LHFpLarsx2/RBlFIjmLHO5uYoEYHMFFZpFj1ThHZVEAR487OZGLvvMYFg1hERHfl6DERN4qCfxSyOJ6kQnJYWG1CEh+YRcwRp9r4wAA2+GJWlcEk8AYWb66a26GBUMaXragURQrJ8WmYg482BSZFyXx3iqVU/PEsuA82YsgEaJUS/yEkc7YGeWuXbTMQ5GOP7zftQRlXoBqA9DS7OzocIGEUnVQLFGi/9cj6HqzTYq8DElk7pa8KG0MrsWojKCwViKEbkUUzfu2VJYenmqojI5m95aNNHwR5hJC0Po+E7dlrUZ7guDrrZl2BUlKP2S2JK1h61gGxEl8bq2HYHU0RXHsGGy3vEJSCbosQ59Aygu0EBdYNcn1H+E3qDdSUWiHJzx2nfsj8VGFPePGUXxt4D9JNl2uQPq6kDCRkmlhvaHBMhOIXrNb8TB4dYhJEFBBrQB9SGzCKJ6aF3KRPG82UNws/xZPHGRYHgCHeQzyGsIJ9nZtCdBRnRZvN2BDEMi1zRpkbBODzUbtxMhpd6R4s/XBJEbaUULreezyHcVaOIfKDp74+QppZXB58lRwkJZFqVv1P0TlvEvGnGQsq0MaVNl8AHiAdfWYMMWLVyRhIQ1FoJsLQHv1A5iAhn+oqMFzMQMAPfL7aunJjxjO6nsZMtrt0A6mYFVC1DNkEI3OxNj8A5pw9GQYMLUbyVneFKGB+EWVcUirE8+a/0MHHcR8es4YS4FkMFhpTYRGSLrDUIM+TDQUNIg3VIiOaQCgqOzDyDj3SHaJuRjpVmgWvBET3W0CpHVzChNCQ0dzJMbMvhhdR611DjZ0H6RjBjxo3qRp3RY99W84uZBIH5JnkbPyt1qao/4aC0O0Q15FJl8z9NHZQtEiyHpVXUTl4sITjVfskiSmiFWMmHZDcYKiVpW1UY6/kSN+V7eCbdV6DMwHl19YdDZlo0QW2KBeBLO5vn22TqnPdoUrrrbgkSoG1nene5ntKkqTLTQOfJmSTEHfcnb2DjZdzQbRJkgu2fJkdBQ+3quRrdE6pw9RBcUt7ECyBe6t4Q8OdykK46k2hpSFlz/TqBcwZkilzRn59aFZsPVMCsJE/3kavBpIKfj/iiNL1Mvg6z+OCmGzoowTWBJ+ps2eVgFaptg7m4TKGK32hQvQIDu7+P+T9r0DaLBe0A2IHTnCrBVdhUET/Us0pxIg6M+l6xpV1mWy1YHC3EzjBK7ZLE7QNM1hoFVf2vuJIUQJF/ZphcKa/SFsLuiV02Cj2yYDgI0O5rHFzEDKlxkehB0Gk829aJrhmNidYN1ksOSzYkcs0eLBjQhnQJPK8Y7zImK5PUHCxHBlPx9M5I4KZowuSV4j11i/nawL0kumhrSe0aKF0W2SQzN+q+h81hqRUFRylStxGnshIlTpqWlC2dSvh/EEyS1uxh8IGkM1RxKliruTnWJEqtuhQmsVRqk/HzWnylHnNN2AeMo39IP3ImyURm4JSKyJP/DNL8aW5I6j5XtjKg6pB/EkVRZB73RUDO3lipUq72LyRvibjbLTR+6wCJXhLfj/tW0wu1E1JmKdlrhLSSC8y1dFDpdSSTKzkM3i8mHCb3TOeExHdvHgNgHn+5EFRCikmmjUbQG4KBmufP0o+3G0cFxZjWFoJneeJfKjDyglh689f+zjvlsHkEWmRpAUfPE3jFAde8lHK2o+8qU4woUM3JcLJwO+gDhckkyrJQFqxuActol9zdTsfUCQCkTlWYx7QqIS1cA80wgOeZx8CUanJQ02SNwkyJSNAPE1NaktCaC2tvLFPEZF1PXXKyFY+ceAp/BOqYILQQWMB47jAjTSUMFyQUND8ZU6K0Tdw4dQGUyyQ3AL8DTERGmUtQtEESeCEpYpMxbUAN6rUj2cWuy0ZxJsRa2T1mm9m1W+ZZJBSYcfd5ENgnQWPCwDC/W8Ezhc57lXKgy8PnwR4nWUdrpzhQQ+yAq1NmuJ6drKsNf9c4qin+xBYnwZIlVXKbRYQOzu7QrtNX89lEFPEimvm1xACJIeozEmoJjMpVhHMKdJdrQj+PZddup+MxezKZ0n6KVpNHpU/CZ0qTR/0CP5UbxVDYQYNME7S1MB2bF5Zwm+0kl5obTN/W9yzt6/J4fCcjwmSoKEfOQxfDp0vEG0WtZE5GKfeKJWaarAsLM7DDvagCRj1YZThtBXPt9WZF+iRR+77hvwrzktltEb8QExFK7N6bAJMCJX0rHFiejjBeIiH8oA8Nhdr8AONspCICXUk76wCOuUVbwkzfUIixnzh06FRIH1yYGdWdG9UJgZHcAb7Eb9Wb1v+nlzd7I8KnzvVvEwqQQI5p2ylpZhRWbqHxRVkRhubLKCiuk7DRhMPfJC5vWo2H4WIzmHXCl7EkBcPIDOpjv8nfdP9R7aCZSYrauWBMA6pTdONXsreUBJ7v4c+jZlQmTaQM5ihEehLAnUg7tY5nCljrtHaS1CSCu7qu+1503Tvc+4h7h+g+y1qoJJITiqOe4Z/0TcmbUB0XTCJRX2b+pMVwmOjDc5082I0uxFxpbG6u8gvMBuI57HJgT3r0GGemFM+szoMWBiIf5A3QbxAwa6OutSSkqKYk/DzjA3ebcScXRQJiXzGgtSCLGybzrt6xeEZVJajJR1oSBcQcypzBXc44yMTdiI/6pFlM1X7H+KkjSWrifEM735byZHZZtmezGeu6FNAw5HFxnTUiWXSeVGJkAXvL7B+jZjwM+kf5m0BIzu8HWg62/6Qgj8fA5lmHNEdKqg0DzZ3b+PDAGOpKIyl1L1gbGgwtjoiTusqAvf85CDgPl8xv6zGbQcBQcWufLqW8HGqOjBs9lViftKIieEJkbjQBE804zTxjIgJ4ZrgxZlC3sDgHHdsCSkgMs2WamVCYMOccgzlDGoNUQnU9JGIgSVKlNbSdBx9ntYG0PhoRYT6syD1EFxB7QcGSw8CiIu0BuRU6PEwYKH/H71IokRpDA+qk0BC8GZRle01THXElpd/NAue9Tj1VvfgvKSje7OnL+jiN1gS/GoMtwDAsRJS5RZR8bwS6XVvwmG7FTChoMPlpa/MM+KBeUN4rLoEINQv59CFqYaUVU5C86RQ6t/VBqhBqHKBtYriIvFutlo1i8xXVhj0NRqu9giaG7NNHxDcqiLHjrjZHPLz8txci6mUUIKj6oc6IgmSTX2tHfAe0CQWLnq5wVop0IiemQkID80C22EPCTu6+Iy2mlg1pJQ+DiIE5FGgQnOU+rldX31eqgl5FnRmoutxd0Jm1t/S8zp47KSqYogtk0oo4CNTkRH4UF2FNUQea5UR8DCIxOCRwBzVmnDNsM1VDeBENmq0mN/xROYaTQEznOf1dHf6xjaagLUNCWfeVGKwQ9mS/Q+TREfsUd5Pm3Pl7djFxQR+u7yoJGhb6FYKVVBDo2WZ27qW5wegZB5TRdJlDq9QBNkgACuddqfOpOjVkgOIKUggczDDZBeLrOX2b95GmMSl20h70L3mYtF6zWfl0KfWViG5PvoizVAweHbRlcEv59pA2+vNu2gHNzW3GB1RiLk/Ku2wXgeiE4UAKKC2T+bGuGkiDyNt1ypUTXhC8Ye048RBls/p+km3IcdVeq7+EWavEfMWiSndqWsnAQ5YcXLtpbIfltgB01swyxMX5VK5JU0ZTAsi9dT1aXY+hb1MjVsyjWkm5lc3Z0K5S4WbX+E+5AWMOUms7Bl3aShwl+6GsuNaDKNvFfmJ2mWVCmKblwkrdy3dyft0mSUlZiKWaXHh4dCuHZsBgADsHmrnG0L1CVP6T2a9s/GZX3/cjwkmmI2ne3AuBOACDxix5Zir0hShxOTqyeLVcEGtqXo4W1L0IV5FwIGIXhmONJOUhtp0msCgQkvAzLax8MO+RYQsfQ1aL/8zAEMKu52CXmEnkAiuGzq+8Sfq5AnazHk5gv5s+I1kiDiL3i4eTeyC0gCle3A95y86jwqoxWNU+ivPhWi/zOpDq1amw/CBewe0QavO+KAuWRt132+Ap/ZS+kdbNgZc1iAQs3WkL09QrcLDFvvjZTcZXpZclx1gwjVvp8ButPbD4KsVCux0RrxP+BO6JCFWZomTz6O8s/SA+K9JzNpDDi6bMnfbYe4DIgtO0KNFQm2hlVpiNgaC7CzU/zKblCsKcZGDNPzYVSQOW0oCtX/5+1HipYpBHnmDNAlrkM9LbkdHREGCkfZ0UcIs2aRrCSyaLEIJNaE5KhAaY2ldj3XlfNLHaP/rH/rxcGCkeV+Y7AKooxpUgk/3vCS/yazxor8HdhrKw1sJ1Wfvm2jISCrmpsgzpCogwP2pPoDbwDylPTHPLEhPZYJl9JjssWyx8VBTVdKdY+VoIuWBjxK/Id3QemjDnAhjKaO/gBVyPo2Mv4ULfkew2Q9Pt8ebQG3DkkT2pc/qz+DvjcGhp+DS4P26U2FQ6bgb8U7+zJ74nVCNCpUMPSEF+tNKAilL1/YYBnKnANbM6RLin0qZEGcw44bLYZCoOwobpVual/JOI+mKtcUVF+xQRwImn0GGaOC0Om/1YDs+gUI2MJfEe5NNRYBD8UXAkNPQwrRJFF1Ruf8FNEYAshaVIH1pYaLIONFExJbbM4jIREbIAphoAfPNPFEJZW/bQ8mK8QdFigEZCloryjcnSH0XWElkrF4PqMlJKigDZz4xBnTtnMpyxzPE5jfbg31i6pMM/mvqWHbbDP0JeprG1DI/9qIzIMsaYZMzGqyo50A8EckDTxSgh3rym342ksaGiwtb9ozjOk/ttjNIEnpwIbQsgZyHRXFcnGD/MOQoqxFPlA4MnoATukaWCPA6adK2/lDybdFB7qLkxV4tf5QNuQeUUP0qAUkr9UP/DYai7bP4pFx73v6g17u1r+SwFCS4p+nplHRST6upvhf/gRWDNUOA1WgBuectWkadg5UKr6X5f4kfID03OFzUsLZ3pgE6FU/CBgrAZMsAzmQ7i1XRZ1MJUVcu9MoVYS5IV0KLUGtgJlUQUMhkkXTLzYbdmV5mD3Ir0bAhfuxiUdyGUiO4D7xnJI1qZqb+ZgLF1pBcDX5mTYZpGUxyiQ3Ona2sljr3VfIIRakCvqeGNKPVXk28qjmmaN3EfqUPsaznKk+D2KhKEBlX5hsgl5DN5VLn0D7qUSJDxHgqGyz3kZ0gjQrmyw9+AHgTiidK8O/+PTWbWrCUnlO/UucW3+l5zDTK7VOtjdYgzw8CaVk21gYbFlRIeaiiMgjWH3JqnQNOpxsk0lebt51zX6A8bzquXhhRLhUnokDIVquJOaiQ7SLPQNuHQ4vDNVuwnBsyZn8iEgXP902CJzmn29Ur/1WVAdD8w4JgelA6TrJlG+QE2E1AitT7LebjEYXHnQAG0eyzHBznJ6dqUDnEJrMJabim1KD/sMCpB1wmA0GAmahxHzu0qklFAM+ACjLl3IFbd1VrLa8lY11MpFta5kpuidFxmdESGhjaczTAsF2ZG1aByWzKiV4AAhQg4Qicco9WlHanYWR0NUetj5np8xS/ZisgHLAcFu0Ye68PgAMRiR2WiyaEnV6V5JHa5BiWvPFPRuC5iWYeBLQwrbtj+tQJD91PAgeEBQFGgMA1mpaC5k03FnLyGaACSQlcWaEGVtNsCWMOK2Kv0LdObnTrStSbP1jRqFwRtKb4qez8mzJlZLUWI1MxzDU1wBkqhIv13jzrifAVsA9fG+DknzGYPL3w8iTeYtqjW/OyGDhMBrN5BZTPPHrfE1LI4zSa0WKtSaNNZt8/RPp2qNJ3U1Cobfm6+pBEVq+nLxFqizKEn6EWuM6cJieGfSoY55fSRsmKU1ZZmFqGheDOVrlbLgJCHF5kb4KGq6ScUxE4vTgGqf6ajc2XagOdyC7wOTGjx31L7K6AiRurufGohqb4QDIzSMGWau8ZdES7t5swOcgJbBYSzq81vgzXyXIxmdaSRhJ9y9Bhvfaz719wGRf90g5IrkZRCHlLTNqmFFS/AkvN3pgkqTJByQrqU/rSxblkPcyLofkotsS2U6kEZdCFIYghruVCVw9yqSNcADNYzG4RCxQzpTBXlwG6YAxxcV/C6aTPVGH9u4jj6spTLFLZm3G3Vk08wfY9/pp407Y++j4W070U3I4eUWGkcRI3Xaom/24gLFDQRyHTyVVAHLSROivPq3GX5kGpglhZCwBZungtinxs1/cSVQcNzsKU8u7IwlE/4eorr1MeAN65OJ9T5PG2aPcUg0jwEdktM3BnXoT8mf53fH/EQZ8JGYJAxkjaLbK+Q+HQKvQhCVEESvtx1z8XSFQXr8yeabRxEDGaXk6zfC1bgUeNblZuX0VAXQ/ydkxNlQptFwwswIb8lhdLlM7ICSsqQtui6M2bEWHPn2V4WbDLluOZAHFxUmoE8308nq8FYTLtz+9x7lz69STiueeQSt6DfLpTcgcTxJLV+NL+kRjI48yrbrBtZ4DpJUwtsVv8mCK2CE4rPxajxryPQtdpRM4MbbQR4pfTLjL/i4QX1zwlQ875tUvkNDDIUtIBfylQe3QPdC7m0GezAtHr0USIQorDpPilUrlRIhhSL9UxJZL9bBi3yxVA02Qa0MQuhKL0fun9aokNDuHtLjXNR670tmGUjNmsMk9dZupKYtVGOlmnjWdF6qAdWgwuMW8uho59ov12wGzaDp1aBjAsLIXhq4q3dRcUqPoAp0Lx9fo9KvtlvNoWAjcXkminOhN/fBcbGsDMkg0KXFpFY5LJ0Pk/ymJPDYYYr9owBqyeD85TKjdOSWNoyu3fUwqcLsGHxZdsbrCWl44dl8JGCrogkxZrC7YXju+nLDUDPDzAuKIb69Sj16bUbreFN7ApD4Di1jlpEMkYkK8j4KXtoqZ2P2sVDOOGTuQLWX86S417jzZtPm9bAmpcHIjNnnibIe6G/Ir+V8BX9VGykKU+MyVT8yApPQwIKyAr6H/83QxfvHyIeHer8s+wc44kuCgSNm0Jbuw6LeX2ulbBZeqmsACQlh0KSWTrZcpfsZEv8pPvlvbDtjwaOiKshYjeLXZMNZ9HVQcn6D2G5AkaE5PCeU5EZZ69zZA+t8WlxjO0626bq3TTRVuxMp6uTDqI0UhoJbShoS9ILu8k4bsPzC2Kznyn/ddSu6c820+FgTFY506iJ4abY28ymtMvgbGJr+kIILcYEYR7A17uIp5nJpzkU9CKAXwuAKk1ZNGyQ5p5CeFXioYwP79eztXjy7YRTwFC9BlcBUsfOMfbrgIWy5aYtifqQNjodihUVWM+1eB6uxqCG17Kgy3/Qi5mltLS8t49GKe9ngs89Z3FzSoQYNgIVUU5Nc3MU1YuzIMaguxLa4VB/Kq8Fm9w5OqelRUgJjYr7wmHAv8F5SFa/G4wgN8hqh5HnKx4EBzw0P3fkIxCfUdrb0FiHGRF+YFiNFAUGv+wuIzSHmlIfk/Igh1kLBZuoGEKanokvB8kiwMuiNYFt/pyFVpooU0tyAtIVyABNh0WaJC0G/6Q6Tnu06TU0bE8BHIUWmrZEwQSWp0ngziQsQlvPmtUlhaXSLyMoQH3goEraihO66Y544cTciDUX1QFLkkJcQZoaQcwtT6Jh2K6W6bQXIM6YpwtqYtbvgP7IfLxdBFWJyDzmpg8R/0mN8jEEFKrQtYC0lJSbIKvFhhIJ2e6Tk6zV9EM0Qc1UkPZ3ogX33QNRkBYEpyLrt5i5Q6sQJiZk3vF7uT0wTi7zoWJY23Jkdiyix4FGOjUbXgCdoX+rRLl+0th6oiWkPAipYQLIyQ7xmdW2ngkbB8v0fL13sh/pbnhIM4Vc8Jt1wcRHTT/W8jkqyTudhvE1ZskkVZm/04r4X5pvzJPCRcsGvORN7Q9wDzA2qMTTXAo6QOaMVnqJMlU8dTJBBA0Uv+oO7WgJQEe9k+8NwSx9Rh0mdSWRH8zMCou2UjAVCOgekF3LDjOT54S7wojYmSeXIDPQoRl07y8qdA8sKfH3IETKQMv8MR3tziyEe3nIvdbmkifZRHsjJYAuhEwn0EVxgzr3qcKzZGtR9d8SPMbmxyw6NFWUOD3qsexescOLOMKM/k1ez2bHdGUME2bvAxaIM/ev8d7SJUPMAVXRUuhPxTMuouRhRfv90SqKxJTWRdAd/Xs+mzJ0cN2yyF3hiX2FMZMlUUskS857E78WXY6Q7VRw082wQ2BkIbWwBNbCqLdimzAZ+wKGDketT0t3yz8EARjdQHgGnBJtp9jpR7YkJ/6HztnIyUsTsGOKG0ok2SQDcIGfMjeqDnWPLlMFCe264zjdAufBdR9+SNAa4XQ5GOL1GIh5aBvPAjQ/DpgbyvlEwKVpeXcMDcFnYQuJkhjuo9uhdI24AmpQTL+S465INPCRxSjzMePHbooUbGkxJWJ0XVbgMoOhNRBcZXIaA1KRyVmoSDqkyONyxcw3TsfDbT8zY0mXzt/HQ+z1Iv+VuLnr7cziI/ODqIF4zYxL6I+IAwzLRMyemTub9Xxl8iD1LlXxRGpttJqfIkEe9W06CC3oSl9uQydL8lQNYI9Wdno/SqGmrZwu6Hp6xjyeuN3S0P48NSOS6oj8x9ogmFeWYyM6ASTFOT/aCPE+XWSHJVUGlUC8lYvY7jD9bM6r0hy6B8ZYWexMDSqNERgSNGDulzWBCws5HMSDQvIQEo4lFCVhzkwdlwVadyVTrEygoKoRheoDASo+D/4o0Qnipm5FBKFj82WDW27cxpRe9pk1s9OYkpS6hyrzIDoFzYPNxAjGLbnNKL0RlxfRp5f2Vp8HZBc1m5cGz4pQ1t+WgO6x/FTIJbxqFSzCTRA7BE8nE5cFkk5KuXfvZvTffFCrvlbGoXC/4bC+Gd7IhD9gb6K5E9Leo3ZWVsrAvcchmXEqm1djv0S5UArQg/K0nWJBXR6dw8CdKyLiBaRsxYWW26jOf1rghKgInbiWn/X8BLAR1WPr14apUHCnBAbTs2h1nwWUVFKoNBD2imsIC8Wi9zEcQrDdLJnugg4ZXSCD+iz/6IUkwCRy6IzLeDReaIqBwgXKUUP6vjVdCFHw+JyG4ZiGxe/5fsNt7m9Aa0bIweU3RjyIYLCEXpZuvVaSWQGvOxMqOxdljXS5kAohLrIAawsa45GKRnDefY4WVfRIF4l945z9ymObmDx0ghtoqP5LMQp+BjGGSANRH0GiTs1mtmsU0lFrpieb7PqJz5u/2wChx9/znqealXI61bWJn2cMahIWR1/KPZjN6tMSFmGU65UqRIWBqt1IUiVodgnlKjoWTESUvA0TYZBAKpwiV53qWXRcFAVKWLQ1LYD8JxLDITQsj3aka62nBWW9hBMM+EkcALKRaKIFqitJ6Vol80fl07sRciO9W+tTgoSByn2F8JlyyLGh5ggLcZcTRXMqhhSwZmTC2GxNeoubg665kGL6sTbzpP4Rw8Wzq5OgABXVVRH7xvtBlNGjiYWVe8xoj+8QvOffwVWloGOdVtDAXB2nnO3CKBKLgQkmBZhy1rFWaj1FvoHr1JwVsaa0ECZ2Soc5nc/Ji6Y8/bgNGRxTsuqq54WcAg6pvUnj1MlVJsznhNnDsh+1XsB49/mcQ8bso6oQEKeZbHdP5xZgLk0iLeRaLeKbeK8OhSoioI3czshVCgk38YRrrfhzDzPPTZPGHaCucM/g2TLJYMjGY+pJrqaQqniQgafhLwqwO07TCpBX4NkMvC9AVNAk+FO9l6jF0RI0iTbWeunG4CtwRATM99HP1rEeVtx0cmPhkmTwyYPFMeTCeSH8zkatV9JiBJfYGsqYsyEy5PvBjwFXlgHQsFaLeCcYUnBV6Q1I0e2LjKfjUOnZ5xJefreTCSaoy7dWVpL+PN0G5GsHWgkorTZ+XgJo9WhoIc15Jg0UqTr12AKwUW43XvRdJ5LetLf/eRKYpSAp6HdyQsOFoWlfx6yrWVc/2UU8sRriGUaLvnQOl4OjrrHz1hJGD3RtN8cgR8H9ScnKEukEMBirYWlys3eVExFuJqdEhg6NushI+zH/T3eF7eokgDyoEDotMn1B/YL3IshLZlz+rKJ5lqUgN09ZxcbCrxP/IfP+nOrEzizGqnm6wfXlSL0oYGmQaC7CN7QjDRehDAnR3FREEomIaEiD0ZfFtZ2m5rFjGhZtHp04oWrVugmeExkEBHseOJKvZ0p0UHkZ+GTPoSSN2992S9N0tzTzIDudTyYvOiVMQlP6nI15Jam0tpIA8Q9XDEjzjjei3zlfbwkXCO3M18QJSARCn5egZzxnr1OLq0czolkPhlrfRCOKUuOVxSw+GdWCq3ylugZyOIRaX2q4QzLI7BrnjXodgSZBQ3P4GqNVwWT8NSoGLWWJVCiFq/vLDBrz2tgQdTyyry4tps9p6B2ZakSKcFe9cFILlbQotLIboUlGdF20CKJfoDGYAjHNZ2NTurU4F6GW96RIqvE73QI2aCN/FYEZEAX1duC8Wpa5OuChgmI9OYNETlo0cRwajmVHcnA5UFQP6laeuC0kV1jZIWQEa6esoRIdchQkI3oOVGQK3819Ua5GjHLcP9wnyjiu6Q44OOhqQUoySUaZKayjxs1U3PjSxiXJw39rUFdCRVKYo39MV6ulGXQYkvSRJc7ZfE4Vo0oFlcIUN55hL2q5XCNeXpT4RJR6ig3lynDvusZntc9azETUshnEYlb+s36o/5Am0W655M09DSiP8tOEBLh2ytk1ZsPwXs+VFcqRWT0jwabcqYfXiMHymRlIwHR3KJ+RNcB4IvyOxaYq7sPmUPitkWmonCFq6Ti6aXBXvIROOIAthnJwpKmZSQPK0Sjc4DvIm6bQmHVGBIWaVtpNGtRWEIp7BRTA02qwrsZ23e9FxCLKleIHXEI2wcPtGNSaLklOMfvVxJyWDucvK6DBpmMFH6mjnF5ThliDZZd+eVlLw26ouXT8J+5BvqxwG6lC7sGdmlI6WDxV/udOgEnGoMLJz+aBYepN+lzdKrNUp6lhfNMK4GOpsRcRb3PeY6nzrpRTiyifiC5OKd0wSZMWIJPlFq15V14e1sN/bvqX50x5DhdJ6vKpmRNynh/fKsTAJjEnuuAZ7bhh7rVMsDtV0+cVvETN2iyQhnkQvMmqYLoiWSLiJsiMemTKdZA9qRufs8vCSghzD3gG7W5k8gzCqxmvxq/pA6lqmMWAbD1vRIUBjcB9bAJtFetfcJ8C+PkzSSpa22yxyTXLMjzgxbyWWksp7QhBlNuTXXgEx5niiHVGeya4YHRd0H/CJUnUsplUEIKD1o/Nd03KSqO66XENRByN7/27jOiO6N90YfmnNbgUmwwWmTsZtG1obCcH7tDn47khUilUpjDdV+NGKfUtUvj4OE5Yp2MhlAQjh+C+OUBDQwhVWnGfZMMdCavbSUtcu+aMyAC1ovxFMgEdPeN7pR1FRkbLS9g0ahQcIUTrbMOuPlXIMKGyAC14yBFly8/s8q3KCkb77DytlDO1shle8pl1J01qWtWFCCQtGe96Ompqz8fq1prWKDTQWLC8MG+pRx2R5KsmJqnDtJzoBj6W4MN/ZUNqOeljAGUEQzo3m1PLU6HlZtICiEZOQlDaWWlsyQqTjzYAZARLy6U/kRkrBQIJ7Ofm+zvspellC7vxoh/roCuxW1HW7HrkuzOyS01ttyEVqxOm6dI6k2SfmpUn1PCgdK/YNs3fmfcuAgw/cFCi/GgxL/9+XQ//JYMdDkGUSYRqoYZkdixLZPx8DHRsAQilwWlVL6nMqjv1oJXNAIZaS1Vs+BzX3MID0gqbnCVng6PaddiYQ5nj7PXsfMIJVlyXxrrmgqDZBQ9TZv/MscDf1VnFma3coWwkh3tknt+YagL/7q/AzJrNdXJZ3Y3AB069ITU0WcGd5t5m2beC3Iw2ZVk1MUZQstARujIZGti1oCrw3FoaCKIcSHqpgrkRuLUYo/A17TdBA+TcWHgcxGRw9eNePhgS7KY2fVzvwMtSjNMN8N/zu9qptPPYasGm2jf7+/FT8uAL/OCyrqW+U6L8JX12KhXdHUkt5O6KzSVOa66FG8LhT9ZgYwsB6eAN7m9KDAymDXilfGHyDDiVhXagtbqXmXbenMzkqVev72VQxtopazASS1QubcKpBIoVEZojm6Ul2aNr7cZaQEuECTuqZ6Nk+ZKskfTEIhQTUsDNwlIfA/u0NNHpnzpOoHkRltjiAvQswP8ZexU1EdZD8B+QA6rDLAPKgc1zrQdTx7gskApBB4LtjPzIz/e+jmoyA6qMKCSjek0NteGid3EV8kWgoEWCI44lIU8zNAZBWtjJ99sc5HeLwqaU5ag5Ta7QI1tDSbCm/+dY6jBKXJt33X+qhKraoTP5QJdRBYYwXdpgZ42QiQFsgyi65c0Z9yqhQOjKAk1LLmkHCV0l7Ai3krowkqwpuNRWwCRRRasAS8T3+dhQhHPIgINmn1RBReq30FP7A5gWzCT8VEGeu8Tg5bY/XHvXJakRnP1Y4tmZHHJtFh3/nLHmVDhWlalgIwDkEYtbAaSAla8mgxta8F2YrGNtS1w8M2IrHwh8XyNrk6nENVYfhqTcTJQaBWRS45W/ejeTbz8ixb2ps03Zdg58U84ztN5wJpxe2DgWU8grExAphEmoGC3B5nES7rHprlQNLN1Zr/v/iIu89tQZFjS66yHvwI3nKMQC2dHpmpgmTZ3q7Emnk2oQyE0/NfOpbh8KnbACc8y9/k0Ok9woLcobhdsxEytCKMvKDdxsBXS+9R3eEVIxQRBxBQZdD7PQMgFCN4Cn0Bk1JgpElGa6m8JtJ54JD4D+6PyCw+mwH4/Ye/Jjg/8U5VMLzwRBsaM267gkuNI/lh43kVYhqWffJjeWI0+dhlXmWe4C0+ISZkBEeDq182vBldW9g6Hs8dmCMUMfil+lcEcfdwzOdIuJkbq1z4SHkGnG1IhNGL1x05ec7bGXqxS/T4BLNdrtpBlvkm5hcObDLNbtLJQbO1wL3xNM5ZKOoUdvLA4IRkgvfFJanLA9tBk0ova2zWIlMOD5DmjIplY+eIOEWW3lqUp8yu0bu4SlcQuIsqj8xBfn+3l95S61ymyclg39VHcmjFfCJj6vkQ77wclF5W0gbUtWmrBXavb1mqOeOJQDRZwIHjnnXtdm8skNUuhWmXREvJkzIFDsODCw5GFgPKMyHR5G+9ZUErBnyILxabwJfLmyhKQcoRJ4Do6p0lubWG7CXH7DiMXqAgrJUjDvjLwkoPo9f049nUEVv9TmPwWSb7ezlBuiiLBFr0e1fUZdIwY7CjQDPAuxEnSMvW9Kgxk2gkVBypSmTjgpTjuEdWUEBffOmQOyfXp2flwCQSgHu8++/8Yg0/c1LKPnNRuMfACPHjVGy0xWpqF6+dTMfNHfdM8qM800L0xCitJytbrSULsKfqsVC5fOJUe53OigRdjI1cjCX1vVUZulxOQLs3Fqkzrn7DhPMEfXmpy169J7kd/T7GMCovgLKvEXrYfn1mU8hOX4frhaCmSxB3h/8hHE2lGAyZpj98axLzZyCabIgKLWhLdGfmxmxhoy5VdmuURrs/bxwsnns6m2EDPQSWjNeG0T7jx1E3Pf6I5caOfqrb2PvpIZ1hRyxGFEvLa17P5uq5owiKhehehxiQgaFD51O8RXMNEKF4B9YlXvRP6ttQf7EVjrqdDOJBwqP88jSPeCgm/yjbkCZCnhvdkhnCoy2Vgyu7w/grju3ujpjJI3mXmNYaL9kHCxx5Uzbz64PYSV/A34nIrWiYyYF5EdbOiuqKJQzwsOAevp5F6wF4npgCR346CCaogeB8BSba3I+yCzRSlp9VlQLCBSD4QWhHYW9CTXTFtrpEGdvmQ03M6uiUZz+jb8v3dxZlOop7/y2ukaGVViWuEM6FmGRZnDHIMtvaaO7tGfjU4kuDANqNqJMWaXqiQPYFPJDESwBRe7Ev96dzF7mrwCKj6nDEE8IasGXWCGmDuIUQynCBfakR2x3T1Gp8EEmKy0xRYzp25GzspJBxZaKsVJDeNKU1EFobW1NdRGYpHIH1QzBKESDkQYGrJRidaT7C/yCaTJGUy5bT0+j4NC0aWLJgHhLBP9syJxDjo2WuCpMzzPNobElCcTf9h1m99vf5Xch8OGsvDYoTqCbxHrS/wEW7fk6rJ/7+jmiavgEieWhLvlpyZ8S7oUgVteWzMG+agiWuiXovlNBHtaTaBMqgHh0Ryx06DhnrzOaNst2Xy/gzhr4TxGFPU8VPqSpq3Hl82kby0reuXs5Ite8kFU8G3jj3eW5d/L8T9qYIl1WGgTMrnBOn5HyoZxco6tZFXfSEiG8JXZXl47HTKN0syAlsx7BDt+TsYt3FXNpRW0NIL57O/KVK5Tyar1UUTNXu8QzewWM7obRHA9CI+NM5R/jA4BnQ+LJpm7ZUFW55rPwK6n9rWZKmdSDrwBZbTIxIIbNDdDzpRMZrdcUaIOke5Q6b6vlCeTimC5eJ8NShRUJ0dABadcZyKAOc3bEigTbk3VfNvJy+W6TatadkgC5oh5E5tdAt4ET6j3ZsiegV1qV+/Rhgvrf9NbRgDNsfAmVqpUQdPVG8BEHqS0n+DbRrwZEd/dmc3/7x5LpMa5iHI5ANyBHrNBmL0EmElTvVkj5aI+dUQ0tYjul9tGUr1o6IQbU1MwJLj6D+YyO4krRjLc15Ca7Bdmt4zdBMU/yHbrHF7CHh0aOqJhzHLHZmwNKmhOhBtYFHWDlNaS9uZhIyymiS1qdOF0Lbro4Go26eySxGBbI5Dgc9K0E2NFxx1FoOQYc/5BZu0yh+vGbnP3m82D2lSGkw+sblLAy9InNy/JOQyCa7zLMrPefmoRmSe9wQSRpn31q2y2lhbfrqH5kkIKRkVnj0HOcRMuXVP/MyYkzElIx8EmeJR+MzUcnDXWmQ/E5Fubf+2bQWL25mHf/5/wpAx+6AZIcOYuuk6mFRvF+WJIobL61Z9hgw18EMILdgY1pDr9s3aK1gtDRxR8cMk4dsmYb85jsCApUtI78ZXsRuOZsMYydG0GZK7b4hwBt5Kn9soslHL5nEgDaiEDXAiskAvUh+nB4LYp96+98twI9yVg0gmPCGlFJspBkCat6zuo0PiozvDxHjsjDlgYsMUEf6VGZQCZDazlo+qhlVMxIUkzcXlgJTFp8k1Wac7BxE1oVnVUe6NfaoAqBXCqiV2P07QkP+7v3LDUNq3NEbC2nLy/aeXUxvJLf2zqorkfGy+7IORXd1e35rN/l2ODQJHz3CuoRAQimIbNTc2zyj1RhQKfC9eFEPKSVEEt3UgEwR1nNPkl+2GJDaMRTjocxBoZcOKK6rtKF4CulKp9sXtrlzuzXI9tQHGsxDfgHAcLI/sXuOs2NS/nYo20TXg96iKvFvtqgidNS82WWUCgJYRsRYLJgFJ+tA8iyPDseug+FbxXBWn4sHzRsboDPyfvVQGeKgx4n74nPr63yedAN8yq6SOxT/qkejn333xYCVHun/4y1WH+pglTItlDfEh+MOGwDMxGQz4GTFnlsMk7kBK1ZtBubwgrU6J+oKlG188J22WJCx2na6WLl5az+L/hOShE5owRpSKXVHlyPtPaTZVb3KBSHZVfW7j4PaJiabYALuJ+AYRw7Ks7QqaeptBqvBInAUIjMnC31oa8Y4KNyeBkO1EdIQ1K4996FRAfNspAcgq+ASA+J7yoUJpuCQUZvFhQBi1sRj7Il6VcOA3GLKyENrNrErCkBiLATBaw3ZFe8xpYoUDOhH37REB4IE0eyo6Jdhs5tpXa1iVM7PItBhvVB0WO0mBzlVKZzCfLJK+nElYJM+dntWyq8dKmNhtS4GJ9w2NWtmat0uFvEWK6CkcEO7HV5vfq+IleN7rHDPdy/tWG37pZPGnBx+MAAr+16uv/ObULjwDNkeqNIGomy6sBssAv59E17Vp4r5sAG7QnoWSmaY50C+ZdzBkkaayoDoIGv7GXACCzPluTWhFkU2mXfctU4rNgg2gF2frTG0vlxrbz9CC5RjTVJo9TELKHCzffAU22XbTFQj8sBWg+QBwCp6ZyGp8kJeO53CZ4+/sSi/VcWnXNweOyzQs7usA6KMiUzAjyU8tSkksZnKkZCrHXtPzsQJk+o8WV4jsF+idx9qhLs4JyLNNuwbuVrLSlNp7Y41Qvb4C3TcL1mrS6yfSrbknCmcKtv8tvalLrazWj3344+vKTsDKmXF3Ou38nDwU6qLBrCS2Qggf6aTDBaFPJfgOuo0d0TlNliIopXMFkRAZyvheje3E8xRXA8Dc6hO4OgwZ3Mr0cEw+BmM3pu8pKS7NB8Bly8S+5pmoWLNcl0QOJJVvhUwHrd2jfrvwXhNian4WDmeQh8Kq9IgTtboW8H/mmsjZCVJjQYBsl4L1GSD1xm7CeR5tqW43VMiFi8k1ynHKkpzF/PnG2QXJXGIoTEzMpAsTE/H9HZMiuKV+Je1IzJlzR5MF+58RLIEic/64rHBHRFB7NgxU706aeG5Dhlb/FwrshjDrC+UfT4ePzZBM7X0MuJSWyRLzTlfKt7UX5DE8vGlrQRZP/RmXovDbAdtJUqelEzZPf5SZQMOwcwJKujOmHngqSncYJ6NM9YlWgMlXw98z25oqwSbB2VAEongalQO5cSGgJ/82YEGI3Rgq9QkhuNPsGIZVqTJeBntsFsRerG+/lYroUnr46CS5AR1TuIhcH6Wn0UpaFgEXwyc4MqjBlWinBdFxCjwSgceCWKogSBcza2wdTRZ1INggaq/DLNKnErVcT1qQIp486UU1a2U2/lUwNpexa8JGnI4V1w9HV4jrE2xD8ptmsyS3yTVAbitrckjEpnD6P7t3XpfaYkK/f9dWoMbXUAp7sW12UF/As7DRjaIcMevqxWBrR+4AOdLOFNo43PQQmbUuIzWSCj0lTrCxR+mMKTDQdmdE2fQK1W0EqNC0zTLJmiTHMVtDDGirDS7iSS2m45dB4aMnuNeAwPk8Vl+Akl1ccVfi2OXSEoBe0pCExHDbC0G7rBC4DmVmu+uShognvmHjImjG6Ih7LpK7g9oGBCihlpqjPhBnmMYg2pLLRgWBgRbcGWtsBI75OxXFYqgRanHXLKMyuAiPdqcacuAvTLJPcrdTQqXN1MrX40pxT9UoNrfGFljmJ7Ziga+I7SmR7c+oFm2QHYc5/pPTqus7+NqnG4gvP1lks9SAiLi+72T/OCBtfrboy8T6ZsXWtGHP+puuJxieMU5Wk1i6s8HRozuWYQT8qgkZ/f3d/5Hh6F+3pUJssY7ukZIWmNaaWAZFE96bKKvarcodDBekC8uWKwDSbAO6DyI6P2i65LxwPhefVoaQLwGEYSkzQYkJIiUWrONKtEtW/zMGT4li7bnCzTSzEc5mLY367GV4cr2TUhBP+1MGRKslxLrumk+QEdMFDrCnA6QqagaUccyqxMbjxc7a9b3/PnybuxCi2rs+aCP70lf/MLWDThTyhE2ZWvqbkGX7B1LMeBdznpx2Q0T/akGWZTDG5D9f98I+yhwBz4wSTFXWLMGK/Ob0CCxExWHUBcBMJbzZ8YHyeAYhgI8UIchsIzRN+0kEFMyzLWAj38PZFJKE7we+3X0sWo7pbkUkF18D3p3hCiAa5Bzk2k9wGkVpaMOSAFP54YxNa2OnKsbGFpmzTPXGv2cTmSc4GbcUNNqiT4Ie30VQql1F1clbtCNOW62h2HDHqFHHtKl0r7ykTFnBJNiTHJ0/iYhJhcxPsmFuTCR14NwlMJ8/CMvlSK+0mZJkdS58y25NPhTPfPYJS5n7bMiRel5jrhvudEaqjbfpL1vayT7ZRwGQRfC27fye1DodBZK8u9s5QVmjNadP4u2pg+VAsuOKxp7ZUqQ1QMKc9s89qlgiR38noTNqfVQZ2u9wcRMMyENxK67GzjOeMDiv1POD8VQjReoh+7cQGt46YmHq9cLwmqH5uh0mQZ+25WDoAhJ+yRT8VhkZN6bTjuk5hgMEFsrUalmUcIGHlUqiVvJgB6tCj1qP2w31f2ciYpCFvPg8b+Z+6dyIvys9qbRw8qLVXEhy05rxPpVc3xFmvKWWxfW7quG6qMNMc7NHobxR2tWd2+lajPafVBuZHtIDNHtEEUR6/aKrJc5nxytPIu9s8mqOXTreAIoXymW8tF7PPcOmpTTxHgQ+qiIGNdlkekM2WPagDktCjqYr8UZBkkB3jwXLWCtoNW7mGJl0Dk/XsMDZpw1eg6Zq0urBeCQuhRGpHbC9sNzS3Bkkz7eqTqd+aAJO9c3HaDNOpYwueDgfF14WLYnK3Wm0KB9bIJPQ9oO6PoV9TwCSIRpJwn4z4dLAScRInQdqd/bGYBlaAKS6ynw+sLnf84Vr1PXsaaDnEQNOQEo1jWq9QNTt9WWOqmZo2ddSKCsp4Iq3eG+d1knlSZstEj1HGJwmJ7BThyd02veRBwpSwJ419tFT0G8I2YeImJ8bRpw6UvlVgvgB7yaTbmUyF18/JxyzlIKIy+Mpyb55/upCmwXNkrKpctfTInatmnz2hCK5ba3BIiA8kc/TY9CykUzqJAkDZ1wFhhg04r5hCQiAwrRzkEjNtyT9glI1NV+cWKjsTSxSFo6QH/IDsSSXlwDjPncxRBJnQFK0KH9QNnQ+RpVKrJeGqykipHkEJjVS6jOMyKYC2TsknRgaMwbZaIKlJhvAiDfvzkLvkudISIz2sdvjclDUY8pYn84qbKKRwJQSlT2TafYQ6aRzStOUMLot3ZpcShE88kuFRViPDzKGkF9pFDrMamhhwxm2joyD/w/vcKG2KsebBEgtKSAWQQaKDSp8omiL9zsJKLFDwlueG85diEylHWqIclFIub83n/xjN4PqVfE50OWSHafqZ7lXJhhIg+0gD4Nm5mNgMuxA0Y8Q/+1hD8OhLSECzQS8TFOynJYFnmwnOMFCPKy5R60WlJm7gsaIcBheD9eZIUyZNpLF4ylYQGLgRLvxjtQKeZ626NLYglVYnqdrZO7aVN4fPptDaEdp05HoIBjU/1wVr1KpJ5IY7wJo2NaTTgGxZD8KG3CHfK9cAa7IOWhvemxrDiRbptv1r4OApmU5K5ivDF2knW+sJQEvtq4PnK0wK5Bq+ZxjayALNPj+YkaB7vrI8mcdfTrsjJrsz1pgTNUuwwX/npMW0BtkxX7NViSyxdmnU9YpvnMVJh97fN1AKyuHe/uofUYjcbIIHCxWqvDeZSZj22Vomnr4oSkIgQHwE1DZBg2H+16EIykygrGMGyMvVMRwl5PSp+nGZbE0f0+NAbVGEQDjKdjdEKgj8I8t4sExA+0UvZHWYSThsBpf+YwZqvG9zVR2RsyiRbd9Vxg5FwzMHTc5IH76tWiXxvjw6isqZZCAcBru3UAYrJTcoxg4WmfFyC1PREXG/aKMEABsukd0OzxJWGb5NLSxVCqgCqDHfn+nGlg51ViLNvf6UV6ziM4Y00pYUmOQh6KDC8T88hKZR00l5H1pw4Xb6AsE1Qgfm7HiNSFrQGL+NFD9BOcpBIxeeQq1jNo0FtdEt+2DJzpBN36VbkaqsMVzZ3p7/27du7/8GRYgAvtKp8qtVJYtGGQJlsv+r4B8lglBwiP5RCN7ZjIrrBbwdPhophWxEJxiLreQ5z0pnlsRy1zFR9FwoyEyWKxYY+MwKfWrNHJCWRNTe5iu4n672SkLDEMWJDokBDrx6sTKzZk0NjQcYSQdGbobQkpzWKGGj8nAWTlUX+o+cYfcto5dNkheqHVj47f12WpqlRigGccKIPSAUMGYigagaWHSJHYpRo81j41hLaDvFeUq4t9a/1kzSeBK4ZHAtF4vYWg0xm3Wxu1zEqd1tLtrqEAVu2aDD/uikvTivYaHE4s1mGi5Gihz8MrTbyZ9Jj7MbYOyOsufoslkLKiB9l0XasWWmN+XmlFL7vh+u9EP98/msPH395v6zKyw8hnqwVERQC7DaFZTNTOXhjNnsmggs0IaRp80vNySF/lZYZJg7ohVrl2fLuvTDjOtFMwjTyZOrw4wDqgZ1sNcr4atom2mXQUkJaX/Vl9mS0V1GrRcsxnjwmE4l62wVchXBLDAfwuXnXCSWs4tUjmuoGZzij4wd0IQuObTirurZ2BHS3w+JXWG2LLkBuDl3XIRvzLAlA0LXHlC2MCDaVY+ugBCPw4udxj2Fkq28M5I3KJ5/l6l1XT0devl7KN6D2YMmXQ9yoPcODuPqzdvc071bB+pD6ton+vNz09iobQzY8+SKxykMVVMRZeatZe2DKnWcKV/T9vgZaWbs4sHhyh32lHUTE+lIjRmqFId60PfDG+t+/fXrN249fbiuz5KY7mAxTTcPgIsAQSBQoaDHgCbHIdeIRAEHG3xGWTOuaeuQYgDe/pzII87PU9uaKE1TDMuiA4H1UnmNtBX/cBUttPQc3VZWVVkpKiT70k6GMCOnL7DgGa0B7knNp0YYHnbEfZMyMwznmkfywCjgwlK1Z/BbXVbjfaCWtuvBYJNfZ983hzH7fij7TmoI4y7iK/tJmrnPenSyHJl7Fta1qVnTDFPkKYwQjoPDdbx84VK8+NrFuHZrL67dOox5N4uvPPeXDD4QbMBHX6/HQIWsdmYp5YOm8GdJCU94N4v5PGl0yobp9yITT5R9E14899ZiEYtFF3v7h3G4WjW2vzbPrh8L8/Q5CO0w1P0yCzZTXpby948f2/715cJBHX2ufGbl7BHMzKejiyiEGpbBMe12ldgJ0WXgCaxr/Kg9SxJONCc354Ehq0WoiawauxxM9yqxAFKJMqUWWppSJBEGt/xRb1kABpjEQ192hh5fNvXurUXF3/i+9kl5k0Ih6HqyxhxrlPXt0qYZ/QMxYTYqIUGzzLxbxjkkzEiqqGGdD6p7fVHp8fN2t1weJG6tGxoLMvOUZfs7cgEkzOy56g4uCebqgVPcVYG5tb0Vr75xOf7Vn36XmNrZ4/O4/9icpnx/tSfyLUs50IRBh0CzQ5HLRptIF/oRUEdGRgESfeJVxGofxIt5HN9eoH2mjhr/0OLT4BmNIHYHew1f8naNRSlxjF0YkqGfmRt9Ul32ZLrXhSmM/aHGhZvXr/1Jt7/8zOL41me3t7dpQTIjxAyoblLwC8pMyCfwhHZ+l+vxk9ydJGtXvZITkD2mGPFrCDRQFB4qtiVI7eomF4QWcf/0ORQ/IHlATSsNTK4qEQ2Z/sybyefHqF9gyujY7RSuK1cpn1BtKzIDPOFFXQFIqnFrpRgwEzCFU1Clmjy7nIdRP3oOIICTv59cMZF83DiafiLSw27aTBjRzT48NYYy64PP/rAUVoLJVptcDAQ9Bn3l+FkwbAoMgvJ3NNXCPN+8dDVu3j6If/sTj8ff/Z/8ZMTtW3Fwey+2FrPoV2uaJ7CQmNkwWwOXIiGHGsON2CwIKuwrcftgHTduH9CcnD11LE7sbPkkZ6t5IwGpNn3T636It965GfvrdZw5fTy2chAcXUmD2B5BzyidBYfU/nU99Pur1fDmqh+eP3V8Kw579C0dU9bCnMYDo3SqUo1gNOE7Wp8Cr08LZtNNYCfDrD5VtM9gkppQqo1Cku00zW0Q9quJgWnl+TL5m03V6C5kjtDa0jGIRm3Cj3RJtktizIzQY9FSC9GBLHJCPHuPmS8MeA5Wj8pMG4jAbWAXVGGo9NfBAbbLopQ0E87umG68GoQcBuuu6iCELF4FBJixDdpt0mcSY3msh6Laajwplf5aZNWtI/2BBBZETkAf/ut7BwwcjnU13nv+eJw+fle8/uLLcbB3KxZL3YDochZYBif260wtExc1iSSqCRqOL2I4txurlXLyi0WN5QwJBue5R89GQzBMCYTALOYlLl29qYYNc40AhakGI0jmx218osaCGR7cG0dH1Dob9uq8vFyG/c/cf/f5z87gROHamBBI7qoCFQkA7lltJbF7HAzsrA9FwN1SEl9NP9X9CSmACouSv6DSEpC809fMWihyEKh61GgNn6OGhaDC5yKBTFAchYgqTetKGJCthJRyFbwn67SgAGkcaPrdYnKpFVNyX5WuNXfXLDTO0/KcMnZrdKGmmmgYTXK3Rc3/Ev2QwSU7SeL+ctKjXR2517KhXXbgtnlXs1qzYKyyhZEasZRvLMGe8FJF6ED3kxqHqzV9zZv7ffzRHzwXP/tzH4jzD9wXr//gB3H99m36s+tDTVwhkpqIE31RORlcAEMiYlbp8ACb1GDhISrQBtLkOloCBlI+aAnRMaeNj88WsdjaiXdu3Iq9VR/bc5Qqqxu1MjZKDQsRkWmiHy8LsK61v1qG7lVMRuk6N8vhCQYMJx/E8LzguKzEsLYjtkltrKeDGcZBUV8rNMiQBsv6fW2DfTm7Y7qWpq/gOzXPQZaRGC+1oHFuzAqjsOD5NR6ewsSKW6ANyrzxCegSKIDEg69MMMkyFUBTWAZ2iPGEQ5kVuQma4SP/1Gipp67LaiRLixoW5xhID/0O9dknr4GFj6oDy9GpdsvdhzeFBO1HLSISTDoIMjGJRVOFG8oyUkAKYlpg08mkSaSH16t1bC+349KVvfiTP/xWPPXXfjruf//74o3v/zD2btyKreXCBW1HVLUPQhYppomTo2/ojAEByqwzBZzlxRIW3JvLKMaEwbCKE9sQie24fmMvDvpVbC2XGpfuwW0M9DjqXg82c79+4vAxHNYal5B5A3sWLd/hWKG6n6aSVDysUa+smCt9kURYIwWamtPpYpwi4J5icAE2Qx8rB7bgIJjdhmxbBm2lQ/Nx9WUFq4ueD33VxK9FjlF2UfuoJ4FjbO8FLk2L3pVxy2FzlCz78I4uiCNrvHw2rpsRSmNrKcsJ5qPRczEDjG3bmChBttLF2IzNVG2R2SBShFI5OM/L44zZaK1JiRro8fBVQ2JWci0jkT5ORuiJw8qncUc7awAJqwMOC598WviCh7FcbsebV/biK1/407hyexX3PvFYLLfmsV6vtKTUTI3006ooW/rM7DGmInmYnAp0ypb+FsgS63UcAkbr0fFP6AOECylgaMUVEYlVnNzp4vSxJQ/W7b09WoPMujCjmeQED1zjWii7dDiUeOPtKzd+tce943rooWzCRvSr6HsIhnwwklhwH8NarSc9WxeCNgz4/Eq/w2lgy0ncHz6zZvcXfBa+N7kLbOmD6wd9aI7cUGZVsNwa2CsOisksTMOBXKNRUkxxciCeCChsEbTCZ1ZOgdu6kJzixn2Oawj4J8sLaMNqpTaZHvuE25uDd+C+FBAqQltIOhA2VBk6jTvIMXhW3Ae9I9yDyD4MjnvgtHJQRDFd+71436HkChZOxzC5mZIVBVTOVBE/SzdAxGDr4fazTsgkocDgKWL/YJ+Znjeu78cXf+dfx9W9Ie7/4PtjsYRJds/9OfAS5fX95Q3OTwWsQzE5nRqiZfaR/DBszApBnfuOykvBe5I/CrbPKo5tzeL8yWOxIAS3igNsngM1sgkU9Zhf0H5Ef+CrNeI1yYl9XpZwmAuAjWUeU9Cd5nlpUgs3hHdpYF93TF8R7wU6whiiJQsk7PQucXP8vbXNyoeSmw0d7wZtPCDgH8hdIBsh533x+3WQwRWANWHGDRaDTEGPA6VWrDGs+1jxMHqO13ogF0KNiyVMpIbiWYnfrqLjvzmIpVZWmp1lnrz9NRMHVDwUZF8Dh59D/Q5jhkPG7xUsSI4WExQ4eHoehvaIYPF/NPVUnxbaFl7Jh0i/dXQD/Gq5ekotN503j75Aq4NYzpfx1tX9+MK//OO4se7i/o98KOZbC6IG8FnYItzVBzZ27Ubh44wHSAFRHo7U8MqTmyZJbaPNSXenDYtDtqVfxaKrcfbkTuxuL2J12Mf+ITSeFTifxePjXSWhfibdYQxxSY3UBiSbnBmUwIjL63m0xt7ZpisbTkCgV6qwJX+VMkRcgpqVwg8/Lxv9cg2F4EBweBZci0Fj55J2Vp+Qnqm5Bmt234FWzqFx/pzUV8AQkB9LzWa+LQ+F0RlrRSZ06IuzYMz1YTp8jGgyw+Yphyuy1fT8GhLoxAxTxrCoKhUixdJNoO172CLLRcIh0ppYU3PEqkhQwGStYROmcGOKBgOMVbHpZ6R/S6Fx4SI1dKIHrVuXXHPgftBsx3chtLfjC7/9J3EQW/HgRz8Y2zsoxFdnUHscLrVRdI1rqldADtbN3LEORn6vvttAeG6QF08WI/kFmVNfse3kmWPLOHN8i8fyAJrL7Sx1eIxSwB9j6Up3WLrZhSs39j8Ncy2fDSbW0Tr9MUfJjYhsHq15saTamcXCXDtZWNhIKAuTf6jxlMgghupnxrWTbE2zaaPDNpvEm2GxpEmVADHDnx2/1RQYwqV6r5zPoJSPhiuLAyJjIGFXcaMWj8/poXO8BPFd0AnF1VXAJxqjYgm1uSc/OA8ig08FteALkxBOv9UZO3KHm/BZSQrFomZ1l3Bl2afcAaYBRS5pPi1rr8Z04ljPlcImySDpBYmBCt8R9mAeZd7FsF7Hqd1j8calm/GV3/7j6LeOxf0/+eGY7yxoUtLVyD+VwTIj332V6JSn32x+QGrWhlrYElCokrqYwaQAAVFWmAKFXzuLcye2aCbh0zJfn/64YTvc06zr1l1X3onoXmBE6wHB5HOyJMYdTIyyMPjjRmVKzR34SK7ypuKGeMCTGZY9aJ3g4B4Bh5YQ02fFh9Bpm9+jwFM8MVkl9LzipEQ+n4IYBUIiAbWqX0KRUjpNGwOoN5Muh5uQi9tooEIkRL7HzWsMJ15regCuD6SJn3Hcp3rDSmFoKLUPBklDysgNbMKRcKIMj+anScvK7RGxSommySsFQuOEDNjmz35v5u01a8spUuNlUE3nTh4z+1yN0Vx4GsP6gL97+bXL8fv/4quxWpyIBz76odjd3fawXl2ZWnWC9+ZNTuuAfEykmVOQm6RZ+9q86d/F7udyUVvJqvSrVWx1Jc4cXxIe29tf0deiLAnryQQuKmz3opRXru+tPs0gieXQEi4uORojuwIBlkXugDZA+LW0FDfWfoMGPQNfdH8vyDgHJyt6ZRDp8hk27jLMR8VAKyTAvaECdAc8Y5aYsoU9fUnM3mVCSr4hrQoWFv3CWI6jMhJaC1cQAy1g4IiED9cxEwviuGY5eXJ6WcipFjdaG7ePQKGh0gbGYtLyoFM3/VWdA2XrdJCTkcXeuOQ/5EI6AzGiA6MUixJmG98iSCMLk8ga37izXMSSOXGB6ixZBoiOBEDpYnV4EGdPnYiXX3krvvQvvhiHsYj3PvlEbG1jlqbMWZoVOxX6/swiNR9WvqONmm7WGqcJsQWWC+OSEMR4yznyBwN/ZivQGGJrFhTa3a0Zgw6cfPwOKeD5bBazOXzt+XpWZpdLN3tByQX1fSU1kJCSiwX5vYhsJ+UkE6GleJM9Z+3j4dAQnhWiaPi7LnEZqYgQ8pUI3PidiKpcY5puE8fpGMFd0Sx4bTgOjjNvxGZTQ1JzQnP1zLYRgWC/gqxbUzALYg1bh/lnuiBFQRbxVwqieywQ5xtHXtFSmwJJNhifQ5O7Zb1J2GzDj+VVOCVsq0GOrCJVzDVzHqElA0ZUSXlC21FjgxQmgvoTiWacVuPm3j5z7Ys5qEHKStAHpKaS0MEcHxzsx5lTJ+LFVy5G/xtfib/5P/943P+h98Xr3/rL2L+9Yg8nYZaWWQpFcoDyJc2X9zG6L03lZvyozWWiR2Y05gu17KGJFRsMj7OA0C7msbe3ikMIDfBY4NvmGwgGrXvDUF+5tlc/vbusz6jTC8IyVacitqcSIB6GaFu8aiIQTCObeA6C98EqVkxjot27/QO2VMeHYMZlCrkecJuQaWKGyzVlpBMqDMH/7pNTqwpfZrjIl5FfSaHlbF3VbRFQbBaTatjMgZxE6b4BzExZYdAkQ4G4gw21ogdxkGMwqMc555xpFKeaeGvaONlZECmYedMKmTygD0xChPDZNsHHPbUAXZq2OAf8IuhqTMVOBQHOj4TaSiyNcfq3/ruyRmpFi2wWWUxo7dNAZufdHUj1q8M4e+J4vHLhUnz+v/+D+KW//Vfivg8+HBe+9WLcPoDQwj+SmcijKMhphM/ksyG1izblI2OLcwcy2CL8kt0C5/Htly7F9968HseP7cR218d6VdkhnEgFNh5qt1ZitxzIYYhONEf+Cnj+5XlXXnjw7G7s92tCPmw0QQKHSeceuiZvRDejlELGDDXqil01NNoScZ2rdCFVmFqDJyK1D/vjv9Pc0rIg5+PKW6Pp5MhyjeDyiDsALZ4d/6jRM6uVrCmWtDBXrYbBXDiJL3gDVGxWHnx+d4vMrBr6zcqVyN4D0ro+Kiph4sgoTY8UWV+8AKaUsV6e46COjm4pQAe2lZLoEDNDl9E+FZa/yD5g811Hd7pp1zGJ6ig+ujhkHU8Xi7kLfdk3Nfma+tJM4xKVPNyPMyd340dvXo3f+Y2vxd/6X/x83PvBR+L1b/+AUFM3n8t0EB/VVlNZ2BpIL8gxh/9JU2gNKw9QgkK/sNZYzGaxs7sTz7/0Srxw4ZV48pHz8QCEbu+WeJ74BnNudT2ZVFwH2S311ehqN5S9xWL2yh++8Man7zq5+8zpXTU9lttkrirLC9SkghbYrCj24XKjC25cFktS+afwKDLmQeP1JJh8HhNaQMdE4Ect531lWbgeQnutlNXoy+EBPLcgeRtcHxoO9dPShBh5mabQSl84EqAlYntQJy6YaZT4u1CWMsCECdaAcpfW0M3nqO1xUTWI4xHOIDrb3KemYGGngmW81y6BtJYEQVpFkV0yoUYyCmNsR5eNVeRFwUOx8x3SmjhPZt5zhLhpvXg1mKmIP3vy+G5cuHQrfv9/+Hr8yt9+Ku594uF49fkfEGVotU1OaLjzDhdI6VQbMzVI0eI1Jln6cfi3Lg4P1vHBh8/Ef/Dv/kz889/9buxsz+Pf+9sfjfO7s7h08WYcEB/1oOIWLDlgcqtLEEFmtVvXYbh8MNQXbty4GbcPoI3XYymN07w0ywhyQBlEyXMFZQ8jgTaFSWwoD6dj8zNjVhRQV9CykwztqaN7kVe40RrcymcHDstJ2TlGM39hzU55poeWcYH73zJaB10w5ylkvOk5ZZnKZdpVQgqNzsOE+8fURhKCcCNqWCy81ugFKkVSKSR3hTdjWAdCbohQJTwpg67LS/fo//F//HtW4NrUxHQU6Iy+qvL7U78gMVr5p3D8bx8exA9feTP2bu7F46fncc/pZSzd/JfBw8SxGA+IDgtKYS5fvxXvu+9s/Mr/8qmY3b4Rr3zre7Hu59S0IloYWpv4J3nyERzIR7Luty8ul4HHVdBK38fO8Z24fLOP3/rit2N3ex5/59/6aJw+No9rV/dihQEarHLt5ceaXSS4LHlNvOBiqHF/lPIrXfTPiJQjjak7SL6tblYspuzsok7Uzb1yNQM7AAKhoIum8nHKTbL7PXZIZlvWMBMdMtdkucZQ4UguPJnFmUPhaVJ49Bd9X4lR272XvhJioY40ovnJAqgEn6EiHXpF7nJFNFWSDcjHFoN6DzW9zAAadajpXHJWtC48i1xjdwmS17vBQWC7zdxwWVan74zB6n7zwo6AjCrkJlDX8Uu8eDyluin3ymisHXVPyTMxDvrAP61Wqzh38kT88PUr8fnf+Fr027vx4IffT8QB0FM6HqPCsC/kZAfLZ5xhY1aQZjXdBy9818ViuRX7t9dx7vg8/ld/66diZ+tY/IvPfyfevHoQp07v0ucmP9gpadAZBwsxn9kZHcyu7bru8qwrL6h8B1xNBGkuHYcfOp/RlVgAbQCWCybXsuPP3Dz4l2zmrc2cga2EAI6V57ge3tsx8ANiAWGcz/F70CrVn2sxw5+qlQGNEkINn3zBw+sqCZcazdCjtkPdWGX/hGSa4dr4Dggb7nWJa4O6ie+DkMy6mKOMKWaxjMqfoQVxf/huuE+45+VC2p71d/AI2AYA94v3SJjLfMFEDBvSAUXC9+I7gcTgfXPQSen2RlkUHDsVoBKlEUfMp0obLkvgzoSJseZpThjJzW3xz25qp5RdqncEQWaIa4iF+thLXseKWiOJEoSui/UakNdu/ODC1fid//aPYrV1It77kcdja4HThOyUj6GK0Jo2xX1AUBYLNeBQmhQPriJFnmgKiRvkzmdxsHcYW906fuUTj8Xp0yfiNz//nXjptatx190n4tTxRczrENuzErs7WEhFt2zg5sUEwRslaqV0r9Ru/mkmENx+VM+jTA41L4InUvMAWSk9mfVYtKiJzAyFwiDHXD6hknoKiBGcyFFMt80tfFhSDg2qg8nEhrWW3qqAb8yJqAOhkAwjo+aJJOfAqljPkOOS0PyDfod0MPm3WXnCIFJ+Kd0BN5bOCbFqnw/t7F4TgNnAumOgZQKOmOFmqMGf1n3jO4TCMC6RClbCwHiebZVKZNwVxL5hCh0dYSyqgWyByU6zGscjBzM1NIVN/uA0W5XsAH5V18Wq7+PM6ZPxw7euxef/+38V68WxeO9HniBmukZOulF2Le4ZwVqb4pSihksbJ54Ep/G5iE/bg1O7jBX5AAfxSz/zQDz+yD3xu3/4l/HN770ZJ07sxMnjM3IOZvAJIaTGBMlbTfeu1HWtw+Wo8QKzovTtGY0oACKyoG9k4CgV4eS5fsNpMBZKAvN0PhXo6R14Dl2H2j1jYxLfM4hlY1htLs80fEn3ueLIUZl1+ZeyhHy3sU1mzYxzk17itvV5kphCxj3QZModQaIDBPh+hkpgR78sDkUZv1kYWdrT3CTAXBoEQmiNSQezv/CkGtutChasuLqkqEKFJ1yTxyaBlj13b35CV0qTSjulTVfjWrE8mBqkJKtCkhuGS7Hjh5n5Kf1078TMykJCZWxMLwSktDqIc6dPxUtv3ogv/o9fi/VsK+75wGNBOQRhhpuWDC5DXap5EanbFbZ0Sya9Ue1Zts/S3wV2un87fubxs/GzH7o/vvqNV+LLf/ZqbO0s48SxRSy6OU0sTTHLyhH5+095l3tdGV7pu+7TaiyRMIUGxXFJmbQQiZoaL4NUVtqqZEjWSuYOnbOZEIDQ5vC1zH2h3JuQmcfHN/hu9CvV/if9eU1vxOdF2XYVq/1txT0uYWciwOR1NcJq2UUqBlYeeD4YBd/XoiwIO5c68FwINj72MA8GVILk8HuNNFKXcuIOnmOLigZaF2pUHeaRR5vt9m3yMwUqPo6cTa1hCrVWO7NOOpm2UANI1RJnlD4k5TAhXBWSemiGyTZSl4KsFCyJwoL/69cHcfrUyXjpwtX40m99PVZlEfc/8UgsFmLv0Hd1gNDCl0wVE0EQ7JKE1kyJ8sgx9eemEVzoWezvH8T77j8dH//Jh+JbP3grfusPX2LW4OzJhYeyyScVAuHyc54VFKSUyxH1BSvSSVJF02E4GNgs6iyLpjDAbJo0nckLYaqeL8t2nO4P5IHCajCc5dGOFVzdjAZu6p7mx2bH8JzS6AnaLj0RJioIjoEThAMCyX6+3hd2pbGvzdvy/AckBCYFjznzwMlnK0orN/cHVsWS+7664w0JPVxD01bJU9BAEJHA9e95yvHkDFcV3Vo3pODY5NopmGgniwf/dNROn9HNbLlIAshRMsOafp7ARBlk6NTTSlcXRDKZ5eV7WR8exMmTx+Olt27E7/7Wn8XNYR73Pv5wLJdIIapEhiLuRhx27XSIDP8lzTa/XkcihcrNeglazmN1sI6H33M8/sbPvS/eunoQ/91XfxjXV+s4d2YXxPMyn83LHFky1oXl3AOqmr2ulFdqKZ+m1YDeJRoFuEccVMI2PkMNG7YLofcKKhIs6fWm1fFUbaZh5YIRV+byCT5U4AuBsLCaL0AwgHGDthrvV3CKW9D1kGDggGJrNrkMciuoZdGliX44T7qrMnRFtRAaG2BggDRnKUAJrMFZUFMlIDiGYu2Xq4SbE3DYmdA4rzbGLffNtSW2LFShB0Gcj5Jp2fTKqTjTgObP6Q0kU8iROM2JhjYkLVbUZPs1GQtAiN11OvFeuhoWHi2oZxqY1QN1dLg6jJ3dbfJpv/z5b8aNPuL+JyC0s+ghtG6+oQBRDl7ifOnIJtRF7mZDO9xkrUWd8jFXh0PcfWor/ubPPRa1W5Z//uUX5y9eurV76vTuieWynOhK2Z2V2bx0OWuFpx6NYS5HHV7gcUz8DrVXNNkYGtyOpjR/q/dSDl6JER1s+fsekOFkCJtN5ClM14EzB4Rfyj3z2ACIijuU8/NMLrSARAmWPLSE2nCwwJxSlS1F1UOgG6zDc6FmFkQlPCCZARGQCWhGghU2/QuU6ZtuaCVBPoI7JDJbzj1TkKaAStBZOp52ZxlH8Bi4h4KMMGEWeBYTPzY/6g3IBsZS2TIbqSK1QPYn10PcPnTbRJ56q3a7HjoK5llmhMeTbaCfe6siN56Tvide+gbKbX7/ubjeFyYXtpaF5R4UfEdCcpFz9lUOZ8s5sGPQx41qPQVyagw2bBaHfYmTO/PyyZ95aOveu8/c+/t/8tJH/w//9Vc/vlzOP7673X10Niv3zgpIXh6hV4AZ1L2hry8OQ3wKC0S8kwpIy8+NZA7dVbtpDgy1qGOga6WocRMDV9Eeu3lb6ORJqXOjfNDsJiNXgcC9/C5rX01BFI9VsUieW91bCYxpwO5z5ALXP/ufqWZLo5qEXCjyk7WGBRCPVXslPiuugBSfho1QaZmy5XyihJS0MXxOjDGhImys7+SINK7a2CuhwdiSj0AqWU/srAkoL2Y81dFpMqf8TI509RncKgSrLOZx5fZhXLm1cgMFgc1SgBLyFgDllzU6X7qkwmwZjLGZHIR2K956B5r2z+NmX0mY2dqZqxbKh0GXM97LAMJ+eD4WCS9mCuVhcVJgFJmurNZ1ayuG+37m8bs//sQjd3/tpx48/dvP/M7zv3359uprXRcfLxHvLaWitBHiisO2LrVeHNb1G/vr4TNspsaFRykKNlRzqOYsnbEmTKuQ/VaZItWAD5FJEHRlu3bxC3j/IIvYRSAyA7cO/cogI/Kr2X3Qk434XEoJCUVgupnZOKV8NcZJUBR5vjxsJscwaSFojpE9+bNyH0kn5HAQ9xZwqTZgO9bhUVKtr0RktLCbosimCqqgFTgiGaHbI9hIzZVxfcqBIg7ntH1kOGXatEsyZKwdLWbKfk18wByaQM7mENvzrTh74ljA17t0Yz/euXUgAgaHVghSkefTQqUNbJbm27dC5TPJXPX9KnaPbcXFK3vxxd97Lq7287j/yffH9jZG/6ANkXDazE/YJ7DQjoHjCONJ7chQuOGcfMRZLbMzQy0fXXblnz3ynhPxxAPn4+Gzx+M3v/5i/D+/+N1/FmX4+VmJB0rUE6UOBDBqRXVt/2bp+2/jAbnpINiA4MKD7zr+5HU7TlDywBCcGdZ0kajUhNlyn+z+KJB1TwT6r/IWOceK/bWAZSLzNBKotcqtUadcKPrV+hnZPUJhzoDhs6waYAMN+bscRCcuCwMm0kcHeOiIX9Aso2WSJVMEMoRNyKUxFOc5Yl0syLEYZvhuuWiY45uWGgdJ0KSbLxO98/+Q9JDMJAtTMy/Ob49Av3STXN7MqMAIaP7S7rFF3HXuRMwX83jznf24dHMV0SFnMXaSSXdZLCtVF2SwlUpSilKmRhktNJtYx87ONoX2S7/7p3Gtj3jgIx+I7Z0lq2al6nWnqm8SSXmNQroeNflKcMgoqOcCgwmy2lumD/SiExHdf4dn310u4r137cSj956M973neLz31E78v7/0/V/v+/UvRww/3ZV6f9ThhChSw37U+tLB/sH/ml7oSqMxGRiS0TR22EmhRCWpqgRKDEs9q8jfhhJl6BSu4r5pl6U1RdLGYdDUbQVHFlqPgEfiQwFWztyS1VQfBPEVuOfmfiBgElip0hcR6oXBcp04uAffpsngtMrmJwsic1AF39OkFTYeoX4UWiGPUE2/9FwOVMnHzYSGtDxruQoqcoklS1Cghvk+T0yhyTADiifDE3kkDIkUtJiblbDszLGYM/138thunD93OmJ7Hq9dvhUXrh1QtZOP6cyNqk9dopGJi9aQNw20hdUxAx+67+M4hPadvfji//dP4up+H/d/8LHYWs5VlmP/WNrD1sARLftjpJuQngOF10UaqtIc6jDcrtH/AwpRiVgul3H+1A672Rw/toy7TmzFP//6jz578/DgS0MdfmXWzX5qsejuWSxms8WsXF4syl/Uvv+PiEXymT2emkmBdMMkdmsKqEyzemF5/BUELQdUsMTEB56tMrM0Rg0ptC9KiQryxp6aGQbgzWiCEi+ay4UonZxgMOqIIbst0UyjPxnFE8qgp0vOrl1yKSz6LsJjWymWsgzyX3lFMZJYQmRfSCXguoJalSqlTOFmow012AM8KtgT6yCGT8cu0wCMOUYcZ0omiH4Eh4U5KLNryMjOnZcnkssfTx7fjm30hd3ajm6xFSdOHItTp0/EQZnHd169En/xypVYGeeDTyotm22Q0lWwj+uR6XI5ZDLl/iarrI8TO9txGdW4ENpb63jkQ4/FseWMjTxy1lQiBowwDfwDm0RGjVuczCpCMq6RF0P6et/XH5rKys9vz0ucP7YdD53bpfCigPGr3307ru33zwxRvzzvuk8s57P7trbm8+Vivp7P0IdT2kvFVHK3MOWP+Cx9VDBKHXpyLLy6RTJGsa9N4N/RvHx/IQPsxkJYSRqL6VDMhbW/SstRMRbUwQDJMYltqhCRyR4y3VaeBp7dWjSbTPMs1GWGTTd64O36XtWVSQyyIAbCy2xZjlYixotnlrbEZzOok+8rnxnijZQQJh8aH4kB7oH7FitLB5cBQsqOe8i9Z+FajTkzNR6LzoG+Oc1Q0Qt9iSZEfpUSZ8+eiLPnz8Tx0ycidnbjVt/FQaA3wWF888XL8e2Xr7LQjy3I/cAJmieRJSO4hhJYsGhqoKLdwgAsfHQyfOf6QfzOb38jLt5YxUMfejS2tzsTZkQSUV9ZlLmAqyuyRsaWWDz9bDBFgCaj/ojhpRrD36GdNRQFgsddp7bjkXuOxYN3H4tzJ3biW69djQvX9+La/upzNcrPz7ruodms3F9L+SfsWsgqAvvqDm4TXlMwq4PDBhRESjzN2124sbGEgUjMVj5fefgRjEcBK4na2EO4CdwbaTEGSQT6IWcezsb9hx9q7Qs1m9wF9zaji+YMJTNRbpPEF54Jvi35DepWI4DC6DxJQAoY+TlzDMShcJCWQS8TTu7YY+uh2NCNW+DeMRoD/IaKA7TXQa24Dx+F0blmTv9jg1ydPHhK6ElKVIGzS639Mn+cuK7Li1GjdObs8fjpjz4Wx04cjz/9/qV4/vUb6gbd+LfWEoZ6ZJYTrFCzZOXWjd0lYQcl5HWIne1l3Li9ji9/4bm4fPMw3vfhx1lWTpwWbTy9KUoygB2UfpfJFrSg0oD4Xvi76PRQalyMfvjjiP6TpdZPZzSH+q/zu1vx4Nlj8eD544DA4ruvXYuvfu/tuHjj9q+vh/hEF7MPMFpHIgWjDjLvzzKVgSlJQeZwccbRn4SzslqYsZasnqyfMSfDf7knhOdg4ilIGmaBCTIMcEk8UtCmRhhyP3r4oNhPkk0ys2lllFlvSqAOEFECejX2ZXPyo3Qtz7NGmaoBHW0UuCSGpogFmyAkTS+/MrkR9tg0bJnBKU2RSERkzklrdyRBI8cN9Yu2oIY98KVzDjTLSFr1+QKgtfEooTD8mfQAaSv/B7YUfgGg+QPve2/84s9/KI6dPRlf//7F+N6Fm+z1CmJJmvmsdGgJBmtUal5r1dSFRCsyKzcMhNPeuXEYX/i9v4iLt9bx2E9/II7vInsFbqgmcfMQOJfNhIf5CKrtEgaq+GGI/dWqrno0Ui1vdqV8c4jh96IOf7NE/Y+JB3YRx5ddnDuxiAfuPhEPnT0W509ux3OvXgM68l8crNZPNRiJxBMJH92tYU5zpwJAFfQZKGrrhw8gWBKGkz6omG9pDNQd2Wx8w1BTvofCMafSs8Mhr8nMAAc58+rpgLq6glW3HmoiB43qi6UwrIRwAMjW8KRvjZ3aNa3bo1FNXCH262QUizWNOGk9jLM25MPwFfzXOWQTbQBs/Yi8wEdBqhFfivcwKsEQMQQDWED5S6nElYDx1BceDwiyhTQzZKkB/ULVwGK2iI984OH45b/6U7F76lR8+TsX4/kLN0gLRLdDuRmO3BOCaj6r8dsp3mWTkckL1KbtbG/F5Zur+Py//LN46/LNeN9PfyBOHduK1f5e0548bg7gRLrOvxv2AgmZTYuHOFijaHtY1VpvRInXoivP9RFfp4dApdaxw/e53WU8cP543Hdmlz7u869fi7dv7v89CJGqBIBVqnsAi0U5tl6FmhRFdwhUGhYVuDmoQxoaj82mda4AYaNis5xkjHA9TcXmEjl4ySEaREXoU8g7JGyJ7yGoMplQzrQ6FNSae8/+YE4zc0QApMCtn0hxQFBId0tBRraCJ8JB9MVsPbgJPFiqOxGxxUE1cTM8oCyCuAdYI7VeMsrmLBhq7twvdO56Is0tpcNgb9r19yBG0Gdg/k4+Gesm1O2EWrH1dfVWmNiMz87AeipdfPCx++J/+ksfi1PnTsdXvnMhvvXKVUb+UMbJPGIA6ENAQo6S2z7tljafez62bCf7N+3uLOPa7SF+71/+67jw1s145Gc/FKdP7sZ6b1++lOPb9vlJqlaXFqiODotzFM9JunFr6LdzrZT4QYn4FLmkPGV9LOddHNuZxdkTO/GeM7tx+vgyXrm8F69f2Y8rq0Nm/dBNjkPh/LFs/8M5tbRUiOjdAtNBEgJjBjOcA2I7TQ2XQz9EvNYUGkFZGSQSpvfe8JkMqeFixFWdV2tgfQa7FBpzRApwUphodIQxJEYej5hkbDKY0BmENPkTdN9w+EA9pEmxYkEFsGRDiQkH2pzMTPOnX8ot9pA+jGYSOYfewYqNw7CNc55QuAHM26JGmJpYtThrtlnEbzCj2qW/NI2STiUEXChnNtaKArQVu1tbxEDZ3XrdxxOP3hP/s1/+uThz993xh395MZ577QrrviAg1JzTKgKaDZucZp+kFpMwo/y1jeHQx/bWIq7vRfz+734j3njjnXj4pz8QJ0/vxupwXwEmc+I+B2kGfM2MehGYbWOuASPv1uQBKvftGvVPo9SnudAEJTXH6vh2ifPHF/Hes8fi2PYyXnvnZnzr5Svx/ddvxBvX9uLG7cM4hEkEF9bkdw2gMVRovgDbdjqiZmkjfT0nHXiAAOSrMg+CBK4oyThU3uaSkvqXewMhF2cWF+P4UWLmLhy0a0x3iW6f5GfWQ1jcX4IZMGlRBlJu0qH5XCbM2C9NCM3NwUaXAVqTZ7Jjd6B0Y9hBhuvvyhX6bkonq4y8i7UbTXdgcs8I8YDqZVIEsz2LWBSVP7PUQscp+sEZJeJEmgFKu0oWUGo/l82wmbDLG7B27vOKkpcnHrk7Hn34rljPd+LPXrpGyAtqFWUeqU0lTPIr03d1zs6IWr5DQq6IFFoR7sEyru/X+MLvfDPefPNaPPKRn4gTx7divY/7dxWEeUIUeGPLVrJWwO41lgVYxLe7g1LjQony9RLd0/SDSexBecksdrYXcfb4Vrz39Hac3N6K23tDvHH1dvzwrZvx9g0MBgERxbN1sUk0aFioJLvj+WeamUXugWfeUtak5VTjpTGbLRPIX5vJxb6zaTByL5LcKu5q83lbeb+mgitQc28vtp5yTRdlwnqZn8kJ55A/9Z5htYB79PqItWeQVhMzjC8eWvjwboBH/9lZSvMquPfM4KFTOoLUOZ53rtJtZn2SjKDsAwMDLIzpnAtMJwGDCq4BC/TkdBN26lENYBPqhnBKq8ncOVTnCz4VYDM0x91eLuL4yZPx/Gs3489+dIUg+hLuR0vLJoxm1kEjBeRrjPIyk0a/cBhia2sRVw+G+MLnvxkX3roRjz35WJw6Not+f1+RtUH0hIAyeSHge8yG8bgkDiap2I8SF2qpX48oT5OlZMIJNM72smN3xMfeezI+8uipePSe4+wgwz61VHSqgeIgDPuJ+AUxb6cwNfBNETgYWcp0KVlPGaHvO7ZcklOYbeB9+ihw5rzqYe13KUGQmizVgdoLIbhSGkwl42aQsRN4zh0QJMZJisRjs3u5e69h8o19cx0Op2jZ/l7mn+U+SRw3uiDCENWOuBRMaCm2gs8913RJ+RdE0uxEi34mUI4QC2flyoZxUbMsYqWuUhSQNh5JqUOuDUgf2XMrIx1mZMYGGeAAnD+9FXfffSKef+16/MkPr7B14wJ1XG4JLxPu2DI1h215BlEmoMjFzoG+qMvaWsSVvT5+5/N/ES+/dTse+sjjceLEMob9Q7k+6dM213hMQEtcMp1pmE3uCvTWftTuQkR8vdR4WjwJsZrgz211XZzZncdDZ0/G+997Mn7iPcepSW8f7ruDodIF5KNysTS7jNkgVvLBdYAGhWJysJYpTK43wS6zzgQ3KqNpRNmuAz5Lf9EQmtw8+QB0H6y1OUBPxk3Ru6N9J+FblSvXgyQbCKI0q4pWx0nhPFSmobJampNy4AbQzLpRsS2FyeBqycRReyapKy2cCZcc8dtRS5JsLlPFOaM+QYRT0H+Mnr0KxuBn5vgavtXdlrE+HGWE+ntuRPbW0nFXgZk1uMslVNaCPPo67j2zE/eePxnff+1W/OmPrsa6APJSRMnIUaSHFlkLHRiTDzxciTs6NSiPYojl1iJuHkR8+SvPxytv3IyHP/pEnDwN9wCaFq2CJv5sS2YI6hp7zwpcSseH+9rFfnRxIUp8vSv1U4JmkMXiUCz694gJTm3N4v6zO3Hu5DKu31zFhSu34sqNPTXphUCZlURN5z4EMPcghVDTM96yT9rK762NuJPAebOakQQB5Tms3ZAS15ANsdRU6jIQCWCMg+4yhHtNB4ewWVmJgqnUKREFamrhotgSN6GntVDiSaPl84DY0REURjfASRKuFfpzKcOqQygYThN35UtnPbzLu1jyL+ICTkuFz2rCr/hFfNCVgWWqfp9ywCiEW9iyXRoZXejE/9CpI0KWJIB8CLosRJNJhMD/YXIiXATAQu+56xiRgz/5weVYs8RZEJOAaGmWDIxSaWek35z95tu6T95QY2drFjcPI37/y8/Hjy7ciEd++sNx8uyxWO/tqaTZvii3x+QZXb9BHgIrpq4Kz2HZL1EuRCl/VEr8rVLi/yqxhluiBiL4EFyfe07txsljy7h07SBevHgj3r52wD4INF5GAzQZRlCVABm3yKQSkB+qzLHII6ToMTc6dnxU9kqHWfiyem0N1DCGuBh1o95LWSoKFnnE4BDYDWDAKY4CbYcJM6Qj8n7ZVFNMLFAKLXTyALNjjdolyRtxnRg+jf6cpp1qiEIGdJrXQWHNJnd4drfz7NbE4hSFL+Sw8DLgVhFuIXKQBWZAEnQahXzpd4CtONmQ0Z2G5/KIzlZkgQlXnlTLutQ7+xbQ2WZp0dA07Tdeuhxf+8FlVmVCwbtZH9/n5Mk0sFfU30J+K+KUbB74Ibbms9g7LPH5LzwXf/nDi/Hoz34kTt11Ig5v36Ifr+DOMJnUXSPo5KFQy3P5bXxcHQ5ErLdKxKWIcotBkXPsqGIgBNpF7C5m8d4zx+Oxe07FXSd34/rhOt65Ds6wG68RC5cfKSOuxAuVEaN/vEPTsLn82AiXa4u0LieG2owpTk8ORJM1CpuejbRaAkBq5anrwoohkyBlwoCUvxNPWuYWXRDlZ7NtvN0PZRKFL/MZmIpW8EYfNz0SypQRhYxJMDdNLWCkldnCU/62rinLIqHvYOGVsoPfxWZgOdqGmhG152jrjupG9MnCKZb00Nswe549b7uIFYgca0Zy8nkAhaQ/41y64CjdNKEua1tuAJXREPee3eWignuAB3zqsfOcoqKmudnZcIJI2AFtfIDJi9+beF/01LT7hzV+70vPkcvxgY/9VLz4Z8/F1beuxHJ3lydfLKTU5OpwSC1o/5m+Ks0q5LZulVLvKqU8GlE+3NfuP+EvkDnEdBgC7XKP4H7sbA2xmO/E8WNb8dbVvbh844DFjud2t2KGRhSTpAsDK/uWWOQBRBa28JQSUPihmWEEHJx+hWCu61xl2MrSx3ym7trJhJIw6YAK/UVxpziyGvmuCgSt8lzEfVhj1z4lKYl+NOsCc6KiqoDZkM96Q2GUEQQKfKIJWTpuv5mBLtSrujDq9lSBS/hvzmneYAshlIIaXKt9OIi9hlUQsQN8ZArN2Qk9BL6sY4MILIbq1jFuZcVuJPg7RvuQc8CaI7d9N4CUEIwiRAUd2hx1gX7g/DFq7z9/6Spr9Z96/Hx0dc1ImwSYSdRl0fHyJudgfEvig3S/ykAa4v5BjS9+8c/5JgjtS3/2XFx543LMIbScttLSYeoL5lIQ3DCbCQ4MTdBv/r4S5ef6Wj8nwTZmS0XFNI5AbyoD9J2dUTkA4wVFEe2QLl7fC2SQz56cxdYM/RDonSv3Tka/zCVJ1mlu2yHNBnhqfQmly5ZBneYEkGYA3UHRtPaS9++pPbpPoSCYYiNER4cBMJSegeQcW0vNrcuAGlUKjqytoMTCUtDMkiC3i9KwP/uoklzz1FKkM4DT53PmrCp65bpw5BROD2tvQGyZ9bGm6ZcTjZTnnNGb8r5KuEDbqngNp1otHJHSVBfqg0OUZzhl52FojZtqQTBjTuaImS0XQyaeyEBsK6I7Hc+9fCUO1318/PG7Yj4f4nAtQkyjHG7gtM0faLiwvLA00yIj72zN4+BwiK986Rv8+BM/85Honvt2XH79nZhtb4mbTxxHQMraJpCWQ9+NxN1dXdf9XKnxOfYJwAo6ZcmZrumSzDCpZq6oH3eDxhz9ELuLEned3onDw4i3b92MG3tbcex4ifNbaKyM3liKvhEHKJuoPDstXu0VmBrJQPqbyQYKqO6FBX/0U+UkixYqyk1CSXmYCYhpAnL0g7+bg94MWxqTRmBd6pwpXDFUVQeWDCxlJu2TM8onJ5BtsHD/TP2qSa2ex8/lKIj7SqOL80G3wZxeWmD2HMaJZ7gXw+yQMwnmNiTUDAh64E2hHp6jFtck9hKmYEYGXywOI+58WTFS5zAODzEITREl4whn5+RnOsJn9CkMM089fEnl9+WY33tqETGcju++epWK+Kn3n4/lDHxWjfxNRSv3dfxfJQIm2ra5tUn1g6ZdcsL3l770jTg8PIwPf/QDsVj8IN5++e2IrS0iE9BqJPCAWOx6pkFRxk4M8WilsDo2Y+Ne9T1FpzhxXuE7emvdTE31ehKi4/Muzp/ejv7KOl67civiVsTeie2478wOtTCsVcLY9EOxVghySfl02ydCjzIpcN2EnzriZosomVTsE3ip5gG13D9uZUWOkxQBuQnJgyVkpXtQR3Fce6xLIwXQvjSF1SX9rH5fSwmJQaD8Eg6TOrqrRowQPzNrguh4eXd5UUW28FhOjkR17hwYH67GAb0LOtPydAR1YQKJMhQQTPT2wZeuY0DdOah7BIUN9giI5InbZw8px5f2ufg3mnP9A70rNgpD92tEoeq/j3ZDHAqHG17XuPf0Ds3b9y5c4SF56on3xNYyYn0A0zeOn0/agaMhvyzETmGlPyv/qI+dxSz2VjW+/AffisPDGj/7809EWSzjrR+8HmVL07upKTh9UXc9DLAvcTaiPiGsOokzAjKJVdOsO1/OWiwRVDg0jtRKNWQD2ej41jyG0zv8juu3DuPyrXUMZT/uPrkTJ7aHWBA31eGk8kA2kP6NpmWzWQbVmtaUtV2EBHUjMgpwB1AWb4aYz0xaHhWh6rDh8mwVz+RG0sGdcaO/id/h3+ViqGQHgZH/7mk09N0lqgys2nRwZtSyK7c/2wJe8CNySo7cPLkvqraghmXEu4BwEPhi7pbzmlgmIxgEMwHIOcCpIQyXxBe1ZFdNpAI4NrEOtaskwxDeOmlKTnVyHd2IApmtBYIR5JPFNWhKGEOR2YVjFfecWUY/nIrvv36VZuLnn3gPydRAJ8jZtc+aOlZ/2j/2EdEmZ7CmDYCBXGLSeJT42tefZ7bnZz7xAW746y+8Et32DlsVwSXI8mk0JESleQzxjHAuMDGMLmhHtan+4o2Wq74xCA4JJWhiV2schwtwcs7s3KVrt+LytX0eIJDFT+12nI+LroPQUEoKCITHbNjsH5djqMYaPAVm6Q8L21L9mnBdT5JJcqqcBR5AZuK0gE4C2MVpaXc1r2baKA8EB3iLaCOfRKn+nKmAxAH5Vw66uE4tgdDgJE5E1PRzFQ0owSIXZ06znqYAlDMTZXm60BCcWBiEeMG+VsxikKs4xOxQfAI26lqLZoiJeGrr2MXeofwcMbumxBadWtESUQc2i90t9frHv685jVcr5qp8klHuObMdw3AqvvfGda7HJ95/d2wtiiZ8A/tyMJESb6aVZdQwCU3O6D6k+O4sZ2wO97U/+g4Dro/99SejLLq48K2XYgVNCwFTH0+CO2WI47RiHMjmoj36X5h3IHeAZR3sfJj5NGgx3SdnytqRZ9vM+RDLvsSxOovD3Z3YW0VcurEX++sa+6utOLs7xHHUzc2ZUVcTtVwm1z1JMGVu+bTmnUjJScDVD0EsihlquaCrYhZraDz6lO6LRs0sl63BaE4J05NmQbX9UCo9PS+DO6ZV7ZDxPpFFgT8trc37Y8slWyfqFWo5z/qCK4FqCJDbZaXEKUALUpglRoUqRCTfcS1AWa0qUaSmsgw0RMMNMKMLkz8XMZn+yAyjJD0qHtHsHBGiomJ7ksyYcYiEc+/sc4q+oyCOYD0p6Iu4ub8iX4FrBSa9+ryx5+ldp5fRdafih29f57194vG7YmfZxWqlshsrhQbINPeAuKi1n9+UpgxhNIR0OYepWsbXvv5d1nw99def5ASZV577QawXS2b5+p6oYT+UelMseJh6ISuWTwLvLBfnF4EV5XJlakUlSkA1TML0YoHdn8UOgf4Sq+UsDo8vA/WU79y8GbcP13FzdxH3nYG2RccLBTbUPXQAMYBZ7S+JtYqYTPeMcpr9cj2BMANCrCl2ZwVLyIoFNjMyBAflBavnBnYUInEAlAVTYCV5sjXmWVT1L4fjoTwbcYDr0VB1oWyXeBLEs5UykZNIeqQOFccNSILtFgDvh4ZlQOVmDYzY7avAPWDEi6AMphraFakFbERPRxvgNJQu8D61khFvUh0EoU0kzKo6MFzGfYIpFMrHODBHz3fBnqxwIW7kJJdsfe6+//NYs1v2fH4mXrp0PUq5GJ/4ibtRnKuFV9FQgqjyAhJXdVIoAf/M4SiSVZ//7QUo17P44z/+fvSHh/ELv/LTnJf7yje+G+s5ZnkBk+xXXcQbfa2fntXuGVlauAVyiWg8GZAigyfuqDZSPiYrYxeuUuV8BkE/84WiZAXaC42qjZ5lPzdvHxApeeD8TpzYWdCyQM5pCdGIwsGUfFaPu2dAK1yUQRljP/nE2N70BJhxJJwJPxF11iobRymPuM/yl3ljhCgVN6gNqLKfqtQwOiBsTcw5Ql2iqqIKlhxqj12Sh+oCAFpXwZVMT5O95ooErJkx+DniKIQQuIarNjSEdjZXrRdG69CfF2hNsgaIXhywO4sF4845fVhoaFxDeRrcbKFZxSYQHmJZi9sH0SorkKC55eRpNYIAIXp3CRZZH/sw925ghvtezABHHcapXRCsT8UP37gai3KZOC2oiUgT29gIVDf7J4U2M8VyCmiUJiZTI4vh09bYjj/7sx/S4vzCL/9kPPiRx+JHf/GD6OfEs9aroX+n1HhB3QclGEgakoZCs+sgkhh2bobK5YlRsvOOUATgz6JKlNjiDwuXIkmA0aj51u1VvHVrRRb5e07uxJljszi9lPaW3fZhMNanngQiuDD543m+hBnJjcUsL2UkpUTkW2oxJH0DTIXNhtZS0XzrWpCgvjF4fJrcAPqd8pNxGNjGONscCXRpldo8vDxYJnv6+9BYDloBS0fFTciOSkG0Qs4g5fAxl/vh1MFEEiwTQQMILQsQEcH3qBJAvyf9np8/FOmDNej1UK1ykq1Dn9XB0QQopsByAJ3qyXhwao0taCBqD+XSWacO1wHVC8zVDrG7LHHuzPH47oWbXOa/8vjdsZyjaQYWQMFkpmtTULk4DsmyBJya1tGqmFN9bKN1+bHd+PPnXuLmfeJvfiQe6Id45VsvxXqxXbsy26u1f7Gr5VNR4nM5EpPTXewYCxJSEwtqs/R5aVGsoSzwFBUL+haEcCl+B4QabsmN5RBXbt5mCRAgqPVwLLoTfRxDZYRLUCgg9PVUJZsacoZ5th1aOinxwEVH2tCkb2YeScSWFcgDRrohBJ1QmTkJNuCakwCXz+VVsLLU3LAuOR8j/9RsBJJdYLHpFopr4nOgFDEUHrkTIpZrgg6UvNoqwU+eAxGgT+I+MzkPgtPhmWVRSUwrmuOJhps+uF0i7sWPsQAOqO4qjAadXWunvs1CUPSefa8giO4Z5uyLkhEwlTvLeRyApY85A7b0ylOX2Lt9GLtbXdxzF6iJN9jz4BPvP88W83APktzcIATn91uU3dCDjIilX7A10LQLwB07u/Hn33qVWvETv/iBePD96/jR916Pstxal667OAz1TyLQAK58DgcBVbw5ehLhOwMTWCAWGgrYUfcTk1xypm8W2gEJiIitmMXJLa09EAjAfvMZEholbu7vx5vUW8s4f6KLY8uIpbnIPJAmDLHtFoJkwIQMghxwuTGK87kOGk0wsY+q5nSO6HMfITQOWtmXS5XhrUuMW5go4EsLYlK3ehjAD03h9QG2xLJu0L6rXBMVYTLjSEccLDjOfcPpQqm3Ijk9sSNd+5vKqIFPIDyNPqyHVhBpo7YAh0BCzKnP7j5NdY4Tb2abAh/9hRxS9yiAcMz7IQ7YSkhkGSzGMktaMGQPZs5FTtCyOInrw1Xcf/cJuhEvvHaF5vXj7z8fu8uIg0NnxByNUreYw5wQzshSsfja5xVsC/cA2mAr/uLbr3Fuwy/84hPxUJT40fcu1G65PChdvRB1+MMyi09GBS5bnuG5IvaKBm3yLzHcwqPVeDrU/MLuEVOZyDYiA2aaXQeh7eLEtqzK1gwHaCu25ou4crPE9ZuH8eY767h1uIj7T2/HiS3Ag3aBKhwHtVzPuQuk/QFWora1YgBDj7gUYhBYUysnBozmlgidEhnHjmqmXjn8WUC0PHfPPCCbDIUB7kbDP5PcDZ/WFEg6Du73oKSBU9ssPsw5DE7XkzlWYs7onySXGku0I4cVWi/E+HFHEabHQNb2gyjMV8kEzX86ZQ5qNK4T+WeRiuFDibCjhrj4QJt1QFWvSlVoEbganPqseJ/mBb4v/FOQM0iaGSrnD4hko4K8R85vR12fjL98/TqF/eMfuiuOLdBfVgEhtYvJK+Jf5jeYQJJlMl50AQoKxDCQru7sxPPfe4vuxMc/8f54uHbxo++9UmdbOwezUt7s63AtorxSov7NmJWnao1/TE3qgs2EhDiyMptaMC0k+AZmnbJDYF/UTSj4bezLrIvDuSoZjvUlTm0fi0vz23Hh2q24efmAM8LuPbUdp3cXsURpNBhuSU+0VWGVb4KmXFcFemrbiSDLQRIb04kog4k6bGCnHIGsrQWTwTkjeUf51uBMIzPak4uQf6cVpwPrYNtZQbLkOKreurKV7uNmETfpIEB7w1Wci9fax2wuhg9NLwFq5bCVJUGlpb4MJgYcIEAeSAOuOSGwZ+oWX4rMDYRegWUf1aMwSWeAZLNtvBjp7I7HqFO2mHNqlx3vgaCEckwkwwCHFaHbl7G6pHuAL+5rPHTXDqPV771xlaHgX/3APXFiOSO3QWVATlJT5eZCGwpTct19I/RvikFUkZqa9tvff5Oi/olPfjAeXc7iR99+qfbL7VU3W6z7fr0XXbkxQmjQpoB2MkVtn4as/UHMe1Z6IKMo9r6yYzLfHIFE9AW+JzrXRGxBSLZqnNo6FtvbczZ6vnjtMG6v+rj7xG7cfXIZJ5a9CzqBWyKNa83pphqwFAyy2MfKASCZXSjZUV2cXD6bfCcDSB4E+kFfAHeOgEmWRFk1IUNUXJw4o1GumnOh51E/CLfeVHmIi2B7Bloej23cTG2zeEwo/Aj2YVbxYPATmYWdxQJ4HbIKMBOMNjXZWk3coN4xREGjylWZ2Ulw0SEwb4rQhMt6Ieg8mTKzjbHlXq1JNMatAX3AlGIIMuiHWmTddUb/ynw4S+OEACGjYR0PnN+lWP7lG1djqG/GJz9wT5yEH4xIxSUxGQsrqyNXQAmwEceldbJKpk/b49B0UbYX8Z3vv8mqil/8xQ/Go0+WePH5F2M936rz2Xy17vtrpdQXu6FgFNIzeHalTgEXKZXNen4WKpmkzZw6SwcZsKmNk/x44blOSABbXwB9Uer1PdQBJQ6GiCvX9wPcZpJfTm7HbA7oC4IC3qoEDNaK2Ku1Gdv75/h5gv+uGWNPWxPAKWAi3bAnrUSQXh3WYA7tDCKUaYfEZ5nblcvjXuxKsIqXKYa2aZ/cWEOhQhfdoZFZVVW8EABgKRjmhs0z22syMEuI4a8qZ6zhC3K+6WkR9Vi7k4r7bfVYcCEGCwRd7ikKgFzZHjuP9hxTzxDKgrBkK3cX/mG4GTh2ezAiq+TJehDaWGXTsqxKB8JVUM7+ofPHqBl/+MaVKPXt+GsffE+cWGJMqMJS9802otVC+uy3viG3Lb0KYeJYTJAKl/HCCxdifXAQf/WTH4n3PflYvPjtFxlwzeaLdb9eX47SvaDY0t29c8wPcWxzDBgKC5DHTuO7QPWs/drkFrM6gJCwHCkTOWrQsdyexfHVIs5AUayHuL53GOuLslwPoBhysaXuOlA2sIbI5w+I7LV2yVHl7QDgIQNMsBatZOMf55RwpoisBcGDgPuhCd7sAUwSjCoThI7k96iCgaVVrkCgwSVcmky6CRvNNE32MGDQb78XMtBztJZp6D7x9PBcNenJNRIydoHxqJrsMeq5Uolp0gcyxomEQjJ5sh5LuKMwQhbdJe80X+4XAX8WFDtAOlwAk2IUVOrzNBWuORI0RZcQzI14+PxuPH7fmXjx7Vvx5e++FdcOgy1BhRBI22eakAB120BDBiS/a2cZ4Po/JUaCPWr/8sVL8YUvPBd1ezce+9AjHLu5OlzV0pW9WocXSx3+DleX7CKVsNCHpTbDXRj2Mi6RWR0M5iNt07xS6WdgtYIXifUiyYLeCfOI44t5nN6dx7GdedzeO4wfvXUtXrt8M67uHYgTi2zmVomtOdpPzWJrMWOAxgjdioAI5BwTc9wGw809iNNS20vACDvyFKuRHA8i3QL9rKowN6UzwsH0AOq9mDkTnEeSDb0yWzlUP9DcKZuWDURYl9ugSGZLXTjGky8gH5qECUgdGEX0xruozeiBo54I/hFqucxrZL2QiNySALDe3XrGJRGZpmUrmyw3MXCc7+GfGAU5Ry0UeLk6qtyqLK2wtqYhN8uQQkB6IulG8chdu/ET95+Kl966GV/5zltx4xCsQTdtSIA8P8usSjs2R17Swjzs1rRY2u2d3Xjp5cvx+S9+Mw4Wi/iJDz1KLbI67NelKxejxB9HqZ/sSnyaCBGEgLVLCC7V79Ucbw5OdoKea8eYwUOP6ZIZ/lFRJgB0Cd3JxTzO7EbcfXwrHjm7Ew+/ZzdO7czj4pX9+NHbN+LtG7djb09MLKTCF0uVNWGEEwJZjOJE7IC08xK0SCZ65qJysIGdBIbpX9e0qUpEpVEUUc83gHLDqNHEVsl045hOuYSco4B0PGIkIlFy0tj3DC4ImTpq4UR0NwfqUTlJBuYwE1mMKoKto8U879Y8SN9C2pnERQsa9jXFk6wZlbKdDKeJehgHHZJsI54FTtbmvvbYGVRcl3QhReyVzADAxz1gErcyImnC0zeQwPLjBsVzfCfmeT18foeX/f6rV3i9v/aB98Sp7Rl9WtyWZlV5J1jDpPsQDSfZXc5qG27DFyqqrrG9vRMvv3otfu+L346/8YsfiseffCS+//yP6sHh+mCxXLwZ0V+rEa9ElE/WrjzRlXiGLH4C9M02aygyNotfiYyhy2p8sAj/gZ3FNu1CXDCz9vgx9Cabx4ldXGMnVv0qbu6v440rq7h0bS/WJlB3s+3YRcUzSRsupxki9hHMepYWqbcInEsfByCbr7IDjXsk0J92zwoRX2PowMQTu0ujvoQcsRsNgzBvDmIj4rh2fZBgAfSHIN8oDrsoklwltpvCoMKMXNIj8KxcqyXgInARAXbj1LBrs3AgDpQAvDKf88PKjKl1DgfK0X7a6cENortJTrvDa+2W477ZbJ2Jy2OB3PLVAImF2pERbhjJA5hTpD5JC3UUL6GWxgC60B/IxWAfKfJENULzobuOMTj5wevv8CT84pP3xpndRRzuwfmSWWy4bLoEeR8UIKMGPlPCDhMrrhzL9NqF6/F7X3gufvmTH4r3f/iR+P53Xqp7+werrZ2ddR3We6WUy9GVV2qNX4rafShKfFaQu7y7JKQwK0bN5n5aInxRGMgP5lwrVDdLYFgkur2MLXMYkMCiKzWfxRvvRFzbO4jXL6EvWsRdJ7diC1UKgL4QNyxL7ICkYmJLFmEekt/RR08SN+BJc2whLO6fIMwU97hioaW6A+HwSLhQ5yfZoVcuxTBbTKgugtnW5Ea6CiJJPcigmoiugYASYLaOnw2HSqlBs7J1+KA2miITabVg6FTQKAgJrAu43t44iY0bcpBHO/qI1EbZJMK5avEJ5ItlIaNIMPpe/0aQi+Gu7a1ZbM0BRmfJYVYmiHGExhU7ZOi7JypNHfi0OKE9TeX77j8Tr1y6Ff/q+Tfjyt4QWztbjWspPq1rz5qyT1aUA5TUuolSuGkHYu1jx7bizUs34/e/+Bdxc28dT3z4MbLIDm/v1fl8vuoK4K76WkT9Rony+Yj4+1xLYo3yN4SiqacDtGl2T9EeZMsmJGicjPFJh65Am6RF13Eq9i7agJ5cxsN37cY9x5dx6+ZhvHzpZrx68XZcv72KPbh82X/N0JfK5JSaR4ZJWDiYaBksKOWqEnJYZVRHKwOFfUPjE7gYwKwX8zn5D7OtBfeFk7rBwcB/IO2AA0yXJGK2WMRigVhFHYJEWxT2KrcA4aWyZAq6KsaBi0rI8nBgYZRWNdiUbsECAqPF0emNHy5EcmG6FY2F9b42LcYtdtq4Tvpr6imVYz0ls7pRMhmFhLXuhazz4j0IUkI2i9CW+Sr495y0jUuBf4D/EMkrGoep0vQW7NAjdx+Ln3jgbLx26VZ85VsX4p3baFaHFjPp8CesJQFRFJ3ubPuhub/5LuqAEnH8+G68/c5+/N4XvxVXbq7iiZ96f+zuzGP/1h665dRSyqqUcqN09dWOfQzK0woC9R9gOXXLQdQvGCmpRCJeyw0hxzQH0xFQd+sjmOS5hPfEfKHete85Fnef3oprtw/jL9+4Hi9evBrXrx/EPmBMu0D4HKcscmwmtBtWXa2TsJ+arQtlpkwUEQCOPHL6ktrPbT4JgyVl1JRPYvWFxZV5Tf45m7HcCfe7XC7YepUkdXHblPLtUH3hRh6cdMPSYPgcCqSY4yY1TKUSvHEq2T5igcZxog5iM5FuTLYigxcTF8jKgj/CiWQI6twEImdkZaYgNbFdA1UnpJvgbnwmnZFvYKC7xUbqQUcuQ5apQMNCs1FovcnQVozU+yEevGs3Hn/oXLx+5XZ86Vuvx8Wba7Yzos2wGTPLTURk82hT0Ui4ElVIWVPwhPfsHDsWb18/jN/+/b+It67ciid+8rHY3Z3F/q3bCjgUFO/XqOrNVeJTCiDlxqTbRG/LFkYIjTJEbMPkptT0tck71V3JDIsqCZdh2QE92Ir779qN973nRJw+OY8rNw7i1Ys34sqtAw3/QzGh+7C6foDfA7QAAgAzj8pp/B3ZOHY6oOAhkBLTTN1g7PPTCqvtEhAodgGiIoSnqGEbaO6mJI74AsuFMp1LHDacOAyiToaeu0MikYRSpo6zlkxDIx2QZGx/oZs2COjWMAmsB/9jxkMakkEkT5m5nuS7Yu3Vw0ApZ9dGcedbN1LVxxPDE+snq+UllDlSSdoN2jL9V3VCVLSdL2hzCDbRBbbKlJ8pJEDvxUF64NxuPPHg+bhwdT+++O0L8fatIZZL1d6zz13vpEWWQvteHO41/NfyJHTFmCuqNnZ3d+OdG6v4XTehg3twjEJ7y6xqntz9qMPrJYY/LDU+WSI+LdIKYgpPd2HPW7thdD9scdz3gfVUhoaU+tRLxR3ISkIQuji5sxX3nzsWD507Eae2d+Ly9VW8dvFWvHP7kFlA9Cinuc8GIGzNDoGfke4IU09ojAQc/InvEE8De4JQmzNhBwRr6zhYASkZ4hCsvsOenYP6NeijasdPcSXX2laL+z9nwkF+sP7EQYBMQfhvHQzxrVdv/qN5jkxU12YoWbfBSTVjxg/dAiIB2VcH/gy6Rc9FnqnwodCXACZE9TkwAytDECxBHmXLqkm5c/4nqDKJXc5w+eQmEVySJ9AbFMStLq7fOuAEmRML+VJyq0FPlFtz+1BaiUcRbXjA8R1Wcd/p7Yi4K7776qX44vNvxl/94D1xbmcRt28fclEBvcDPSjaRzsyIdjQEoQVpmZAQ1HPi+HbcvLVH9ODf+htPxvs/8r74/rd+ELdu3I7lzhYhjlLLQZR4M6Jei4hXai2fLF08UUp5RjrX6WMTRJS4QfoU3GPdG2avMGuWfQIoeEr+A83hnBZYrmXEmW7J9UXK9NrNfUXi5WScQQwA/5/TGlVFAkYeMwxQ2/1Cfb6omLC34JrItZMbKfrfIQnn6hSOL4J7gzgNPizL/umb6m5p/skVF5dhjjgHXXIYTKKCZEUuNNqTokjgpYt7n907jOfnLH3gw1miGVBojinH5SCDRH/GMAP5qSp3Icl3BqGFRl6Qz1rLoZcaS+ncvAUsoVcrPS2AqsMF3rgHk5Ec+qsmKip4c7M5Gq1hYB3WtdslXrx4K7YXs7j7ODBWHQwYUGharPn+Sj6XODtIs+IZQRhZRq1n4/lXLscXn3+L3IOzy0X06wNFvT4wNnZ+MWYdTaCTLCppd7Nk2vghjh3bjVt7+/F7X3k+fvmXPhyP/+RPMI17/ephLHaW9DkAfgDJHqLulaiXo8TLNeonSu3uqaU+2Q3xfwHBHkJGdIUwnLt1s6s29kqrZOaFyScA/DXzi+2jAlanxOljSz7bm7MSl6/txWp1PW6dXMTdpzFcBIR8HXTaQ08gR4nUErMG4ComzIj3sTJaVRZAmDAjDT0jcBDWLvHGqKi61cU2SnEqMqRyJ+BmpKfMPXN/WGhxNH3e62tcvLmKG/vrODyouO5natQ3O1UR2HmEU5vMJgiiO4LA6U42DQm6SNmS8KBR3dQErNtBVIkcopojW949Z2oStCQQb5gKzji1AOXSWaFUpS3YcY2Xp5Uw2Iigj4ZCve++cTMu3saC6PNMZQPHdSDWKkk9ZxWGBNTE+04t44MPnIm3r+zFl7/1Zlzc62NrZ0GNoHhowutqPoEhPTsFid1K27rzH+vue3Ygv7Ef8TtffD5efeNGPPbRR+PM+Z3o0eqF5d6CILoMyKK8HhHP1RJfiyhfU3Uyx9C0XmSsMkBgpLBD7hdF1vuErJELFRW+ZEt/tMIvce54F/ed3Y0zJ7fj2u29ePHN6/Hq5etxde+Qh5tiznVSRxgIOHuzgu/sgArrur1UtfOx7Y5DUY5tAw9exPbWVpzg3xVMgT5wANOOtPAaittEKMN3olnqCbAcW0wrz+L41ozBNmSuWwJynf9jomTZ+VgMb5lOttbhDqnBLTIrwAtZUsiuMGxVRgdZ9XRoHanIDhqZi8gpJXqf+ikZ8nRkxQVnn/6cpbXhMyQUKyFU5GHf1nVgtbDq4D2ntunjfOf1G3H5NgRBQkajihQmhJZ9wQzUW9BgOternu7BBx88E5eu34qvfveNeOeg53h7phHthmQ8pie0d2A3JgOz9HUbOYcu/ZpDnW8e1Pj8l56PV16+Fg8/+VCcvms3Vvv7zXVSXwEqTyAJt0uJd6KLH9bSfZroCv1rBZLMtePOcOgYW2SunSqgcSK0h1p03bP8ToDvZ44tmL5+5D3H49TuMi5e24+X377JSTyHhyUOYK65YarAgERhDoYaLyvpgdQqNCXcCVT0Ht/eipPHFnHu+CLOntqKsye34tSxjoIL4QOevoUU8WwRM2Qw6dYo9sm2RAiQgSGfOj6Lu0/vxP1nlvGeE/M4QeFnNXaSshVyk4/Bvp3wFlT1mLl7jqwxWYFFawaUyRDi+EmZcbQsWq8QcIkYLHWYdt+73AysfkW/hja7zRPwbFaptdYB2+QVaSZgrEPszDuWgL919XY8/9q1+OB7T8e5XTQFkSUgGXou3PZAM7hcJwb3oESF0J7ZilrPxAuvvBN/9N2L8YsfujvO7cyRZnVyQfeRArzBqGW6eHoYEslVBg1teo7vLGJvfx1f+OJ345f+2uPx8IcejlJejitv3YzFzjYPogcfKuYuKN+qlyPKCzjy9A0RDLJ1elblunOO/XMiDLhPlu2KcM05tqjZM5WP9VXIbkWJE7vLKItZHNs+iAuXD+KdK4cx9DfggceZnTlx+TlS7eQP4/Ka9i4FJThHEBRa3K+jQClYzYnzBC7zwi2UxA3mIQA7DcE6thtJpa4GEFOZKlUhL3H5LSAUO7G11cf12+u4eoCjiSPq2ie1hhENDouMxWYZr0Af9dZi1kG6l7A30I+k/7kWB9/OkhBoXwdxkjpXhE4qAQVM6z8mDXyqiTz4OxopwgCsFLEyGfS9+z62Zmg6sRPX9xBNXo1LtxD7qoMJon5cFoEYolyTJGVGzT0ACRrtgd7/wNl488rt+MPvvh1X94UeyGEVMy15C/K/Xf+fUKoFWkkQY5hORkJbH9tZxt7QxRe+/L34/vfejgeffCzOv/cMxzKR1mIygxPEOFaY1/Rijfg7yEYizcryo5zK4ubASYxXx0gCs5odbC4heyB4GIa0sQQL0B9YbOeOLeP+89tx6iQm8BxyZNTV2wdxsD+wMzfXObkmtl1cD/ey5fQbzGXw1Elylxeab6Ht1LRx+a9CGri3Jqo3S2uauxJLgLhmbCByfmced59exAMntqIDuVcCKKEkxY8DGJz1RWsdnmRoXBoDjKi23waiBPoYKG2C/j2ZK8ZicCoSZoAxKZC/kSgybrcLoF5K2mRGjxMWirSHxGNEEeTrJH8AKAMiezCX7jm7G9dur+IvXr4Sl29jEqKbK9McBjFaYLXJ9pJ3Ik2LjNh9p7fife89E6+/czu++t234ur+muwmWVQzkybpYT2CBJdgvoWoPa0rDBg1V/i08ziMWXzhK9+L73znjXjww4/FXe89G/3+bQWLOdBYz7eudbhY6vDHpcQnuxg+nRPWxfpyzZVz9/KaoGTkLkDzIVBCqb5GAmgtgbuytMmxA/zFs7tb8dC57Th7fDuu3z6Mly/eiguXbsftW2hziqDPqAVHf8KFg4ystGd0s6H55DhpRJcwbPf0jg4N5riBmpjO4kIWCdBcOJQ1jZUuoBujAEYDyWe7i7tOLgkN8wKcEjMsxA4324pfDxoaR4vKVC8BVcWMDePWoN9go2QXVMrLtkU4UfM4RFbsQCZAWKXETOZTvpUhTAuEfstud3YNXDrb4CxndwXpeAQkN3omod2albj/rpPx2sWb8eevXo2ffOhUnN2eaRwn0oY4oCBBhxrKZQDITacv1ccD53Z4X9+/cCXie5fiF5+4myXVKLfRomd6ODOB4yu97IwVE/XKP7GOu9uL2Dvs4qt/8F26iB/6yZ8ghPbGy2/HbLlNdhMsnPnyhL5m83ptVssrpZRPdhFPzLp4JumKyv5lBiwRuIlWxHhWvKcHrVF8WDbdcwCKZ93mOICt6JZdvDmvceHSAbXsfn8i3juLOA78ANxp98al4kXHGPcbUOl2Pr1ZXqBDZpGHu+HkJEq4lEQvSFFkaxLzX2GVXaLu30sdzKNb9IC/1Bqe5bokT2YNvWZ+snMLEANmHIwDsuCb7AxnSiC+6kCqrRTthxP9WFq8HEFW72RzWTIN6nQqL0sCiAjTrCpNPTZJYyYmKraVZ5Kh9ofuwTzee9dxZnT+AkL7wGlWHSAAwnvYeA7naN/DLkz3otDCiUfDijPAac/Ei29cj699/3L8wuPn4tSWOswwKGXlRcJbP+ZlC5LCKvuDvekJye2vlvEHX/lODId9fPhjj7KzzusvvRVrtJ0FHKTJhfia1WyGNtp1rwuQaOKVGMonh6hPdIH+XuJvKHHj78AXscBTwSrdILClDAgxrc0CVCkUcubnJU53y5ifLbGzWNCtQu9aWAYOzNuZEyoUJ1Y1+fg2uMwMx9HDgmdHaX0ytbhW6rDBGldIiOqevC6TJtrMLwGdkpsJyiUUCGWQBhZuTFfZ+1XjaPRwGTzhikgGrDHpG/aeLYzImTLFDWk9ZoW5uGpr08bGuNogO+9pIRtSYJ9VyJEDq/yZ/p+EBxoJGkeyMUk9UOK5K1bPCmjRUhJNj+H73H/+eLx66UY899q1+Oj9p+PkAokDVaeiGhee/e0DD4XmsysYg0kFxe7hc9t0bX7wxrXAAIOPP36eAzbQgE72Qs89BTdE8JGbMALOeeRSoeM7epriVdmJr/7R9+P2wX78zF95f8xni3jp+6+TqgnyDvBi+vXca5SCwk2oe1HicqnAbIdPxFDO19LfX2r5tbQYNLKwiu74khYOQRhvDZxYHzh125abhKj/5PaCqAqgqjffuR2Xrx9Io57eidPHwcO1urFP54IJ40H27EnqVuM57pyLCSnD7C2sJsVQamzZyradUJJyH1FoKgEuMWORohpXoJMOKwOE23lETULvmFvgQW8QSgC/M48px5BdxvZL9AFVj1jmjJG+QGQKpIBuiJKtNAmjAW6sPm12aua2o8qs8ZQpU+VNc4FeeoguRUgX1yeYfVBXPZGB9547Fq9fusnBdR954HSc2FJHRGpabEpF0zpE3/azafHlJmGzHzy/zX35wYUbFMCPv/9cnN5G4zhzO6dRmLkNzivYYRgPWaZUJc/i1JJdtrUdf/SvX45bN1csI3+kdPHi919hUShchaztZ8qbypJaAxA9qoguollN6crpWuMTUeNURN2JqPdG7T7LDt4s/GzslIb8QBnAitIHpXsgZAjMqu0yi9PQm+ciuqv7cfXmISP7LTSkK3OubQstfDbVxxXM9I4JpZQpYfKsTOTvNe3H47LsHkKeNLpL/bwEJhnLR/DOxBXKvA3Wc0QP8rz8djM52DnZ0t+L98hsALiyLIbTHCURt93yhkR5tS5i4iEZT2asCB6ZaJzkm1pbSpe4vSICMPTrh4ClRmV3E7nAemtG7im8Ov0o/oMmRHbnvvMn4rW3r8c3XrkaH3ngVJxadBh5TAocfo+vRgo3O7bI6ReUhAAFlQs4BN9/7R3e2y984G6SwNcJefHZ0kq42K69JvrXPHE/YguQEDVv7xyL575zIfb3D+OXfulD8ej7748fvPBKrFdb5PqiXy4tmeVf+QwK7qqUuF1r3KwxvIVJgchH1YhTpdRPlIhTtRb1yWMoURZD1PtLHf4pq6wMcasNv2ILkmvKjF10wBteFLSy7wgtvXJlL84dm8fZY9uxvS0cR66aEACm9MGqYxmMSviB21MZOvMmhqoyZNSiTSGJuCOwALnKdaxg3SnMgkfnJAkC9lmvObFFRWZoAKfe/GSzgR+J3LLhJ5puE2XWThlyWp/6O0e/AHaJAkSvQaYtmw+arxG7bJh+bqqbIQMiof4llcqYbnMj0g+SRm4ugwk6OGDr1ZpNi++/+3S8fvEa289/5MEzcXZbqUacXmgLfB9y14jN6NKyma+6RAMae/junZh1Z4nTfvW7b1Noz2wbp3VgwcVvB9I54tELcJ/V0bVhnORGciCT7BzbiRdeuhzr9XPxS3/9Q/HYEw/Fj154LdaHs5gv3SvXdc+qvJBqq4UrjBQvOk4XNkeJuFEj3oI7mHCk7FoHFXa+lu5TEfVzPPA8cM4kGvNGTCJS9ixOzZDRKvH61VW8eeVGXLsRcXC2j3vPnQg0U1R/Wfu2xH+hZdWSSHWWssaYJabp8PQuxeKj/6vMIbgqTKETsFJrInWiMTcCGS8iZDkB0SUgKNfWXcCZh5zjZMMdUA+AAWkyjvVEpSX8S5TJSDsTLCaNU/0LtKgetGyxSpMoM584rMIxYaSpZVU9wDbmk4BL7xiFVed0jNhV+24i+EzuAWivD7znVFzbWxPyurlC7b55BRGxsyhxbAtaxUkAJwqBPiAjBvfoobt244MPg5p4K/7Vd9+OK8Rp3fXaXm1iIYLjJv/lhEKuh6XYE3WUDxRWfGx3O1585Wr8zu/+RQSKG598iPwMJDA0lkg8X3EXtKKKdGx2pHnxN2Dxt0uUGxHlRqc/r0eJK8hYdBF/WCM+WUp8hr4/+ct2zkgWcvYRsBIO09Yy7ju/He+792ScPwE22mG88c71uL2/ovbH+nD34G+yKuVQQaOJ4OzLRq9EHF/cN1xGlcKoxRV76hJ18mQa/M1KEzWFdGGQdu0GdApUd1tqVRB1UJxo7QYmDVqTQ6WDe0pnGo17uToI2WACsikCm+WLiA1QPwkYHFA22rNxQ01RTFB+ssnUmu7WDC6pQw/L+BiCbQgG3pXBgIUYpc5ILuzMSzx4zxnS6r75o0txY4VWRCYHkwBeYheVDRppZCxaqAX0D3DaB89BaM9z4PEfPP9WXNpTGlcKVVHxGFlOXpYrbupUxkbZdRxZY+fEbrz65s34rd/5RhzOl/H4R94X83kfq5X6c0nQ4QuqbDr5DkolT9a5YSkiMKsXM+SiHNSIN0tXvllKfD5K9/dpTegO5jM4iM3uVVHj2LLE3ad244Hz23H6xDIu3TyMt67djr2DFa1Qj8El5JNodJQCUKSVPaOAVtBuBEj5njzOXrKcXJRUVLsYxmt1/vBJ1A4iqFqgIS4CJwkpUQggAsZKSbplf1fnDz3mJv1RUhS5OhBdVUiyLwg1nRLkLTY56hak29C8wBE1UHQp3UUfbKKRRj3YFLYxWpcvN59SqV/2tlr3cXyri0fuPRtv3ljFn7x4OW4c9gx8WJ0QXRybd9S07J7oe1W5kLJ+yIg9cHY7nnz4XLx5bS++/J234/IexoNK+7UeYjxdo/+aHq6NwUiqtWbUnoh4Ai11/NhOvP3OQfzL//FPY6+PeN9PPRbLLaS8D9XS35tItkPLHMpaac38jT7l6XI5QGL1Qxdxo0R5NSL+qA7xNKE+dkIUJEneAlOl8kHZoK8OcXJnTv7Fud1lvHzxRrx15eCr79xEi/sV0Y9DNrYFAuBRVohDSBKXT6uDNQKcQPaleY38sH8C4DI38SCxCo/Gkh0NToP3rtIYnFxEi54L6lJsqHeWwXAn1OxYmky5bTrVJr/AtqDUQaRuZc+wYsoupdFMlzg1ZdM13tSJq2B3ARFz4oqpblOLUss6+JGAK7PDxTdbCTX568N1nNhaxGP3notLN1fxpy+9E9cPBgZgugYiYXQEhHugDExqcKZOEXMegpq4FU8+fFdcun4oob3ds++B6sIaabepWD31+HeZ8tFJkhska0ljBaHd2YnLN2r85m/+GUtu3vex98WxE4DmVmr708hEqvaY+CPGfPPA6JtzpdniM+GZqPulDBciMJk8PgWNCm2ZTpZ6a41/x/RPELJRfn/P6e148Nzx+ObLl3/ht7756n+5f9D/w34Y/kEZyj8k1CX2j3Q+uQzq7kjLYB4Zz5i5vawkdjMVtLPD2jP+mig8MkJm7B0vwrXyBhAy1M8ohZq55MTI8HuWn9BpFiiMocrIHOHj4DTKVwPgK13oNgdaCMtipkf5YBN5dW2CF10LjX/b3pqrMRs1r2B4Jhl9QRWYjAc1uQh5cQgeBmz0q3Wc3Z3FT9x7Lt650cc3XrkW1w9RN6aKT4gpcMjjOyh8lKZNmIWUDrRnXw/k0z750Fkynb7wrbfi4m0IvoctcyyUv9nP5nM7rkH67H7jVAvjZ2bFdrfi5mGJ3/zNb8aF16/Hoz/zvjhxeitW6EvEE2oa5MaBn7oG+lkWLt/r7ol5K0PdL1Ffj6HSr40onyGSQ+toEj03zuOxqMSUXLj7zG58/PH3xC9/8L3//j//41d3DlZoile/OdT6t2qJ/x25eushhlXhpMxMYpB9xphII5TUGUcuTlprKku2TDJzjJyEin4D6zhAXTdOAClsJm+z/ZByyDCYCNYQSg0DZkwqB4xwb7VW4wdRCdU2HiwqfAEiP0EVzi3TFkxPfIrYEe1DrS0VkpoP02YwhyArK5pWakKK2iNFpfgMcFzgOQzcSMyQP7oAc2vVE0999N4zcfXWKp57+Z24cdAz26RHQyVuiePLjtgjkQOTd1hGjoPSD3HPqWV86KGzcenGfnzxW2/G2zfXMQfkl53/LLQ2eKlExziJ53L0O+VJWHUSQejJL139//q6vic5qir89exMd8/s7M5sNr8T8gNMIEDkV4QllAVJqQ+oZZWWZVkVnnzBKnz1T/DRB0tf1CdMlb5QEopCSSAhYsgWsomBEMhCEEyySZb83t3s7Ex3X+s759zbvaXlvGSTzM503z733HO+853vFDH++vppfPb5TWx+bDva4y3RIOB7/Xose9lBpsttuLV36pYX6KRyxRWAaMlFuOwinATcoQLuuZImqX3mWlIXGAEDGWXEZLaOdd0UY6MNfOfRjb848N7Fl+4sZZscalecw9EIbq+L3E/p7RhiSpxLboK01JDiP6TDTqxSKt8jOzxD0dApRtribkl9ZgbJSybeSfuSkiglu4lJDLQFXE4rAaD52zmjDmQMrq26lQ2cTGHhbIL5+Xn0FxdRdwNBZGvsILNjpuoJVLbGACkLF7yjVYUXjXTC6aVO11yoP0P9SaheWB+OgCzByHSWl32OEVeIHnChRpMI68ZGcOnmAFNf3MLtpUyQAS+PFMdED2rCqa16bylJ8rjMOUeM4cE4bswv4cgHl3BpfoAhys4b11PrPaW8UnmYVDAFz2RT+w3L5DeGjGZyCd449BHOTV/B3bu2YXRlS8IDbea088RvcPvs6urxZympelaxWbquvYfGMAfgfAR3HM7t08yfX2G0T4GjdDaXJlGKzTWbDYwN1/H0jlX4y6mZFxd6gwfZT1G44kzh3EFXuD2uyJ/nmtNOiCwQCyfsyDCBIAPZaHp6qsQqld65G9nWJFPje2Sd8Y1ieEpJI9RAV032Eo8A7gEK/3EgBIfJsfORf6cHzfh364jk7/f6PdxeWMTNm4voLy4g6i8iLgag9gGl9SQZ8CmyhQZ61OqDWwYFec9gz9RPSxT20f9IZzw44JM7zdEM6vIOy7yR/04dGlEIOtAcaeKzqz1MfXoDc4us9pSaTtKJ6422vCAN5R3VvnOsGY2xY/MYbi32RffgynwfdaMm+jpMsEM7GvxHVX7QpChE+rom4iwcY2TeSIyjR87g7JmL2LJrB7prO8joaa3F3nvnsA4BMdFFkzWQXEVZMt7O5doUZaCZ9ZzDjHNu0lFdXMfmyHUJO8sQINkMdHBUoQHJ9A2sGI0x8RUa7cUX53qDRzOH0dzhapa7k3nmDuYF9hQonqdTpCOUQXvScs6RoSwSEQBjk6KxCDlbmNfVp43SkPmFmRJN8h5dNSXfNXGgkep4Hm1p6IulsFnMLN5EM3jBLFVSSGXhTg/z8z1kvSUxUsrTiLgHVaF9hihBt0+XSqfpDdGXAHweIdxLH6b7p+8DMP8gQkqjwIkPFFU7wVK9Mqj10aNJt/O+c1FQ+fzaAqb+dVVwWj5UFblQdRk2PbKc6zFhtQVtFeJCrxmJsX1jFzfv0GhnMTs3QCOWkXMetJDv1Xup4rHl3WiqUb07q/1brZ/iEy5KcPTNj/H+1DlsevQ+jK/rIs+U/6snkzkAY275T/REbP91ctJXUkEVewuVjV4EXIwQHYNjXFu8wM+nIWmxyAj3dS2bSyFAxExijI+mmLhnFV6durj/V6999PhSv1id527gnJuJnDsRueL1wrmngOJ7eRG9wB3NIYREYMi/ZRv4oOgj79GyGEIQMlNDrjH2lEyeJTnGbzbMQXaT1A7oWbnDiP8NhBsrkIWQG1jOVMILISzeMb94KcuEZCFHmwh9aV1ecyMVM7YtHcp6GjiWYJTZgj5aSxgCda9Mo0LbtyJwvknPTELcrOXmRvSocMdDVk2Md9AfoDPSxPZ7N+HC7R4mp7/Eosmri5K2qD/XkFqrhr8FdeUq1sFEbFU7xrYNY7g+v4Sjpy9LIx2nh6t9Kg4ZIL7KpvNQj8dp1eY8/bI0YWFB0cU1Wnjn7Wm8986HWP/QdqzeOI6cnpaiGsFk9RgrswTv472X8FunDE3E+6uhE/paAqSr9ySAQ4B7TtZZ3qCidZ7ILRq2ssdr0uc13k2w98F1+OETW/b//vD0xCDLN7IPEhHYFzQTRTiFCG9HwGtw0R4gel54t7k6PyGrRwNkfSe0TnE8rEzK0AfDT3WCh4mFWkwptyKgPu2baIAJG5v2PIuBym1UnFJjmgIDk7LRxgWplQWMUAUqlJChLfoGS1bAgvJo80mX2YZ5mv/3EkdqDizgkP9VGdNrFRUaYRSqDP3eifuxe9dOnL14G8c/uYbbNFr2yJtbYvc4O0HF0/rrlgvXhJUOahU97YYuri30cfiDWXy5kCOmlo+ERIaS2A0EU/He0EZZBmTD3ujZalpE1FbpejqKd9/9N46/eQord9yNdVvWSQt7mdia5S0LoewZeazWCjrqRKx6KPflsRjHeGMOkTvvXHHcuWKfgs1+3JOHr1ihMnRC9NBijHdi6R37weN3/eHFv3/2zV4/f7go3BptNYtI3LmFmrsA507AFQcjYE8E9zPRSGB3dl87pUVFUd0/WV0cJW+MKuKnzK65GKI6wTcbZVB63LVwwNYXLbqynKYCGCqlwxKdDRUTtMKOZxmuHBbBAPYK9KJB3TKcYJkTsIRJZHMC+Fh9WfzrjcBG2Xuj1d8P52N4+TjZH9SM05pxA99++iHsmdgpZJfJs7OYW1JKosiQCg+cAzBUo1UW0j5b2Vj6b6s7Ce7bOIYbiwMcPjOL2YVMUA5VMbf3GX7trTaE83b3VQ5buAcfA5kidhIP4+Tpyzjy+kl0N9+Fzds3w7m+YZ0V3yrIyTKPEETu/MILZm1YtHh3RRDU2yLqIYpmaogm4bBPThRxOJ6cr6soU4Zk/6oQRzNpoNuO8d3HNvz61RPn37rTHzzlnNsA5xIaArm+UcQNEV1AhH9GDn8Daj+Xz6BghzQ9kiBGATGVwlJdJVEdEYhdtJWKhPCRnOlKPhBWiI7rHMqsLMubMWBYJknboA5WJuTBKDdYhSzMGwlk5oFk+cByUT231U50QxBsIfzil9lEeBxGj9Gowj4uQDmWTHi8UuLiCuAul2ClThqizlao4dlnHsY3ntqJTy7cwLHpq7jV15CGR5aMr6Knjf28VpPBt4elwhIOa8VouyIPdOTDK5gVT2s9Ynb13nhD6OJPAs2CLOQpO479htUp23o0p2kLZz65ildfOYbWqjFseWCrkNU1ZyhjZUMDtIhjp1z4HnMaPknTUKxyiiitpOeiaAYOk0CxT7aelFOpf2XJsAhoWPjDcajkIcTs0k2we9tKHDp9+Y/zvWwiL9x6md7ng6qIeJS74yK3GEWOEwiE5ijMLwow11VArkbPGYtwhpPMWN7YYIc2CcQUth1io7jANDRTad8QcbC6kEeGqFQnYl+mWpfUkcakxDVEN5a9YJKN26S+kIAEfNLXnDXe9ImM+ESbFOi9rUdvK8BCWFgPC/EVOONBRsm7XvMgy32sGrOUpikmFyMfaMz9rd1fxdNPPIBPz1/HPz6+ijkarexda00mVst5xSK8okYlXipMOHRYO9rAfRs7QhYRnHZhIMOgFejyFdoSh/VRpm4qH4sbhTKgHWWiKi+KdjTJP1jAywfeQdwewT07NyPPGS761dMwzAKCEDPr0W+hg3ERqiePN1x7Lnxzr3BuxiGajEAxOwX9hbMrcIbKhUqHrHxuXZRfeHKNd4bx2NYVhL32/+bg2YlB4dY7OHbn6I3KiIvaqloU/ZKGyHI6q5M6bFt/rrWGGqinCeKhGHHSwFA9wVAcC52tXqcUYiJjNBv8/7Ql1Y1WvS7dpOwBouxOEjfQbjQx0m6iMzyCTnsYzU4brVYbQ2kTtYQtHyU9Ub1euWh2sXrVPmarekp5UuZjbdH9A1WIpgzS/J2L4Rqh2huBj20DfGbP0huOdKIz6RwibVAV+fY+uRNPPrId0+evY+rTa1LGZUylKuUqYibduNatETaMyYHyw1nG3bGpIzjtG+9fxsxcX41WjhuLzyy21Y28PMIN6+LRjpDxWfxo/INW0sLlLwc48Mokaq0Wtj10t8S0WhxVjxxQAR+++PDEQg2JXy1Olp9MXNoXPviPhUMvy4uZzBWTBdw+5VgoKU9SAmlk5TpS/1XJYwyhhpsNrOm28MyO1fj+rk37f3d4eqJwWO8kPJACI9OoYSFB+kKFPHdroGTxJ23FaCYJWu0mEgyjnTYxmjTRqrfQGY4x3GqiOZRiZDhBO6aaB/vEhzEyTGkbDjRrIk1H0eok6La6WLt2HOtWr8VYdwXi0Q7q7TYaaVN0QH2t39eWfVjvXz48q+Sy9tKjhxUq5RJUGQmlvZaeU0Ez3zauPWIV6cyQ4BgnU92EqiPK9HDO2iUBXM8FGu2uh7eJDtfJc1cx3+fwDe0Y4DcFxUSrDVe5ByLo5pwY7QNbV4g+61unLmHmVl/KuEH9278CW035AQEy9bur4jP97g7US0fRjgZmb/bx0svvoj/UwL27tgnbgwiG8A8qqx1CKY9gmDOQEM4MmmutUGLoG+V6OhdFvSwrZrKCRosf81mKpiyLJbK+SillOEmOGZNJqlu1m7H0h63spvjR7q37f/vm9C4XRat0kHiNTM55A14snFFdWpa6hXMV15vSxlxrxEiprRRzOBn/TFDj5L1GjCSOkTQaiNMmGmmCVhqjUUvEEJO4iSRlcJ1itN3E+EgL4ys6GO10kbZaiJNh1Bot1Ohhg2f1x1TFH1aszTN6PHYkbcuspsQN0RItXxVW0jLDNZO3rksp15ob1/KiJXwB6C3bkflQVYCZxQNthWEs/+zeR/D1r92Ps1/cwNS565jnlEXRnlXklKiBbyGvngLK4Ncjcz0JM1tXYGEpx1v0tLf7IvWpnqxMHMt7CQiq3J08yNB9HIAEuzP1y/R2aZzi5m3gwJ+nsLCYY8eTDyJNIxFYM3ytuj/kZcGHYPAshPQHWThF/FMSVIctVSq/6YaiqFcUuJjnxTHnwKbIF3zHq6JeXj9LlQplroHMrqihmVIKNMZP9m7/U4RoI4deskYVuegSHDgySiU7jQGXFZnkD/8BaT2RkBtsa5YAAAAASUVORK5CYII=";

// Tomarla de la mesa
zonaRegadera.addEventListener("click", () => {
  if (estado.regaderaEnInventario) return;
  estado.regaderaEnInventario = true;
  zonaRegadera.hidden = true;
  zonaRegadera.disabled = true;
  estado.inventario["regadera"] = 1;
  vaciarMesonDeRegadera(true);
  dibujarInventario();
  if (esperaActual === "tomar-regadera") avanzar();
});

function seleccionarRegadera(activa) {
  if (activa && estado.semillaSeleccionada) seleccionarSemilla(null);
  estado.regaderaSeleccionada = activa;
  regaderaCursor.hidden = !activa;
  actualizarModoObjeto();
  aplicarEstadoSlots();
  if (activa) quitarResaltado();
}

// Clic en la casilla de la regadera
barraObjetos.addEventListener("click", (evento) => {
  const slot = evento.target.closest("#slot-regadera");
  if (!slot || slot.disabled) return;
  seleccionarRegadera(!estado.regaderaSeleccionada);
});

// La regadera sigue al mouse dentro de la escena
escena.addEventListener("pointermove", (evento) => {
  if (estado.regaderaSeleccionada) {
    regaderaCursor.hidden = false;
    moverObjeto(regaderaCursor, evento);
  }
  if (estado.semillaSeleccionada) {
    semillaArrastre.hidden = false;
    moverObjeto(semillaArrastre, evento);
  }
});

escena.addEventListener("pointerleave", () => {
  regaderaCursor.hidden = true;
  semillaArrastre.hidden = true;
});

// Esc guarda la regadera
document.addEventListener("keydown", (evento) => {
  if (evento.key !== "Escape") return;
  if (estado.regaderaSeleccionada) seleccionarRegadera(false);
  if (estado.semillaSeleccionada) seleccionarSemilla(null);
});

// Clic sobre la maceta o la planta: llena con tierra, planta la semilla que llevas o riega con la regadera
function conectarZona(maceta) {
  maceta.zona.addEventListener("click", () => {
    const objeto = estado.semillaSeleccionada;
    if (objeto === "saco-tierra" && macetaAcepta(maceta, objeto)) llenarConTierra(maceta);
    else if (objeto && macetaAcepta(maceta, objeto)) plantar(maceta, objeto);
    else if (estado.regaderaSeleccionada && necesitaAgua(maceta) && !maceta.regandose) regarConAnimacion(maceta);
  });
}
MACETAS.forEach(conectarZona);

// ---------- Macetas nuevas: comprar la maceta, ponerla en el piso, llenarla de tierra ----------
const lugaresMacetas = LUGARES_MACETAS.map((lugar) => {
  const boton = document.createElement("button");
  boton.type = "button";
  boton.className = "lugar-maceta";
  boton.hidden = true;
  boton.setAttribute("aria-label", "Poner la maceta aquí");
  boton.style.setProperty("--mx", lugar.x);
  boton.style.setProperty("--my", lugar.y);
  boton.addEventListener("click", () => colocarMaceta(lugar));
  lugar.boton = boton;
  lugar.ocupado = false;
  return lugar;
});
document.getElementById("icono-gota-izq").after(...lugaresMacetas.map((l) => l.boton));

function hayLugarLibre() {
  return lugaresMacetas.some((l) => !l.ocupado);
}

// Los lugares libres se marcan solo mientras llevas una maceta en la mano
function actualizarLugares() {
  const conMaceta = estado.semillaSeleccionada === "maceta-terracota";
  lugaresMacetas.forEach((l) => { l.boton.hidden = !(conMaceta && !l.ocupado); });
}

function crearMacetaNueva(lugar) {
  const numero = MACETAS.length - 1;
  const fijar = (el) => { el.style.setProperty("--mx", lugar.x); el.style.setProperty("--my", lugar.y); return el; };

  const sombra = fijar(elemento("span", "maceta-sombra maceta-nueva-sombra"));
  sombra.setAttribute("aria-hidden", "true");

  const sprite = fijar(elemento("button", "maceta-sprite maceta-nueva"));
  sprite.type = "button";
  sprite.disabled = true;
  sprite.setAttribute("aria-label", "Maceta nueva");
  const imagenMaceta = document.createElement("img");
  imagenMaceta.src = "assets/plantas/maceta-sin-tierra.png";
  imagenMaceta.alt = "";
  imagenMaceta.draggable = false;
  sprite.appendChild(imagenMaceta);

  const planta = fijar(elemento("img", "planta"));
  planta.alt = "";
  planta.hidden = true;

  const zona = fijar(elemento("button", "zona-maceta zona-nueva vacia"));
  zona.type = "button";
  zona.disabled = true;
  zona.setAttribute("aria-label", "Maceta nueva " + numero);

  const relleno = elemento("div", "barra-relleno");
  const barra = fijar(elemento("div", "barra-crecimiento barra-nueva"));
  barra.setAttribute("role", "progressbar");
  barra.setAttribute("aria-label", "Crecimiento de la planta");
  barra.setAttribute("aria-valuemin", "0");
  barra.setAttribute("aria-valuemax", "100");
  barra.setAttribute("aria-valuenow", "0");
  barra.hidden = true;
  barra.appendChild(relleno);

  const gota = fijar(elemento("img", "icono-gota gota-nueva"));
  gota.src = "assets/plantas/icono-gota.png";
  gota.alt = "La planta tiene sed";
  gota.hidden = true;

  // Sombra, maceta y planta van dentro del fondo (se desenfocan con él); lo demás, sobre la escena
  document.getElementById("escena-fondo").append(sombra, sprite, planta);
  document.getElementById("icono-gota-izq").after(zona, barra, gota);

  // Las macetas del frente van POR DELANTE de las de atrás (sin esto quedaban según el orden en que se compraron)
  if (lugar.y > 40) {
    sombra.style.zIndex = 6;
    sprite.style.zIndex = 7;
    planta.style.zIndex = 8;
    // Sus zonas de clic, barra y gota van después de las demás en la página (sin z-index: así los insectos siguen por encima)
    const todas = document.querySelectorAll(".zona-maceta, .barra-crecimiento, .icono-gota");
    todas[todas.length - 1].after(zona, barra, gota);
  }

  const maceta = {
    nombre: "nueva-" + numero, x: lugar.x, y: lugar.y,
    sprite, sombra, zona, planta, barra, relleno, gota,
    extra: true,          // maceta comprada (no es una de las dos del tutorial)
    sinTierra: true,      // hay que llenarla con un saco de tierra
    levantada: true,
    especie: null, etapa: "ninguna", progreso: 0,
    pausada: false, regada: false, terminada: false
  };
  MACETAS.push(maceta);
  conectarZona(maceta);
  return maceta;
}

function colocarMaceta(lugar) {
  if (lugar.ocupado || estado.semillaSeleccionada !== "maceta-terracota") return;
  lugar.ocupado = true;
  estado.macetasColocadas++;
  estado.inventario["maceta-terracota"] = Math.max(0, (estado.inventario["maceta-terracota"] || 0) - 1);
  const maceta = crearMacetaNueva(lugar);
  maceta.sprite.classList.add("cayendo");
  setTimeout(() => maceta.sprite.classList.remove("cayendo"), 700);
  sonarPlop();
  seleccionarSemilla(null);
  dibujarInventario();
}

function llenarConTierra(maceta) {
  if (!macetaAcepta(maceta, "saco-tierra")) return;
  maceta.sinTierra = false;
  estado.inventario["saco-tierra"] = Math.max(0, (estado.inventario["saco-tierra"] || 0) - 1);
  maceta.sprite.querySelector("img").src = "assets/plantas/maceta-vacia.png";
  maceta.sprite.classList.add("rellenando");
  setTimeout(() => maceta.sprite.classList.remove("rellenando"), 600);
  sonarPlop();
  seleccionarSemilla(null);
  dibujarInventario();
}

// La regadera se acomoda sobre la maceta, se inclina y suelta gotitas; después la planta recibe el agua
const DURACION_RIEGO = 2300;   // milisegundos que dura la animación
let riegosEnCurso = 0;         // cuántas plantas se están regando ahora mismo (se pueden regar varias a la vez)

// Cada riego usa su propia regadera (una copia) para poder regar varias plantas a la vez;
// la regadera "de verdad" sigue pegada al mouse para elegir la siguiente planta seca.
function regarConAnimacion(maceta) {
  if (maceta.regandose) return;
  maceta.regandose = true;
  riegosEnCurso++;
  const reducir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const caja = escena.getBoundingClientRect();
  const zona = maceta.zona.getBoundingClientRect();
  const ancho = caja.width * 0.09;   // ancho de la regadera mientras riega (igual que en el CSS)

  // 1) Una copia de la regadera sale desde el mouse y se coloca arriba de la planta, con el pico mirando hacia ella
  const lata = regaderaCursor.cloneNode(true);
  lata.removeAttribute("id");
  lata.hidden = false;
  lata.style.left = regaderaCursor.style.left;
  lata.style.top = regaderaCursor.style.top;
  escena.appendChild(lata);
  regaderaCursor.hidden = true;   // vuelve a aparecer en cuanto muevas el mouse
  const centroX = zona.left - caja.left + zona.width * 0.5;
  const arriba = zona.top - caja.top + zona.height * 0.03;
  void lata.offsetWidth;
  lata.classList.add("regando");
  lata.style.left = (centroX - ancho * 0.54) + "px";
  lata.style.top = arriba + "px";

  // 2) Se inclina y suena el agua
  setTimeout(() => {
    lata.classList.add("inclinada");
    sonarRegar();
    if (reducir) return;
    const gotas = document.createElement("div");
    gotas.className = "gotas-riego";
    gotas.style.left = centroX + "px";
    gotas.style.top = (arriba + ancho * 0.04) + "px";
    gotas.style.setProperty("--caida", (zona.height * 0.5) + "px");
    for (let i = 0; i < 9; i++) {
      const gota = document.createElement("span");
      gota.style.setProperty("--retraso", (i * 0.12) + "s");
      gota.style.setProperty("--desvio", ((i % 3) - 1) * 0.6 + "cqw");
      gotas.appendChild(gota);
    }
    escena.appendChild(gotas);
    setTimeout(() => gotas.remove(), DURACION_RIEGO);
  }, reducir ? 0 : 450);

  // 3) La planta recibe el agua
  setTimeout(() => {
    lata.remove();
    riegosEnCurso--;
    maceta.regandose = false;
    regar(maceta);
  }, reducir ? 900 : DURACION_RIEGO);
}

function regar(maceta) {
  const eraResecaDeNuevo = maceta.terminada;   // true = ya había florecido y se volvió a secar
  maceta.regada = true;
  maceta.pausada = false;
  maceta.gota.hidden = true;

  if (eraResecaDeNuevo) {
    maceta.hastaMarchitar = CRECIMIENTO.marchitarDespues;
    mostrarPlanta(maceta, "grande");
  } else {
    // Tras regar vuelve a crecer: usa la etapa "crecida" si la planta la tiene
    mostrarPlanta(maceta, ESPECIES[maceta.especie].imagenes.crecida ? "crecida" : "mediana");
    dibujarBarra(maceta);
  }

  const ganancia = recompensaDeRiego(maceta.especie);
  if (ganancia > 0) {
    estado.monedas += ganancia;
    mostrarMonedas();
    mostrarGanancia(maceta, ganancia);
  }

  actualizarZonas();
  // La regadera sigue en la mano mientras queden plantas con sed (o regándose); si no, se guarda sola
  if (!MACETAS.some((m) => m !== maceta && m.especie && (necesitaAgua(m) || m.regandose))) seleccionarRegadera(false);
  if (maceta === MACETAS[0] && esperaActual === "regar") avanzar();
}

// ---------- Pololo pequeñito volando por la terraza ----------
// Vuela de lado a lado como en una pecera: sale por un borde de la pantalla,
// descansa fuera de vista un rato y vuelve a entrar por el borde contrario.
const poloVuelo = document.getElementById("pololo-vuelo");
const poloVueloVoltea = document.getElementById("vuelo-voltea");


// Al terminar una parada (quieto, de frente), a veces el insecto cambia de rumbo y se devuelve por donde venía
function girarTrasParada(insecto, voltea, probabilidad) {
  if (Math.random() >= probabilidad) return;
  insecto.direccion = -insecto.direccion;
  voltea.classList.toggle("izquierda", insecto.direccion < 0);
}

// Ajustes que puedes cambiar (las distancias están en "cqw": la escena mide 100 de ancho y unos 56 de alto)
const VUELO = {
  velocidad: 6,        // qué tan rápido avanza (más alto = más rápido)
  alturaMin: 14,       // altura más alta a la que vuela (0 = arriba de todo)
  alturaMax: 38,       // altura más baja a la que vuela
  ondulacion: 4.5,     // cuánto sube y baja mientras avanza
  periodo: 7,          // segundos que tarda en hacer una subida y una bajada
  descansoMin: 3,      // segundos mínimos fuera de la pantalla antes de volver
  descansoMax: 8,      // segundos máximos fuera de la pantalla
  margen: 9,           // qué tanto sale de la pantalla antes de desaparecer
  cambioDeSentido: 0.35, // probabilidad (0 a 1) de que la próxima pasada sea en sentido contrario
  paradaProb: 0.2,     // probabilidad (0 a 1) de que en una pasada se detenga a mostrarse de frente
  paradaMin: 3,        // segundos mínimos que se queda quieto de frente
  paradaMax: 5,        // segundos máximos
  giroTrasParada: 0.4  // probabilidad (0 a 1) de que, al volver a moverse tras quedarse quieto, cambie de rumbo y se devuelva
};

const prefiereQuietud = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const vuelo = {
  direccion: -1,       // -1 = va hacia la izquierda, 1 = va hacia la derecha
  x: 82,
  alturaBase: 26,
  fase: 0,
  tiempo: 0,
  descanso: 0,
  ultimo: 0,
  puntoParada: null,   // posición (en cqw) donde se detendrá en esta pasada, o null
  parada: 0            // segundos que le quedan detenido
};

function numeroEntre(minimo, maximo) {
  return minimo + Math.random() * (maximo - minimo);
}

function ponerPololo(x, y, angulo) {
  poloVuelo.style.transform =
    "translate(" + x.toFixed(2) + "cqw, " + y.toFixed(2) + "cqw) rotate(" + angulo.toFixed(1) + "deg)";
}

// Prepara una nueva pasada: normalmente entra por el borde contrario al que salió
function nuevaPasada() {
  // De vez en cuando cambia de sentido, para que no sea tan predecible
  if (Math.random() < VUELO.cambioDeSentido) vuelo.direccion *= -1;
  vuelo.alturaBase = numeroEntre(VUELO.alturaMin, VUELO.alturaMax);
  vuelo.fase = numeroEntre(0, Math.PI * 2);
  vuelo.tiempo = 0;
  vuelo.x = vuelo.direccion > 0 ? -VUELO.margen : 100 + VUELO.margen;
  vuelo.puntoParada = (!prefiereQuietud && Math.random() < VUELO.paradaProb) ? numeroEntre(22, 78) : null;
  // El dibujo mira hacia la derecha: si va hacia la izquierda, se da vuelta
  poloVueloVoltea.classList.toggle("izquierda", vuelo.direccion < 0);
}

function volarPololo(ahora) {
  requestAnimationFrame(volarPololo);
  const pasado = Math.min((ahora - vuelo.ultimo) / 1000, 0.1);
  vuelo.ultimo = ahora;

  // Descansando fuera de la pantalla
  if (vuelo.descanso > 0) {
    actualizarSonidoVuelo(null);
    vuelo.descanso -= pasado;
    if (vuelo.descanso <= 0) nuevaPasada();
    return;
  }

  vuelo.tiempo += pasado;
  if (vuelo.parada > 0) {
    // Detenido, mostrándose de frente
    vuelo.parada -= pasado;
    if (vuelo.parada <= 0) {
      poloVuelo.classList.remove("de-frente");
      girarTrasParada(vuelo, poloVueloVoltea, VUELO.giroTrasParada);
    }
  } else {
    vuelo.x += vuelo.direccion * VUELO.velocidad * pasado;
    const llego = vuelo.direccion > 0 ? vuelo.x >= vuelo.puntoParada : vuelo.x <= vuelo.puntoParada;
    if (vuelo.puntoParada !== null && llego) {
      vuelo.puntoParada = null;
      vuelo.parada = numeroEntre(VUELO.paradaMin, VUELO.paradaMax);
      poloVuelo.classList.add("de-frente");
    }
  }

  // Sube y baja suavemente mientras avanza
  const frecuencia = (Math.PI * 2) / VUELO.periodo;
  const y = vuelo.alturaBase + VUELO.ondulacion * Math.sin(frecuencia * vuelo.tiempo + vuelo.fase);
  const velocidadVertical = VUELO.ondulacion * frecuencia * Math.cos(frecuencia * vuelo.tiempo + vuelo.fase);

  // Inclina el cuerpo según suba o baje
  const pendiente = velocidadVertical / VUELO.velocidad;
  const angulo = vuelo.parada > 0 ? 0 : Math.max(-15, Math.min(15, vuelo.direccion * Math.atan(pendiente) * 180 / Math.PI));
  ponerPololo(vuelo.x, y, angulo);
  actualizarSonidoVuelo(vuelo.x);

  // Salió por un borde: descansa y volverá por el otro
  const salioDerecha = vuelo.direccion > 0 && vuelo.x > 100 + VUELO.margen;
  const salioIzquierda = vuelo.direccion < 0 && vuelo.x < -VUELO.margen;
  if (salioDerecha || salioIzquierda) {
    vuelo.descanso = numeroEntre(VUELO.descansoMin, VUELO.descansoMax);
  }
}

function iniciarVueloLibre() {
  poloVuelo.hidden = false;
  poloVueloVoltea.classList.toggle("izquierda", vuelo.direccion < 0);
  ponerPololo(vuelo.x, vuelo.alturaBase, 0);
  void poloVuelo.offsetWidth; // aplica la posición inicial antes de mostrarlo
  poloVuelo.classList.add("visible");

  // Si la persona prefiere menos movimiento, el pololo se queda quieto en su lugar
  if (prefiereQuietud) return;
  vuelo.ultimo = performance.now();
  requestAnimationFrame(volarPololo);
}


// ---------- Abejorro colorado ----------
// Al plantar la primera rosa: se oye un zumbido, el pololo avisa, el abejorro vuela escondido
// (se oye más fuerte cuanto más cerca) y por fin aparece volando. Hay que hacerle clic.
const abejorroEl = document.getElementById("abejorro-vuelo");
const abejorroVoltea = document.getElementById("abejorro-voltea");
const abejorroBoton = document.getElementById("abejorro-boton");

// Ajustes que puedes cambiar (distancias en cqw, tiempos en segundos)
const ABEJORRO = {
  velocidad: 5.5,        // qué tan rápido vuela (más alto = más rápido)
  alturaMin: 16,
  alturaMax: 34,
  ondulacion: 3.5,
  periodo: 6,
  margen: 11,            // qué tanto sale de la pantalla antes de desaparecer
  distanciaInicial: 80,  // desde qué tan lejos (fuera de la pantalla) empieza a acercarse
  volumenLejano: 0.2,    // volumen del zumbido cuando aún está muy lejos (0 a 1)
  esperaTrasFlor: 10,    // segundos entre que la rosa florece y empieza a oírse el zumbido
  esperaAviso: 3.5,      // segundos entre que empieza el zumbido y el aviso del pololo
  descansoMin: 2,
  descansoMax: 5,
  paradaProb: 0.2,       // probabilidad (0 a 1) de que en una pasada se detenga a mostrarse de frente
  paradaMin: 3,
  paradaMax: 5,
  giroTrasParada: 0.4    // probabilidad (0 a 1) de que, al volver a moverse tras quedarse quieto, cambie de rumbo y se devuelva
};

const abejorro = {
  fase: "inactivo",      // inactivo, oculto, visible, charla, libre
  direccion: -1,
  x: 0,
  alturaBase: 24,
  fasePeriodo: 0,
  tiempo: 0,
  descanso: 0,
  ultimo: 0,
  puntoParada: null,
  parada: 0
};

function ponerAbejorro(x, y, angulo) {
  abejorroEl.style.transform =
    "translate(" + x.toFixed(2) + "cqw, " + y.toFixed(2) + "cqw) rotate(" + angulo.toFixed(1) + "deg)";
}

// Volumen del zumbido: 0 a 1 según qué tan cerca está
function sonarAbejorro(cercania) {
  if (!sonidoPermitido || cercania === null) {
    if (!sonidoAbejorro.paused) sonidoAbejorro.pause();
    return;
  }
  const volumen = Math.min(1, ajustes.volumenAleteo * GANANCIA_VUELO * cercania);
  sonidoAbejorro.volume = volumen;
  if (volumen > 0.003) {
    if (sonidoAbejorro.paused) sonidoAbejorro.play().catch(() => {});
  } else if (!sonidoAbejorro.paused) {
    sonidoAbejorro.pause();
  }
}

function cuandoGuiaLibre(accion) {
  if (guia.hidden) accion();
  else setTimeout(() => cuandoGuiaLibre(accion), 500);
}

// Cambia al pololo o al abejorro como quien habla en el globo de diálogo
const capasPololoOriginales = document.querySelector("#guia .guia-capas").innerHTML;
function ponerGuia(quien) {
  const capas = document.querySelector("#guia .guia-capas");
  const nombre = document.querySelector("#guia .globo-nombre");
  const esAbejorro = quien === "abejorro";
  const esChinita = quien === "chinita";
  const esPulgon = quien === "pulgon";
  const esArana = quien === "arana";
  guia.classList.toggle("es-arana", esArana);
  capas.classList.toggle("capas-arana", esArana);
  guia.classList.toggle("es-abejorro", esAbejorro);
  guia.classList.toggle("es-chinita", esChinita);
  guia.classList.toggle("es-pulgon", esPulgon);
  capas.classList.toggle("capas-abejorro", esAbejorro);
  capas.classList.toggle("capas-chinita", esChinita);
  capas.classList.toggle("capas-pulgon", esPulgon);
  nombre.textContent = esAbejorro ? "Abejorro colorado" : esChinita ? "Chinita chilena" : esPulgon ? "Pulgón verde" : esArana ? "Araña tigre" : "Pololo verde";
  if (esAbejorro) capas.replaceChildren(...capasAbejorro());
  else if (esChinita) capas.replaceChildren(...capasChinita());
  else if (esPulgon) capas.replaceChildren(...capasPulgon());
  else if (esArana) capas.replaceChildren(...capasArana());
  else capas.innerHTML = capasPololoOriginales;
}

const PASOS_ZUMBIDO = [
  { texto: "¿Escuchaste eso?", desenfoque: false },
  { texto: "Es momento de prestarle atención a tu entorno.", desenfoque: false }
];

const PASOS_ABEJORRO = [
  { texto: "¡Wow, holaaa! ¡Qué lindo lugar! Me presento: soy el Abejorro colorado, el abejorro más grande del país." },
  { texto: "Actualmente estoy en peligro de extinción, así que te agradecería que cuidaras de mi especie." },
  { texto: "Me gustó tu terraza. Si no te molesta, me quedaré por aquí." }
];

function iniciarEventoAbejorro() {
  if (abejorro.fase !== "inactivo" || estado.abejorroListo) return;
  abejorro.fase = "oculto";
  // Entra por la derecha o por la izquierda, 50 y 50, para que no se sepa por dónde saldrá
  abejorro.direccion = Math.random() < 0.5 ? -1 : 1;
  abejorro.x = abejorro.direccion < 0
    ? 100 + ABEJORRO.margen + ABEJORRO.distanciaInicial
    : -ABEJORRO.margen - ABEJORRO.distanciaInicial;
  abejorro.alturaBase = numeroEntre(ABEJORRO.alturaMin, ABEJORRO.alturaMax);
  abejorro.fasePeriodo = numeroEntre(0, Math.PI * 2);
  abejorro.tiempo = 0;
  abejorroVoltea.classList.toggle("izquierda", abejorro.direccion < 0);
  abejorroEl.hidden = false;
  abejorro.ultimo = performance.now();
  requestAnimationFrame(volarAbejorro);

  // El pololo avisa un momento después de empezar a oírse el zumbido
  setTimeout(() => {
    cuandoGuiaLibre(() => {
      iniciarSecuencia(PASOS_ZUMBIDO, () => {
        ponerMision("Presta atención: ¿de dónde viene ese zumbido?");
      });
    });
  }, ABEJORRO.esperaAviso * 1000);
}

function mostrarAbejorro(clicable) {
  abejorroEl.classList.add("visible");
  abejorroEl.classList.toggle("clicable", clicable);
  abejorroBoton.disabled = !(clicable || abejorro.fase === "libre");
}

function volarAbejorro(ahora) {
  if (abejorro.fase === "inactivo") return;
  requestAnimationFrame(volarAbejorro);
  const pasado = Math.min((ahora - abejorro.ultimo) / 1000, 0.1);
  abejorro.ultimo = ahora;

  // Mientras charla con el jugador, se queda quieto (y casi no se oye)
  if (abejorro.fase === "charla") {
    sonarAbejorro(0.25);
    return;
  }

  // Para quien prefiere menos movimiento: el abejorro se queda parado en un lugar visible
  if (prefiereQuietud && (abejorro.fase === "visible" || abejorro.fase === "libre")) {
    ponerAbejorro(58, 22, 0);
    mostrarAbejorro(abejorro.fase === "visible");
    sonarAbejorro(0.4);
    return;
  }

  // Descansando fuera de la pantalla entre una pasada y otra
  if (abejorro.descanso > 0) {
    sonarAbejorro(null);
    abejorro.descanso -= pasado;
    if (abejorro.descanso <= 0) nuevaPasadaAbejorro();
    return;
  }

  // Cuánto ha entrado en la zona visible (negativo = todavía está fuera de la pantalla)
  const adentro = abejorro.direccion < 0 ? (100 + ABEJORRO.margen) - abejorro.x : abejorro.x + ABEJORRO.margen;
  const esperando = abejorro.fase === "oculto" && !guia.hidden && adentro > -25;
  if (abejorro.parada > 0) {
    // Detenido, mostrándose de frente
    abejorro.tiempo += pasado;
    abejorro.parada -= pasado;
    if (abejorro.parada <= 0) {
      abejorroEl.classList.remove("de-frente");
      girarTrasParada(abejorro, abejorroVoltea, ABEJORRO.giroTrasParada);
    }
  } else if (!esperando) {
    abejorro.tiempo += pasado;
    abejorro.x += abejorro.direccion * ABEJORRO.velocidad * pasado;
    if (abejorro.puntoParada !== null && abejorro.fase === "libre") {
      const llego = abejorro.direccion > 0 ? abejorro.x >= abejorro.puntoParada : abejorro.x <= abejorro.puntoParada;
      if (llego) {
        abejorro.puntoParada = null;
        abejorro.parada = numeroEntre(ABEJORRO.paradaMin, ABEJORRO.paradaMax);
        abejorroEl.classList.add("de-frente");
      }
    }
  }

  // Sube y baja suavemente, como el pololo
  const frecuencia = (Math.PI * 2) / ABEJORRO.periodo;
  const fase = frecuencia * abejorro.tiempo + abejorro.fasePeriodo;
  const y = abejorro.alturaBase + ABEJORRO.ondulacion * Math.sin(fase);
  const pendiente = ABEJORRO.ondulacion * frecuencia * Math.cos(fase) / ABEJORRO.velocidad;
  const angulo = abejorro.parada > 0 ? 0 : Math.max(-12, Math.min(12, abejorro.direccion * Math.atan(pendiente) * 180 / Math.PI));
  ponerAbejorro(abejorro.x, y, angulo);

  // Volumen según la distancia a la pantalla
  const fuera = abejorro.x < 0 ? -abejorro.x : (abejorro.x > 100 ? abejorro.x - 100 : 0);
  if (abejorro.fase === "oculto") {
    const lejos = Math.min(1, fuera / (ABEJORRO.margen + ABEJORRO.distanciaInicial));
    sonarAbejorro(ABEJORRO.volumenLejano + (1 - ABEJORRO.volumenLejano) * (1 - lejos));
  } else {
    sonarAbejorro(Math.max(0, 1 - fuera / ABEJORRO.margen));
  }

  // Llegó al borde de la pantalla: por fin aparece volando
  if (abejorro.fase === "oculto" && adentro >= 0) {
    abejorro.fase = "visible";
    mostrarAbejorro(true);
    ponerMision(null);   // sin pista: que la persona lo descubra sola
  }

  const salioDerecha = abejorro.direccion > 0 && abejorro.x > 100 + ABEJORRO.margen;
  const salioIzquierda = abejorro.direccion < 0 && abejorro.x < -ABEJORRO.margen;
  if ((abejorro.fase === "visible" || abejorro.fase === "libre") && (salioDerecha || salioIzquierda)) {
    abejorro.descanso = numeroEntre(ABEJORRO.descansoMin, ABEJORRO.descansoMax);
  }
}

function nuevaPasadaAbejorro() {
  if (Math.random() < 0.35) abejorro.direccion *= -1;
  abejorro.alturaBase = numeroEntre(ABEJORRO.alturaMin, ABEJORRO.alturaMax);
  abejorro.fasePeriodo = numeroEntre(0, Math.PI * 2);
  abejorro.tiempo = 0;
  abejorro.x = abejorro.direccion > 0 ? -ABEJORRO.margen : 100 + ABEJORRO.margen;
  abejorro.puntoParada = (abejorro.fase === "libre" && !prefiereQuietud && Math.random() < ABEJORRO.paradaProb) ? numeroEntre(22, 78) : null;
  abejorroVoltea.classList.toggle("izquierda", abejorro.direccion < 0);
  // Desde la segunda pasada vuelve a verse (ya fuera de la pantalla, sin saltos)
  if (abejorro.fase === "libre") mostrarAbejorro(false);
}

// Clic en el abejorro: sale de frente y se presenta
const sonidoAbejorroApretado = new Audio("assets/sonidos/abejorro-apretado.mp3");
sonidoAbejorroApretado.preload = "auto";
let temporizadorApreton2 = null;

abejorroBoton.addEventListener("click", () => {
  if (abejorro.fase === "libre") {
    // Ya es amigo: al hacerle clic se "aprieta" y suena
    sonidoAbejorroApretado.volume = ajustes.volumenBotones;
    sonidoAbejorroApretado.currentTime = 0;
    sonidoAbejorroApretado.play().catch(() => {});
    abejorroEl.classList.remove("apretado");
    void abejorroEl.offsetWidth;
    abejorroEl.classList.add("apretado");
    clearTimeout(temporizadorApreton2);
    temporizadorApreton2 = setTimeout(() => abejorroEl.classList.remove("apretado"), 450);
    return;
  }
  if (abejorro.fase !== "visible") return;
  abejorro.fase = "charla";
  abejorroEl.classList.remove("de-frente");
  abejorroEl.classList.add("sin-fade");   // desaparece de inmediato, sin atenuarse
  abejorroEl.classList.remove("visible", "clicable");
  abejorroBoton.disabled = true;
  abejorroEl.classList.remove("apretable");
  setTimeout(() => abejorroEl.classList.remove("sin-fade"), 100);
  quitarResaltado();
  ponerGuia("abejorro");
  ponerMision(null);
  iniciarSecuencia(PASOS_ABEJORRO, () => {
    ponerGuia("pololo");
    estado.abejorroListo = true;
    // Se queda por la terraza (ya no hay que hacerle clic)
    // (arranca fuera de la pantalla: no vuelve a verse en el lugar donde se quedó)
    abejorro.fase = "libre";
    abejorro.descanso = 2;
    abejorro.direccion = Math.random() < 0.5 ? -1 : 1;
    abejorroBoton.disabled = false;
    abejorroEl.classList.add("apretable");
    // El diario se ilumina: ahí aparece el nuevo descubrimiento
    descubrirInsecto("abejorro");
    objetivoDiarioActivo = true;
    ponerMision("Abre tu diario de campo: ¡hay un insecto nuevo!");
  });
});


// Cuando el pololo grande aparece a hablar, el pequeñito que vuela al fondo desaparece;
// al despedirse, el pequeñito vuelve a verse
function revisarPoloDelFondo() {
  poloEnGuia = !guia.hidden && !guia.classList.contains("es-abejorro") && !guia.classList.contains("es-chinita") && !guia.classList.contains("es-pulgon") && !guia.classList.contains("es-arana");
  poloVuelo.classList.toggle("oculto-guia", poloEnGuia);
}
new MutationObserver(revisarPoloDelFondo).observe(guia, { attributes: true, attributeFilter: ["hidden", "class"] });


// Versión "de frente" de cada volador: aparece cuando se detienen un momento a mostrarse
function crearFrenteVuelo(capas, claseExtra) {
  const caja = document.createElement("div");
  caja.className = "vuelo-frente";
  caja.setAttribute("aria-hidden", "true");
  const c = document.createElement("div");
  c.className = "guia-capas" + (claseExtra ? " " + claseExtra : "");
  c.append(...capas);
  caja.appendChild(c);
  return caja;
}
poloVuelo.appendChild(crearFrenteVuelo(
  [
    ["capa ala ala-izq", "assets/pololo/pololo-ala-izq.png"],
    ["capa ala ala-der", "assets/pololo/pololo-ala-der.png"],
    ["pololo-cuerpo", "assets/pololo/pololo-cuerpo.png"],
    ["capa parpados", "assets/pololo/pololo-parpados.png"]
  ].map(([clase, ruta]) => {
    const pieza = document.createElement("img");
    pieza.className = clase;
    pieza.src = ruta;
    pieza.alt = "";
    return pieza;
  })
));
abejorroEl.appendChild(crearFrenteVuelo(capasAbejorro(), "capas-abejorro"));


// ---------- Clic sobre el pololo volando: se "aprieta" y suena ----------
const sonidoPoloApretado = new Audio("assets/sonidos/pololo-apretado.mp3");
sonidoPoloApretado.preload = "auto";
let temporizadorApreton = null;

poloVuelo.addEventListener("click", () => {
  sonidoPoloApretado.volume = ajustes.volumenBotones;
  sonidoPoloApretado.currentTime = 0;
  sonidoPoloApretado.play().catch(() => {});
  // Reinicia la animación aunque se haga clic varias veces seguidas
  poloVuelo.classList.remove("apretado");
  void poloVuelo.offsetWidth;
  poloVuelo.classList.add("apretado");
  clearTimeout(temporizadorApreton);
  temporizadorApreton = setTimeout(() => poloVuelo.classList.remove("apretado"), 450);
});

// Un clic sobre la versión "de frente" del abejorro cuenta como clic en el abejorro
abejorroEl.querySelector(".vuelo-frente").addEventListener("click", () => abejorroBoton.click());


// ---------- Mini juego: círculos de luz mientras las plantas crecen ----------
// Aparece un círculo en el piso del balcón con un aro de luz que se va cerrando.
// Si haces clic justo cuando el aro llega al centro, a las plantas que están creciendo
// les faltan 1 segundo menos para terminar. De vez en cuando aparece una hojita: un clic = +1 BP.
const MINIJUEGO_ACTIVO = false;   // pásalo a true para probar el mini juego de círculos (aún en ideas)
const RITMO = {
  cadaMin: 1.8,        // segundos mínimos entre un círculo y el siguiente
  cadaMax: 3.2,        // segundos máximos
  duracionAro: 1.3,    // segundos que tarda el aro en llegar al centro (más alto = más fácil)
  margenAntes: 0.3,    // segundos antes del centro en que todavía vale el clic
  margenDespues: 0.2,  // segundos después del centro en que todavía vale el clic
  restaSegundos: 1,    // segundos que se restan al crecimiento por cada acierto
  probHoja: 0.12,      // probabilidad (0 a 1) de que en vez de un círculo salga una hojita de BP
  vidaHoja: 4.5,       // segundos que la hojita se queda en pantalla
  maxEnPantalla: 2,    // cuántos círculos pueden estar a la vez
  zona: { xMin: 22, xMax: 78, yMin: 35, yMax: 46 }   // dónde aparecen (en cqw)
};

let ritmoActivos = 0;
let ritmoPrimeraVez = true;   // la primera vez se muestra una pista

function ritmoPuedeJugar() {
  if (!MINIJUEGO_ACTIVO) return false;
  if (document.hidden || !estado.tutorialTerminado) return false;
  if (!guia.hidden || !tienda.hidden || !fichaCapa.hidden || !encicloPanel.hidden || !panelConfig.hidden) return false;
  if (escena.offsetParent === null) return false;
  return MACETAS.some(plantaCreciendo);
}

function plantaCreciendo(maceta) {
  return Boolean(maceta.especie) && !maceta.pausada && !maceta.terminada && maceta.progreso < 1;
}

function ritmoPosicion() {
  const z = RITMO.zona;
  return {
    x: z.xMin + Math.random() * (z.xMax - z.xMin),
    y: z.yMin + Math.random() * (z.yMax - z.yMin)
  };
}

function ritmoAviso(texto, x, y, clase) {
  const aviso = document.createElement("div");
  aviso.className = "ritmo-aviso " + (clase || "");
  aviso.textContent = texto;
  aviso.style.left = x + "cqw";
  aviso.style.top = (y - 6) + "cqw";
  escena.appendChild(aviso);
  setTimeout(() => aviso.remove(), 1200);
}

// Adelanta el crecimiento de todas las plantas que están creciendo
function adelantarCrecimiento(segundos) {
  const paso = (segundos * 1000) / CRECIMIENTO.duracion;
  MACETAS.forEach((maceta) => {
    if (!plantaCreciendo(maceta)) return;
    // Sin regar, nunca pasa de la etapa de sed (así no se salta el riego)
    const techo = maceta.regada ? 1 : CRECIMIENTO.etapaSed - 0.005;
    maceta.progreso = Math.min(techo, maceta.progreso + paso);
    dibujarBarra(maceta);
  });
}

function ritmoCrearCirculo() {
  const { x, y } = ritmoPosicion();
  const inicio = performance.now();
  const punto = document.createElement("button");
  punto.type = "button";
  punto.className = "ritmo-punto";
  punto.style.left = x + "cqw";
  punto.style.top = y + "cqw";
  punto.setAttribute("data-sin-clic", "");
  punto.setAttribute("aria-label", "Círculo de luz: haz clic cuando el aro llegue al centro");
  const aro = document.createElement("span");
  aro.className = "ritmo-aro";
  aro.style.animationDuration = RITMO.duracionAro + "s";
  punto.appendChild(aro);
  if (ritmoPrimeraVez) {
    const pista = document.createElement("span");
    pista.className = "ritmo-pista";
    pista.textContent = "Clic cuando el aro llegue al centro";
    punto.appendChild(pista);
  }
  escena.appendChild(punto);
  ritmoActivos++;

  let resuelto = false;
  const cerrar = (clase) => {
    if (resuelto) return;
    resuelto = true;
    ritmoActivos--;
    punto.classList.add(clase);
    setTimeout(() => punto.remove(), 450);
  };

  punto.addEventListener("click", () => {
    if (resuelto) return;
    const t = (performance.now() - inicio) / 1000;
    const bien = t >= RITMO.duracionAro - RITMO.margenAntes && t <= RITMO.duracionAro + RITMO.margenDespues;
    if (bien) {
      ritmoPrimeraVez = false;
      adelantarCrecimiento(RITMO.restaSegundos);
      sonarPlop();
      ritmoAviso("-" + RITMO.restaSegundos + " s", x, y, "bien");
      cerrar("acierto");
    } else {
      cerrar("fallo");
    }
  });
  setTimeout(() => cerrar("fallo"), (RITMO.duracionAro + RITMO.margenDespues + 0.15) * 1000);
}

function ritmoCrearHoja() {
  const { x, y } = ritmoPosicion();
  const hoja = document.createElement("button");
  hoja.type = "button";
  hoja.className = "ritmo-hoja";
  hoja.style.left = x + "cqw";
  hoja.style.top = y + "cqw";
  hoja.setAttribute("data-sin-clic", "");
  hoja.setAttribute("aria-label", "Hojita de BichiPesos: haz clic para ganar 1 BP");
  hoja.innerHTML = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M6 34C6 16 16 6 34 6c0 18-10 28-28 28Z" fill="#8DAD4E" stroke="#36600C" stroke-width="2.5" stroke-linejoin="round"/><path d="M8 32C16 24 22 18 30 10" fill="none" stroke="#36600C" stroke-width="2.5" stroke-linecap="round"/></svg><span>+1</span>';
  escena.appendChild(hoja);
  ritmoActivos++;
  let resuelta = false;
  const cerrar = (clase) => {
    if (resuelta) return;
    resuelta = true;
    ritmoActivos--;
    hoja.classList.add(clase);
    setTimeout(() => hoja.remove(), 450);
  };
  hoja.addEventListener("click", () => {
    if (resuelta) return;
    estado.monedas += 1;
    mostrarMonedas();
    animarSaldo(1);
    sonarPlop();
    cerrar("acierto");
  });
  setTimeout(() => cerrar("fallo"), RITMO.vidaHoja * 1000);
}

function ritmoSiguiente() {
  if (ritmoPuedeJugar() && ritmoActivos < RITMO.maxEnPantalla) {
    if (Math.random() < RITMO.probHoja) ritmoCrearHoja();
    else ritmoCrearCirculo();
  }
  const espera = RITMO.cadaMin + Math.random() * (RITMO.cadaMax - RITMO.cadaMin);
  setTimeout(ritmoSiguiente, espera * 1000);
}
setTimeout(ritmoSiguiente, 4000);


// ---------- A veces, un insecto apretado suelta 1 BP ----------
const PROB_BP_INSECTO = 0.005;  // probabilidad (0 a 1) de que un clic sobre un insecto suelte 1 BP (0.005 = 0,5%)

function soltarBPDesde(elemento) {
  if (!estado.tutorialTerminado || Math.random() >= PROB_BP_INSECTO) return;
  const r = elemento.getBoundingClientRect();
  const e = escena.getBoundingClientRect();
  const x = ((r.left + r.width / 2) - e.left) / e.width * 100;
  const y = ((r.top + r.height / 2) - e.top) / e.width * 100;
  const moneda = document.createElement("img");
  moneda.src = "assets/iconos/icono-bichipeso.png";
  moneda.alt = "";
  moneda.className = "bp-cae";
  moneda.style.left = x + "cqw";
  moneda.style.top = y + "cqw";
  escena.appendChild(moneda);
  setTimeout(() => moneda.remove(), 1300);
  ritmoAviso("+1 BP", x, y - 2, "bien");
  estado.monedas += 1;
  mostrarMonedas();
  animarSaldo(1);
}
poloVuelo.addEventListener("click", () => soltarBPDesde(poloVuelo));
abejorroBoton.addEventListener("click", () => { if (abejorro.fase === "libre") soltarBPDesde(abejorroEl); });

// ---------- Chinita chilena ----------
// Al plantar la tercera planta (cualquiera): se oye un zumbido suave, la chinita entra volando
// y aparece. Hay que hacerle clic para que se presente.
const chinitaEl = document.getElementById("chinita-vuelo");
const chinitaVoltea = document.getElementById("chinita-voltea");
const chinitaBoton = document.getElementById("chinita-boton");

// Ajustes que puedes cambiar (distancias en cqw, tiempos en segundos)
const CHINITA = {
  velocidad: 4.5,        // qué tan rápido vuela (más alto = más rápido)
  alturaMin: 20,
  alturaMax: 38,
  ondulacion: 3.5,
  periodo: 6,
  margen: 14,            // qué tanto sale de la pantalla antes de desaparecer
  distanciaInicial: 80,  // desde qué tan lejos (fuera de la pantalla) empieza a acercarse
  volumenLejano: 0.2,    // volumen del zumbido cuando aún está muy lejos (0 a 1)
  esperaTrasPlantar: 6,  // segundos entre que se planta la tercera planta y empieza a oírse su zumbido
  descansoMin: 2,
  descansoMax: 5,
  paradaProb: 0.2,       // probabilidad (0 a 1) de que en una pasada se detenga a mostrarse de frente
  paradaMin: 3,
  paradaMax: 5,
  giroTrasParada: 0.4    // probabilidad (0 a 1) de que, al volver a moverse tras quedarse quieto, cambie de rumbo y se devuelva
};

const chinita = {
  fase: "inactivo",      // inactivo, oculto, visible, charla, libre
  direccion: -1,
  x: 0,
  alturaBase: 24,
  fasePeriodo: 0,
  tiempo: 0,
  descanso: 0,
  ultimo: 0,
  puntoParada: null,
  parada: 0
};

function ponerChinita(x, y, angulo) {
  chinitaEl.style.transform =
    "translate(" + x.toFixed(2) + "cqw, " + y.toFixed(2) + "cqw) rotate(" + angulo.toFixed(1) + "deg)";
}

// Volumen del zumbido: 0 a 1 según qué tan cerca está
function sonarChinita(cercania) {
  if (!sonidoPermitido || cercania === null) {
    if (!sonidoChinita.paused) sonidoChinita.pause();
    return;
  }
  const volumen = Math.min(1, ajustes.volumenAleteo * GANANCIA_CHINITA * cercania);
  sonidoChinita.volume = volumen;
  if (volumen > 0.003) {
    if (sonidoChinita.paused) sonidoChinita.play().catch(() => {});
  } else if (!sonidoChinita.paused) {
    sonidoChinita.pause();
  }
}

function mostrarChinita(clicable) {
  chinitaEl.classList.add("visible");
  chinitaEl.classList.toggle("clicable", clicable);
  chinitaBoton.disabled = !(clicable || chinita.fase === "libre");
}

function volarChinita(ahora) {
  if (chinita.fase === "inactivo") return;
  requestAnimationFrame(volarChinita);
  const pasado = Math.min((ahora - chinita.ultimo) / 1000, 0.1);
  chinita.ultimo = ahora;

  // Mientras charla con el jugador, se queda quieto (y casi no se oye)
  if (chinita.fase === "charla") {
    sonarChinita(0.25);
    return;
  }

  // Para quien prefiere menos movimiento: el chinita se queda parado en un lugar visible
  if (prefiereQuietud && (chinita.fase === "visible" || chinita.fase === "libre")) {
    ponerChinita(58, 22, 0);
    mostrarChinita(chinita.fase === "visible");
    sonarChinita(0.4);
    return;
  }

  // Descansando fuera de la pantalla entre una pasada y otra
  if (chinita.descanso > 0) {
    sonarChinita(null);
    chinita.descanso -= pasado;
    if (chinita.descanso <= 0) nuevaPasadaChinita();
    return;
  }

  // Cuánto ha entrado en la zona visible (negativo = todavía está fuera de la pantalla)
  const adentro = chinita.direccion < 0 ? (100 + CHINITA.margen) - chinita.x : chinita.x + CHINITA.margen;
  const esperando = chinita.fase === "oculto" && !guia.hidden && adentro > -25;
  if (chinita.parada > 0) {
    // Detenido, mostrándose de frente
    chinita.tiempo += pasado;
    chinita.parada -= pasado;
    if (chinita.parada <= 0) {
      chinitaEl.classList.remove("de-frente");
      girarTrasParada(chinita, chinitaVoltea, CHINITA.giroTrasParada);
    }
  } else if (!esperando) {
    chinita.tiempo += pasado;
    chinita.x += chinita.direccion * CHINITA.velocidad * pasado;
    if (chinita.puntoParada !== null && chinita.fase === "libre") {
      const llego = chinita.direccion > 0 ? chinita.x >= chinita.puntoParada : chinita.x <= chinita.puntoParada;
      if (llego) {
        chinita.puntoParada = null;
        chinita.parada = numeroEntre(CHINITA.paradaMin, CHINITA.paradaMax);
        chinitaEl.classList.add("de-frente");
      }
    }
  }

  // Sube y baja suavemente, como el pololo
  const frecuencia = (Math.PI * 2) / CHINITA.periodo;
  const fase = frecuencia * chinita.tiempo + chinita.fasePeriodo;
  const y = chinita.alturaBase + CHINITA.ondulacion * Math.sin(fase);
  const pendiente = CHINITA.ondulacion * frecuencia * Math.cos(fase) / CHINITA.velocidad;
  const angulo = chinita.parada > 0 ? 0 : Math.max(-12, Math.min(12, chinita.direccion * Math.atan(pendiente) * 180 / Math.PI));
  ponerChinita(chinita.x, y, angulo);

  // Volumen según la distancia a la pantalla
  const fuera = chinita.x < 0 ? -chinita.x : (chinita.x > 100 ? chinita.x - 100 : 0);
  if (chinita.fase === "oculto") {
    const lejos = Math.min(1, fuera / (CHINITA.margen + CHINITA.distanciaInicial));
    sonarChinita(CHINITA.volumenLejano + (1 - CHINITA.volumenLejano) * (1 - lejos));
  } else {
    sonarChinita(Math.max(0, 1 - fuera / CHINITA.margen));
  }

  // Llegó al borde de la pantalla: por fin aparece volando
  if (chinita.fase === "oculto" && adentro >= 0) {
    chinita.fase = "visible";
    mostrarChinita(true);
    ponerMision(null);   // sin pista: que la persona lo descubra sola
  }

  const salioDerecha = chinita.direccion > 0 && chinita.x > 100 + CHINITA.margen;
  const salioIzquierda = chinita.direccion < 0 && chinita.x < -CHINITA.margen;
  if ((chinita.fase === "visible" || chinita.fase === "libre") && (salioDerecha || salioIzquierda)) {
    chinita.descanso = numeroEntre(CHINITA.descansoMin, CHINITA.descansoMax);
  }
}

function nuevaPasadaChinita() {
  if (Math.random() < 0.35) chinita.direccion *= -1;
  chinita.alturaBase = numeroEntre(CHINITA.alturaMin, CHINITA.alturaMax);
  chinita.fasePeriodo = numeroEntre(0, Math.PI * 2);
  chinita.tiempo = 0;
  chinita.x = chinita.direccion > 0 ? -CHINITA.margen : 100 + CHINITA.margen;
  chinita.puntoParada = (chinita.fase === "libre" && !prefiereQuietud && Math.random() < CHINITA.paradaProb) ? numeroEntre(22, 78) : null;
  chinitaVoltea.classList.toggle("izquierda", chinita.direccion < 0);
  // Desde la segunda pasada vuelve a verse (ya fuera de la pantalla, sin saltos)
  if (chinita.fase === "libre") mostrarChinita(false);
}

// La chinita llega sola: no hace falta que nadie la anuncie
const PASOS_CHINITA = [
  { texto: "¡Holi! Me descubriste en tu terraza, ¡muy bien! Tus flores son muy lindas..." },
  { texto: "Decidido, ¡aquí me quedaré!" }
];

function iniciarEventoChinita() {
  if (chinita.fase !== "inactivo" || estado.chinitaListo) return;
  chinita.fase = "oculto";
  chinita.direccion = Math.random() < 0.5 ? -1 : 1;
  chinita.x = chinita.direccion < 0
    ? 100 + CHINITA.margen + CHINITA.distanciaInicial
    : -CHINITA.margen - CHINITA.distanciaInicial;
  chinita.alturaBase = numeroEntre(CHINITA.alturaMin, CHINITA.alturaMax);
  chinita.fasePeriodo = numeroEntre(0, Math.PI * 2);
  chinita.tiempo = 0;
  chinitaVoltea.classList.toggle("izquierda", chinita.direccion < 0);
  chinitaEl.hidden = false;
  chinita.ultimo = performance.now();
  requestAnimationFrame(volarChinita);
}

// Clic sobre la chinita
const sonidoChinitaApretada = new Audio("assets/sonidos/chinita-apretada.mp3");
sonidoChinitaApretada.preload = "auto";
let temporizadorApreton3 = null;

chinitaBoton.addEventListener("click", () => {
  if (chinita.fase === "libre") {
    // Ya es amiga: al hacerle clic se "aprieta" y suena
    sonidoChinitaApretada.volume = ajustes.volumenBotones;
    sonidoChinitaApretada.currentTime = 0;
    sonidoChinitaApretada.play().catch(() => {});
    chinitaEl.classList.remove("apretado");
    void chinitaEl.offsetWidth;
    chinitaEl.classList.add("apretado");
    clearTimeout(temporizadorApreton3);
    temporizadorApreton3 = setTimeout(() => chinitaEl.classList.remove("apretado"), 450);
    soltarBPDesde(chinitaEl);
    return;
  }
  if (chinita.fase !== "visible") return;
  chinita.fase = "charla";
  chinitaEl.classList.remove("de-frente");
  chinitaEl.classList.add("sin-fade");
  chinitaEl.classList.remove("visible", "clicable");
  chinitaBoton.disabled = true;
  chinitaEl.classList.remove("apretable");
  setTimeout(() => chinitaEl.classList.remove("sin-fade"), 100);
  quitarResaltado();
  ponerGuia("chinita");
  iniciarSecuencia(PASOS_CHINITA, () => {
    ponerGuia("pololo");
    estado.chinitaListo = true;
    // Se queda por la terraza (arranca fuera de la pantalla)
    chinita.fase = "libre";
    chinita.descanso = 2;
    chinita.direccion = Math.random() < 0.5 ? -1 : 1;
    chinitaBoton.disabled = false;
    chinitaEl.classList.add("apretable");
    // El diario se ilumina: ahí aparece el nuevo descubrimiento
    descubrirInsecto("chinita");
  });
});

// Un clic sobre la versión "de frente" de la chinita cuenta como clic en la chinita
chinitaEl.appendChild(crearFrenteVuelo(capasChinita(), "capas-chinita"));
chinitaEl.querySelector(".vuelo-frente").addEventListener("click", () => chinitaBoton.click());


// ---------- Pulgón verde ----------
// Al plantar la cuarta planta (cualquiera): se oye un zumbido suave, el pulgón entra volando
// y aparece. Hay que hacerle clic para que se presente.
const pulgonEl = document.getElementById("pulgon-vuelo");
const pulgonVoltea = document.getElementById("pulgon-voltea");
const pulgonBoton = document.getElementById("pulgon-boton");

// Ajustes que puedes cambiar (distancias en cqw, tiempos en segundos)
const PULGON = {
  velocidad: 4,
  radioMiedo: 26,        // a qué distancia (en cqw, la pantalla mide 100) la chinita lo asusta; más chico = escapa más tarde
  huida: 1.5,            // cuánto más rápido vuela cuando escapa de la chinita (1 = igual que siempre)
  alturaMin: 20,
  alturaMax: 38,
  ondulacion: 3.5,
  periodo: 6,
  margen: 11,            // qué tanto sale de la pantalla antes de desaparecer
  distanciaInicial: 80,  // desde qué tan lejos (fuera de la pantalla) empieza a acercarse
  volumenLejano: 0.2,    // volumen del zumbido cuando aún está muy lejos (0 a 1)
  esperaTrasPlantar: 6,  // segundos entre que se planta la cuarta planta y empieza a oírse su zumbido
  descansoMin: 2,
  descansoMax: 5,
  paradaProb: 0.2,       // probabilidad (0 a 1) de que en una pasada se detenga a mostrarse de frente
  paradaMin: 3,
  paradaMax: 5,
  giroTrasParada: 0.4    // probabilidad (0 a 1) de que, al volver a moverse tras quedarse quieto, cambie de rumbo y se devuelva
};

const pulgon = {
  fase: "inactivo",      // inactivo, oculto, visible, charla, libre
  direccion: -1,
  x: 0,
  alturaBase: 24,
  fasePeriodo: 0,
  tiempo: 0,
  descanso: 0,
  ultimo: 0,
  puntoParada: null,
  parada: 0
};

function ponerPulgon(x, y, angulo) {
  pulgonEl.style.transform =
    "translate(" + x.toFixed(2) + "cqw, " + y.toFixed(2) + "cqw) rotate(" + angulo.toFixed(1) + "deg)";
}

// Volumen del zumbido: 0 a 1 según qué tan cerca está
function sonarPulgon(cercania) {
  if (!sonidoPermitido || cercania === null) {
    if (!sonidoPulgon.paused) sonidoPulgon.pause();
    return;
  }
  const volumen = Math.min(1, ajustes.volumenAleteo * GANANCIA_PULGON * cercania);
  sonidoPulgon.volume = volumen;
  if (volumen > 0.003) {
    if (sonidoPulgon.paused) sonidoPulgon.play().catch(() => {});
  } else if (!sonidoPulgon.paused) {
    sonidoPulgon.pause();
  }
}

function mostrarPulgon(clicable) {
  pulgonEl.classList.add("visible");
  pulgonEl.classList.toggle("clicable", clicable);
  pulgonBoton.disabled = !(clicable || pulgon.fase === "libre");
}

// ¿La chinita lo ve? El pulgón escapa solo cuando la chinita está cerca y mirando hacia él
// (siempre huye hacia el lado contrario de donde está ella), un poco más rápido.
function estaEnPantalla(x) { return x > -2 && x < 102; }
function pulgonHuyeDeChinita() {
  const chinitaVuela = (chinita.fase === "visible" || chinita.fase === "libre") && chinita.descanso <= 0 && estaEnPantalla(chinita.x);
  const pulgonVuela = (pulgon.fase === "visible" || pulgon.fase === "libre") && pulgon.descanso <= 0 && estaEnPantalla(pulgon.x);
  let huye = false;
  if (chinitaVuela && pulgonVuela) {
    const distancia = Math.abs(pulgon.x - chinita.x);
    const haciaEl = (pulgon.x - chinita.x) * chinita.direccion > 0;   // la chinita va mirando hacia donde está el pulgón
    const laVe = chinita.parada > 0 || haciaEl;                        // (si está quieta de frente, también lo ve)
    // Al empezar a huir hace falta que esté dentro del radio y lo vea; una vez huyendo, sigue hasta estar bien lejos
    huye = pulgon.huyendo ? distancia < PULGON.radioMiedo * 1.4 : (distancia < PULGON.radioMiedo && laVe);
  }
  if (!huye) {
    pulgon.huyendo = false;
    return false;
  }
  const nueva = pulgon.x >= chinita.x ? 1 : -1;
  const cambioDeLado = nueva !== pulgon.direccion;
  if (cambioDeLado) {
    pulgon.direccion = nueva;
    pulgonVoltea.classList.toggle("izquierda", nueva < 0);
  }
  // Un saltito de susto cuando empieza a escapar
  if (!pulgon.huyendo || cambioDeLado) {
    pulgonBoton.classList.remove("susto");
    void pulgonBoton.offsetWidth;
    pulgonBoton.classList.add("susto");
  }
  pulgon.huyendo = true;
  // Si estaba parado mostrándose de frente, sale volando
  if (pulgon.parada > 0) {
    pulgon.parada = 0;
    pulgonEl.classList.remove("de-frente");
  }
  pulgon.puntoParada = null;
  return true;
}

function volarPulgon(ahora) {
  if (pulgon.fase === "inactivo") return;
  requestAnimationFrame(volarPulgon);
  const pasado = Math.min((ahora - pulgon.ultimo) / 1000, 0.1);
  pulgon.ultimo = ahora;

  // Mientras charla con el jugador, se queda quieto (y casi no se oye)
  if (pulgon.fase === "charla") {
    sonarPulgon(0.25);
    return;
  }

  // Para quien prefiere menos movimiento: el pulgón se queda parado en un lugar visible
  if (prefiereQuietud && (pulgon.fase === "visible" || pulgon.fase === "libre")) {
    ponerPulgon(58, 22, 0);
    mostrarPulgon(pulgon.fase === "visible");
    sonarPulgon(0.4);
    return;
  }

  // Descansando fuera de la pantalla entre una pasada y otra
  if (pulgon.descanso > 0) {
    sonarPulgon(null);
    pulgon.descanso -= pasado;
    if (pulgon.descanso <= 0) nuevaPasadaPulgon();
    return;
  }

  // Si la chinita (que se lo come) anda volando por la pantalla, el pulgón escapa en dirección contraria, un poco más rápido
  const huyendo = pulgonHuyeDeChinita();
  const velocidadPulgon = PULGON.velocidad * (huyendo ? PULGON.huida : 1);

  // Cuánto ha entrado en la zona visible (negativo = todavía está fuera de la pantalla)
  const adentro = pulgon.direccion < 0 ? (100 + PULGON.margen) - pulgon.x : pulgon.x + PULGON.margen;
  const esperando = pulgon.fase === "oculto" && !guia.hidden && adentro > -25;
  if (pulgon.parada > 0) {
    // Detenido, mostrándose de frente
    pulgon.tiempo += pasado;
    pulgon.parada -= pasado;
    if (pulgon.parada <= 0) {
      pulgonEl.classList.remove("de-frente");
      girarTrasParada(pulgon, pulgonVoltea, PULGON.giroTrasParada);
    }
  } else if (!esperando) {
    pulgon.tiempo += pasado;
    pulgon.x += pulgon.direccion * velocidadPulgon * pasado;
    if (pulgon.puntoParada !== null && pulgon.fase === "libre") {
      const llego = pulgon.direccion > 0 ? pulgon.x >= pulgon.puntoParada : pulgon.x <= pulgon.puntoParada;
      if (llego) {
        pulgon.puntoParada = null;
        pulgon.parada = numeroEntre(PULGON.paradaMin, PULGON.paradaMax);
        pulgonEl.classList.add("de-frente");
      }
    }
  }

  // Sube y baja suavemente, como el pololo
  const frecuencia = (Math.PI * 2) / PULGON.periodo;
  const fase = frecuencia * pulgon.tiempo + pulgon.fasePeriodo;
  const y = pulgon.alturaBase + PULGON.ondulacion * Math.sin(fase);
  const pendiente = PULGON.ondulacion * frecuencia * Math.cos(fase) / velocidadPulgon;
  const angulo = pulgon.parada > 0 ? 0 : Math.max(-12, Math.min(12, pulgon.direccion * Math.atan(pendiente) * 180 / Math.PI));
  ponerPulgon(pulgon.x, y, angulo);

  // Volumen según la distancia a la pantalla
  const fuera = pulgon.x < 0 ? -pulgon.x : (pulgon.x > 100 ? pulgon.x - 100 : 0);
  if (pulgon.fase === "oculto") {
    const lejos = Math.min(1, fuera / (PULGON.margen + PULGON.distanciaInicial));
    sonarPulgon(PULGON.volumenLejano + (1 - PULGON.volumenLejano) * (1 - lejos));
  } else {
    sonarPulgon(Math.max(0, 1 - fuera / PULGON.margen));
  }

  // Llegó al borde de la pantalla: por fin aparece volando
  if (pulgon.fase === "oculto" && adentro >= 0) {
    pulgon.fase = "visible";
    mostrarPulgon(true);
    ponerMision(null);   // sin pista: que la persona lo descubra sola
  }

  const salioDerecha = pulgon.direccion > 0 && pulgon.x > 100 + PULGON.margen;
  const salioIzquierda = pulgon.direccion < 0 && pulgon.x < -PULGON.margen;
  if ((pulgon.fase === "visible" || pulgon.fase === "libre") && (salioDerecha || salioIzquierda)) {
    pulgon.descanso = numeroEntre(PULGON.descansoMin, PULGON.descansoMax);
  }
}

function nuevaPasadaPulgon() {
  if (Math.random() < 0.35) pulgon.direccion *= -1;
  pulgon.alturaBase = numeroEntre(PULGON.alturaMin, PULGON.alturaMax);
  pulgon.fasePeriodo = numeroEntre(0, Math.PI * 2);
  pulgon.tiempo = 0;
  pulgon.x = pulgon.direccion > 0 ? -PULGON.margen : 100 + PULGON.margen;
  pulgon.puntoParada = (pulgon.fase === "libre" && !prefiereQuietud && Math.random() < PULGON.paradaProb) ? numeroEntre(22, 78) : null;
  pulgonVoltea.classList.toggle("izquierda", pulgon.direccion < 0);
  // Desde la segunda pasada vuelve a verse (ya fuera de la pantalla, sin saltos)
  if (pulgon.fase === "libre") mostrarPulgon(false);
}

// El pulgón llega solo: no hace falta que nadie la anuncie
const PASOS_PULGON = [
  { texto: "¡Hola hola! Soy el pulgón verde. Me gusta chupar la savia de las plantas... ¡y tus plantas se ven muy bien! Ñam ñam." }
];

function iniciarEventoPulgon() {
  if (pulgon.fase !== "inactivo" || estado.pulgonListo) return;
  pulgon.fase = "oculto";
  pulgon.direccion = Math.random() < 0.5 ? -1 : 1;
  pulgon.x = pulgon.direccion < 0
    ? 100 + PULGON.margen + PULGON.distanciaInicial
    : -PULGON.margen - PULGON.distanciaInicial;
  pulgon.alturaBase = numeroEntre(PULGON.alturaMin, PULGON.alturaMax);
  pulgon.fasePeriodo = numeroEntre(0, Math.PI * 2);
  pulgon.tiempo = 0;
  pulgonVoltea.classList.toggle("izquierda", pulgon.direccion < 0);
  pulgonEl.hidden = false;
  pulgon.ultimo = performance.now();
  requestAnimationFrame(volarPulgon);
}

// Clic sobre el pulgón
const sonidoPulgonApretada = new Audio("assets/sonidos/pulgon-apretada.mp3");
sonidoPulgonApretada.preload = "auto";
let temporizadorApretonPulgon = null;

pulgonBoton.addEventListener("click", () => {
  if (pulgon.fase === "libre") {
    // Ya es amiga: al hacerle clic se "aprieta" y suena
    sonidoPulgonApretada.volume = ajustes.volumenBotones;
    sonidoPulgonApretada.currentTime = 0;
    sonidoPulgonApretada.play().catch(() => {});
    pulgonEl.classList.remove("apretado");
    void pulgonEl.offsetWidth;
    pulgonEl.classList.add("apretado");
    clearTimeout(temporizadorApretonPulgon);
    temporizadorApretonPulgon = setTimeout(() => pulgonEl.classList.remove("apretado"), 450);
    soltarBPDesde(pulgonEl);
    return;
  }
  if (pulgon.fase !== "visible") return;
  pulgon.fase = "charla";
  pulgonEl.classList.remove("de-frente");
  pulgonEl.classList.add("sin-fade");
  pulgonEl.classList.remove("visible", "clicable");
  pulgonBoton.disabled = true;
  pulgonEl.classList.remove("apretable");
  setTimeout(() => pulgonEl.classList.remove("sin-fade"), 100);
  quitarResaltado();
  ponerGuia("pulgon");
  iniciarSecuencia(PASOS_PULGON, () => {
    ponerGuia("pololo");
    estado.pulgonListo = true;
    // Se queda por la terraza (arranca fuera de la pantalla)
    pulgon.fase = "libre";
    pulgon.descanso = 2;
    pulgon.direccion = Math.random() < 0.5 ? -1 : 1;
    pulgonBoton.disabled = false;
    pulgonEl.classList.add("apretable");
    // El diario se ilumina: ahí aparece el nuevo descubrimiento
    descubrirInsecto("pulgon");
  });
});

// Un clic sobre la versión "de frente" de el pulgón cuenta como clic en el pulgón
pulgonEl.appendChild(crearFrenteVuelo(capasPulgon(), "capas-pulgon"));
pulgonEl.querySelector(".vuelo-frente").addEventListener("click", () => pulgonBoton.click());


// =====================================================================
// ---------- Guardar y continuar la partida (en este computador) ----------
// =====================================================================
// El navegador guarda el progreso en este computador (localStorage). Solo se guarda cuando el tutorial ya terminó:
// si alguien cierra el juego a mitad del tutorial, la próxima vez parte de cero (es corto).
// El tiempo corre aunque el juego esté cerrado: al volver, las plantas siguieron creciendo o se secaron.
const CLAVE_PARTIDA = "bichi-partida-v1";
let restaurando = false;   // true mientras se arma la partida guardada (no se guarda en ese momento)
let reiniciando = false;   // true al apretar "Empezar de nuevo" (para que no se vuelva a guardar al salir)

// Lo que NO se guarda: objetos que el jugador tiene "en la mano" en este instante
const NO_GUARDAR = ["semillaSeleccionada", "regaderaSeleccionada", "esponjaSeleccionada", "puedePlantar"];

function leerPartida() {
  try {
    const texto = localStorage.getItem(CLAVE_PARTIDA);
    if (!texto) return null;
    const datos = JSON.parse(texto);
    return datos && datos.version === 1 && datos.estado && datos.estado.tutorialTerminado ? datos : null;
  } catch (e) {
    return null;
  }
}

function guardarPartida() {
  if (!estado.tutorialTerminado || restaurando || reiniciando) return;
  try {
    const copia = {};
    Object.keys(estado).forEach((clave) => { if (!NO_GUARDAR.includes(clave)) copia[clave] = estado[clave]; });
    const datos = {
      version: 1,
      guardadoEn: Date.now(),
      estado: copia,
      insectosDescubiertos: insectosDescubiertos.slice(),
      insectosNuevos: insectosNuevos.slice(),
      macetas: MACETAS.map((m) => ({
        especie: m.especie, etapa: m.etapa, progreso: m.progreso, pausada: m.pausada, regada: m.regada,
        terminada: m.terminada, hastaMarchitar: m.hastaMarchitar === undefined ? null : m.hastaMarchitar,
        extra: Boolean(m.extra), sinTierra: Boolean(m.sinTierra),
        lugar: m.extra ? LUGARES_MACETAS.findIndex((l) => l.x === m.x && l.y === m.y) : null
      }))
    };
    localStorage.setItem(CLAVE_PARTIDA, JSON.stringify(datos));
  } catch (e) {
    // Si el navegador no deja guardar (modo privado, disco lleno...), el juego sigue funcionando igual
  }
}

setInterval(guardarPartida, 3000);
document.addEventListener("visibilitychange", () => { if (document.hidden) guardarPartida(); });
window.addEventListener("pagehide", guardarPartida);

// Cuánto avanzó cada planta mientras el juego estaba cerrado (mismas reglas que el reloj normal)
function simularAusencia(maceta, ms) {
  if (!maceta.especie) return;
  let resto = ms;
  if (!maceta.terminada && !maceta.pausada) {
    const meta = maceta.regada ? 1 : CRECIMIENTO.etapaSed;
    const falta = Math.max(0, meta - maceta.progreso) * CRECIMIENTO.duracion;
    if (resto >= falta) {
      maceta.progreso = meta;
      resto -= falta;
      if (meta >= 1) {
        maceta.terminada = true;
        maceta.hastaMarchitar = CRECIMIENTO.marchitarDespues;
        maceta.etapa = "grande";
      } else {
        maceta.pausada = true;
        maceta.etapa = "sed";
      }
    } else {
      maceta.progreso += resto / CRECIMIENTO.duracion;
      resto = 0;
    }
  }
  if (maceta.terminada && maceta.etapa === "grande") {
    maceta.hastaMarchitar = (maceta.hastaMarchitar === null ? CRECIMIENTO.marchitarDespues : maceta.hastaMarchitar) - resto;
    if (maceta.hastaMarchitar <= 0) maceta.etapa = "marchita";
  }
}

// Dibuja la maceta según su estado ya calculado
function pintarMacetaRestaurada(maceta) {
  if (!maceta.especie) return;
  if (maceta.terminada) {
    maceta.barra.hidden = true;
    if (maceta.etapa === "grande") mostrarPlanta(maceta, "grande");
    else marchitar(maceta);
  } else {
    maceta.barra.hidden = false;
    dibujarBarra(maceta);
    if (maceta.pausada) darSed(maceta);
    else mostrarPlanta(maceta, maceta.etapa === "ninguna" ? ESPECIES[maceta.especie].etapaInicial : maceta.etapa);
  }
}

// Un insecto que ya era amigo vuelve a volar libre por la terraza (arranca fuera de la pantalla)
function volverAVolarLibre(insecto, elemento, voltea, boton, motor) {
  insecto.fase = "libre";
  insecto.descanso = 2;
  insecto.direccion = Math.random() < 0.5 ? -1 : 1;
  insecto.x = insecto.direccion < 0 ? 120 : -20;
  insecto.alturaBase = numeroEntre(16, 34);
  insecto.fasePeriodo = numeroEntre(0, Math.PI * 2);
  insecto.tiempo = 0;
  insecto.puntoParada = null;
  insecto.parada = 0;
  voltea.classList.toggle("izquierda", insecto.direccion < 0);
  elemento.hidden = false;
  boton.disabled = false;
  elemento.classList.add("apretable");
  insecto.ultimo = performance.now();
  requestAnimationFrame(motor);
}

// Arma la partida guardada. Devuelve true si había una (y entonces no se hace el tutorial)
function restaurarPartida() {
  const datos = leerPartida();
  if (!datos) return false;
  restaurando = true;
  try {
    Object.assign(estado, datos.estado);
    estado.semillaSeleccionada = null;
    estado.regaderaSeleccionada = false;
    estado.esponjaSeleccionada = false;
    estado.puedePlantar = false;
    insectosDescubiertos.splice(0, insectosDescubiertos.length, ...(datos.insectosDescubiertos || []));
    insectosNuevos.splice(0, insectosNuevos.length, ...(datos.insectosNuevos || []));

    // El balcón ya está limpio y la regadera ya se tomó
    lienzo.hidden = true;
    barraLimpieza.hidden = true;
    slotEsponja.hidden = true;
    slotEsponja.disabled = true;
    zonaRegadera.hidden = true;
    zonaRegadera.disabled = true;
    vaciarMesonDeRegadera(false);
    botonTienda.disabled = false;
    activarEnciclopedia();
    if (insectosNuevos.length) {
      botonEnciclo.classList.add("tintinea");
      botonEnciclo.setAttribute("aria-label", "Diario de campo: ¡hay un insecto nuevo!");
    }

    // Las dos macetas del tutorial, de pie
    MACETAS.slice(0, 2).forEach((m) => {
      m.levantada = true;
      m.sprite.disabled = true;
      m.sprite.classList.remove("activa", "caida", "levantando");
      m.sombra.classList.remove("caida");
    });

    // Macetas nuevas (en el mismo orden en que se pusieron)
    datos.macetas.filter((m) => m.extra).forEach((g) => {
      const lugar = LUGARES_MACETAS[g.lugar];
      if (!lugar) return;
      lugar.ocupado = true;
      const nueva = crearMacetaNueva(lugar);
      nueva.sinTierra = g.sinTierra;
      if (!g.sinTierra) nueva.sprite.querySelector("img").src = "assets/plantas/maceta-vacia.png";
    });

    // Las plantas: cuánto crecieron mientras el juego estaba cerrado
    const ausencia = Math.max(0, Date.now() - datos.guardadoEn);
    datos.macetas.forEach((g, i) => {
      const m = MACETAS[i];
      if (!m || !g.especie || !ESPECIES[g.especie]) return;
      Object.assign(m, {
        especie: g.especie, etapa: g.etapa, progreso: g.progreso, pausada: g.pausada, regada: g.regada,
        terminada: g.terminada, hastaMarchitar: g.hastaMarchitar
      });
      simularAusencia(m, ausencia);
      pintarMacetaRestaurada(m);
    });
    if (MACETAS.some((m) => m.especie)) encenderReloj();
    actualizarZonas();

    // Pantalla de objetos, tienda y misión
    dibujarInventario();
    actualizarTienda();
    aplicarEstadoSlots();
    mostrarMonedas();
    mostrarMisionLibre();
    iniciarVueloLibre();

    // Los insectos: los que ya son amigos vuelven a volar; los que estaban por llegar, se reprograman
    if (estado.abejorroListo) volverAVolarLibre(abejorro, abejorroEl, abejorroVoltea, abejorroBoton, volarAbejorro);
    else if (estado.abejorroProgramado) setTimeout(iniciarEventoAbejorro, 4000);
    if (estado.chinitaListo) volverAVolarLibre(chinita, chinitaEl, document.getElementById("chinita-voltea"), chinitaBoton, volarChinita);
    else if (estado.plantasPlantadas >= 3) setTimeout(iniciarEventoChinita, CHINITA.esperaTrasPlantar * 1000);
    if (estado.pulgonListo) volverAVolarLibre(pulgon, pulgonEl, pulgonVoltea, pulgonBoton, volarPulgon);
    else if (estado.plantasPlantadas >= 4) setTimeout(iniciarEventoPulgon, PULGON.esperaTrasPlantar * 1000);
    if (estado.aranaListo) restaurarArana();
    else revisarEventoArana();
  } finally {
    restaurando = false;
  }
  return true;
}

// ---------- Botón "Empezar de nuevo" (en Configuración) ----------
function borrarPartidaYVolverAlInicio() {
  reiniciando = true;
  try { localStorage.removeItem(CLAVE_PARTIDA); } catch (e) { /* nada */ }
  window.location.reload();   // vuelve al menú principal con la partida en blanco
}
function empezarDeNuevo() {
  if (!window.confirm("¿Empezar de nuevo? Se borrará el progreso guardado en este computador (BichiPesos, plantas, insectos y compras).")) return;
  borrarPartidaYVolverAlInicio();
}
document.getElementById("config-reiniciar").addEventListener("click", empezarDeNuevo);

// ---------- Modo de pruebas: abre el juego con ?dev al final de la dirección (index.html?dev) ----------
// Salta la bienvenida, entra directo al balcón y muestra un panelito con atajos. Los niños no lo ven.
if (/[?&]dev\b/.test(window.location.search)) {
  const panel = document.createElement("div");
  panel.className = "panel-dev";
  panel.innerHTML = "<strong>Modo pruebas</strong>";
  const atajo = (texto, accion) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = texto;
    b.addEventListener("click", accion);
    panel.appendChild(b);
  };
  const sumar = (n) => () => { estado.monedas += n; mostrarMonedas(); animarSaldo(n); };
  atajo("+10 BP", sumar(10));
  atajo("+100 BP", sumar(100));
  atajo("Saltar tutorial", () => {
    // Deja una partida guardada "recién terminado el tutorial" y recarga
    const base = {
      monedas: 20, regaloEntregado: true, limpiezaCompleta: true, inventario: { regadera: 1 }, regaderaEnInventario: true,
      regaderaUsable: true, tutorialTerminado: true, manzanillaComprada: true, especiesPlantadas: [], misionActual: 0,
      macetasColocadas: 0, plantasPlantadas: 0, tiendaAmpliada: false
    };
    const vacia = { especie: null, etapa: "ninguna", progreso: 0, pausada: false, regada: false, terminada: false, hastaMarchitar: null, extra: false, sinTierra: false, lugar: null };
    localStorage.setItem(CLAVE_PARTIDA, JSON.stringify({ version: 1, guardadoEn: Date.now(), estado: base, insectosDescubiertos: ["pololo"], insectosNuevos: [], macetas: [vacia, vacia] }));
    reiniciando = true;   // que no se pise lo recién escrito
    window.location.reload();
  });
  atajo("Florecer plantas", () => MACETAS.forEach((m) => {
    if (!m.especie || m.terminada) return;
    m.progreso = 1; m.pausada = false; m.regada = true; dibujarBarra(m); florecer(m); actualizarZonas();
  }));
  atajo("Secar plantas", () => MACETAS.forEach((m) => {
    if (!m.especie) return;
    if (m.terminada) marchitar(m); else if (!m.pausada) darSed(m);
  }));
  atajo("Llamar abejorro", () => { estado.abejorroProgramado = true; iniciarEventoAbejorro(); });
  atajo("Llamar chinita", iniciarEventoChinita);
  atajo("Llamar pulgón", iniciarEventoPulgon);
  atajo("Fin de la demo", () => { estado.finDemoMostrado = false; mostrarFinDemo(); });
  atajo("Llamar araña", () => { estado.aranaListo = false; iniciarEventoArana(); });
  atajo("Borrar guardado", () => { reiniciando = true; localStorage.removeItem(CLAVE_PARTIDA); window.location.reload(); });
  document.body.appendChild(panel);

  // Entra solo: bienvenida -> portada -> niveles -> balcón
  casillaAcepto.checked = true;
  casillaAcepto.dispatchEvent(new Event("change"));
  botonContinuar.click();
  const avance = setInterval(() => {
    if (!portada.hidden && !portada.inert && !botonJugar.disabled) { portada.hidden = false; botonJugar.click(); }
    else if (!niveles.hidden && !botonBalcon.disabled) { clearInterval(avance); entrarAlBalcon(); }
  }, 400);
}


// =====================================================================
// ---------- Araña tigre ----------
// =====================================================================
// Cuando TODOS los lugares de macetas están ocupados con plantas ya crecidas, la araña baja despacio, colgada de
// su hilo, por el lado derecho. El jugador le hace clic y ahí aparece en grande para presentarse.
// Después se queda colgada en su rincón y la telaraña aparece detrás.
const aranaEl = document.getElementById("arana-vuelo");
const aranaGira = document.getElementById("arana-gira");
const aranaBoton = document.getElementById("arana-boton");
const aranaHilo = document.getElementById("arana-hilo");
const aranaTela = document.getElementById("arana-telarana");

// Ajustes que puedes cambiar (distancias en cqw: la escena mide 100 de ancho y unos 56 de alto)
const ARANA = {
  ancho: 6,                    // ancho de la araña en la escena
  alto: 6 * 800 / 615,
  esperaTrasPlantar: 6,        // segundos entre que la última planta termina de crecer y empieza a bajar
  x: 86,                       // por dónde baja (lado derecho, lejos del contador de BichiPesos)
  yFinal: 13,                 // hasta qué altura baja (centro de la araña)
  duracionBajada: 14           // segundos que tarda en bajar (lento)
};

const arana = {
  fase: "inactivo",   // inactivo, espera, bajando, colgada, charla, libre
  x: 0, y: 0,
  t: 0,
  ultimo: 0,
  revelado: 0
};
let aranaProgramada = false;

const PASOS_ARANA = [
  { texto: "Hola hola, no te asustes, soy la araña tigre. No me tengas miedo, no te haré daño." },
  { texto: "Solo vine porque tu terraza es muy bella, llena de vida y bien cuidada. Yo te ayudaré a cuidarla un poco más..." }
];

// Piezas del dibujo: 8 patas (cada una aparte), el cuerpo y los párpados
function capasArana() {
  const piezas = [];
  for (let i = 1; i <= 8; i++) {
    const lado = i <= 4 ? "pata-izq" : "pata-der";
    const grupoB = [2, 4, 5, 7].includes(i) ? " pata-b" : "";
    piezas.push(["capa pata " + lado + grupoB, "assets/arana/arana-pata-" + i + ".png"]);
  }
  piezas.push(["pololo-cuerpo", "assets/arana/arana-cuerpo.png"]);
  piezas.push(["capa parpados", "assets/arana/arana-parpados.png"]);
  return piezas.map(([clase, ruta]) => {
    const pieza = document.createElement("img");
    pieza.className = clase;
    pieza.src = ruta;
    pieza.alt = "";
    pieza.draggable = false;
    return pieza;
  });
}

function crearAranaAnimada() {
  const flota = document.createElement("div");
  flota.className = "guia-flota";
  const capas = document.createElement("div");
  capas.className = "guia-capas capas-arana";
  capas.append(...capasArana());
  flota.appendChild(capas);
  return flota;
}

const capasAranaEscena = document.createElement("div");
capasAranaEscena.className = "guia-capas capas-arana";
capasAranaEscena.append(...capasArana());
aranaGira.appendChild(capasAranaEscena);

// Pone a la araña (centro cx, cy) y estira el hilo blanco desde arriba hasta su abdomen
function ponerArana(cx, cy, angulo) {
  arana.x = cx;
  arana.y = cy;
  aranaEl.style.transform =
    "translate(" + (cx - ARANA.ancho / 2).toFixed(2) + "cqw, " + (cy - ARANA.alto / 2).toFixed(2) + "cqw) rotate(" + angulo.toFixed(1) + "deg)";
  aranaHilo.style.left = cx.toFixed(2) + "cqw";
  // El hilo sale de la parte de atrás del abdomen (a 28 % desde arriba del dibujo)
  aranaHilo.style.height = Math.max(0, cy - ARANA.alto / 2 + ARANA.alto * 0.285).toFixed(2) + "cqw";
}

// Muestra la telaraña como un círculo que crece desde donde se juntan los hilos
function aranaMostrarTela(radio) {
  arana.revelado = radio;
  aranaTela.style.setProperty("--r", radio.toFixed(2));
}

function volarArana(ahora) {
  if (arana.fase === "inactivo" || arana.fase === "espera") return;
  requestAnimationFrame(volarArana);
  const dt = Math.min((ahora - arana.ultimo) / 1000, 0.1);
  arana.ultimo = ahora;
  arana.t += dt;

  if (arana.fase === "bajando") {
    const p = Math.min(1, arana.t / ARANA.duracionBajada);
    const suave = p * (2 - p);   // baja un poco más rápido al principio y va frenando
    const yIni = -ARANA.alto / 2 - 1;
    ponerArana(ARANA.x, yIni + (ARANA.yFinal - yIni) * suave, Math.sin(arana.t * 1.3) * 2 * (1 - p * 0.5));
    if (p >= 1) {
      arana.fase = "colgada";
      aranaEl.classList.add("clicable", "pide-clic");
    }
    return;
  }

  // Colgada (esperando el clic) o ya amiga: se mece despacito en su hilo
  if (arana.fase === "colgada" || arana.fase === "libre") {
    const balanceo = prefiereQuietud ? 0 : Math.sin(arana.t * 1.1) * 2.5;
    ponerArana(ARANA.x + (prefiereQuietud ? 0 : Math.sin(arana.t * 1.1) * 0.15), ARANA.yFinal + (prefiereQuietud ? 0 : Math.sin(arana.t * 0.8) * 0.25), balanceo);
    if (arana.fase === "libre" && arana.revelado < 60) aranaMostrarTela(Math.min(60, arana.revelado + dt * 9));
  }
}

// El jugador le hizo clic: aparece en grande y se presenta
function presentarArana() {
  arana.fase = "charla";
  aranaEl.classList.remove("clicable", "pide-clic");
  setTimeout(() => {
    aranaEl.classList.remove("visible");
    aranaHilo.hidden = true;   // el hilo de la escena se va con ella; en grande lleva el suyo
    ponerGuia("arana");
    iniciarSecuencia(PASOS_ARANA, () => {
      ponerGuia("pololo");
      estado.aranaListo = true;
      descubrirInsecto("arana");
      programarFinDemo();   // 10 segundos después aparece el mensaje final de la demo
      // Vuelve a su hilo y aparece la telaraña
      aranaTela.hidden = false;
      aranaMostrarTela(0);
      aranaHilo.hidden = false;
      aranaEl.classList.remove("pide-clic");
      aranaEl.classList.add("sin-fade", "visible", "clicable");
      arana.fase = "libre";
    });
  }, 500);
}

function comenzarBajadaArana() {
  arana.fase = "bajando";
  arana.t = 0;
  arana.ultimo = performance.now();
  ponerArana(ARANA.x, -ARANA.alto, 0);
  aranaEl.hidden = false;
  aranaEl.classList.remove("clicable", "pide-clic");
  aranaEl.classList.add("sin-fade", "visible");
  aranaHilo.hidden = false;
  requestAnimationFrame(volarArana);
}

// Espera a que no haya otro insecto presentándose ni ventanas abiertas, y empieza a bajar
function iniciarEventoArana() {
  if (arana.fase !== "inactivo" || estado.aranaListo) return;
  arana.fase = "espera";
  const esperar = () => {
    const otroActuando = [abejorro, chinita, pulgon].some((i) => ["oculto", "visible", "charla"].includes(i.fase));
    const ventanaAbierta = !document.getElementById("tienda").hidden || !document.getElementById("enciclo").hidden;
    if (!guia.hidden || otroActuando || ventanaAbierta) {
      setTimeout(esperar, 1000);
      return;
    }
    comenzarBajadaArana();
  };
  esperar();
}

// ¿Están TODOS los lugares de macetas ocupados (con tierra) y todas las plantas ya crecidas al máximo?
// Una planta cuenta si está en su etapa grande o si YA llegó a florecer (aunque después se haya secado,
// porque ya alcanzó su máximo). Así la araña no se queda sin salir porque una flor se marchitó antes.
const TOTAL_LUGARES_MACETAS = 2 + LUGARES_MACETAS.length;   // las 2 del tutorial + los lugares nuevos
function plantaCrecidaAlMaximo(m) {
  return !m.sinTierra && Boolean(m.especie) && (m.etapa === "grande" || m.terminada === true);
}
function todasLasPlantasCrecidas() {
  return MACETAS.length >= TOTAL_LUGARES_MACETAS && MACETAS.every(plantaCrecidaAlMaximo);
}

function revisarEventoArana() {
  if (estado.aranaListo || arana.fase !== "inactivo" || aranaProgramada) return;
  if (!todasLasPlantasCrecidas()) return;
  aranaProgramada = true;
  setTimeout(() => {
    aranaProgramada = false;
    // Si algo cambió en estos segundos, el vigilante de abajo vuelve a revisar solo
    if (todasLasPlantasCrecidas()) iniciarEventoArana();
  }, ARANA.esperaTrasPlantar * 1000);
}

// Vigilante: revisa cada 2 segundos si ya corresponde que baje la araña (solo mientras se juega).
// Es la red de seguridad: aunque se escape un aviso (regar una flor seca, guardar y volver, etc.),
// la araña siempre termina saliendo cuando todas las macetas están plantadas y crecidas.
setInterval(() => {
  if (document.getElementById("partida").hidden) return;
  revisarEventoArana();
}, 2000);

// ---------- Tecla B: regala 100 BichiPesos (para comprar y avanzar más rápido) ----------
// Funciona solo mientras se juega y cuando el tutorial ya terminó. Para quitarla, borra este bloque.
const BP_TECLA_B = 100;
document.addEventListener("keydown", (evento) => {
  if (evento.key.toLowerCase() !== "b" || evento.repeat) return;
  if (evento.ctrlKey || evento.altKey || evento.metaKey) return;
  const escribiendo = evento.target && /^(INPUT|TEXTAREA|SELECT)$/.test(evento.target.tagName);
  if (escribiendo) return;
  if (document.getElementById("partida").hidden || !estado.tutorialTerminado) return;
  estado.monedas += BP_TECLA_B;
  mostrarMonedas();
  animarSaldo(BP_TECLA_B);
  guardarPartida();
});

// Al continuar una partida: la araña ya era amiga y sigue colgada con su telaraña
function restaurarArana() {
  programarFinDemo();   // si cerraron la página antes de verlo, aparece al volver
  aranaTela.hidden = false;
  aranaMostrarTela(60);
  arana.fase = "libre";
  arana.t = 0;
  arana.ultimo = performance.now();
  ponerArana(ARANA.x, ARANA.yFinal, 0);
  aranaHilo.hidden = false;
  aranaEl.hidden = false;
  aranaEl.classList.add("sin-fade", "visible", "clicable");
  requestAnimationFrame(volarArana);
}

// Clic sobre la araña: la primera vez se presenta; después se aprieta y a veces suelta BichiPesos
let temporizadorApretonArana = null;
const sonidoAranaApretada = new Audio("assets/sonidos/arana-apretada.mp3");
sonidoAranaApretada.preload = "auto";

aranaBoton.addEventListener("click", () => {
  aranaBoton.blur();   // sin esto el botón queda "enfocado" y se ve un borde amarillo
  if (arana.fase === "colgada") { presentarArana(); return; }
  if (arana.fase !== "libre") return;
  sonidoAranaApretada.volume = ajustes.volumenBotones;
  sonidoAranaApretada.currentTime = 0;
  sonidoAranaApretada.play().catch(() => {});
  aranaEl.classList.remove("apretado");
  void aranaEl.offsetWidth;
  aranaEl.classList.add("apretado");
  clearTimeout(temporizadorApretonArana);
  temporizadorApretonArana = setTimeout(() => aranaEl.classList.remove("apretado"), 450);
  soltarBPDesde(aranaEl);
});


// =====================================================================
// ---------- Mensaje final de la demo y botón "Tu experiencia" ----------
// =====================================================================
// Pega aquí el enlace de tu Google Forms (el que sale en "Enviar" > icono de enlace). Mientras esté vacío,
// el botón "Tu experiencia" avisa que la encuesta llega pronto.
const ENCUESTA_URL = "https://docs.google.com/forms/d/e/1FAIpQLSeEfJofDBx3nNDjG7xYpNpw0ILAV8PK1upnzlOfWlLYpW4_sQ/viewform";
const ESPERA_FIN_DEMO = 10;   // segundos entre que la araña termina de hablar y aparece el mensaje final

const finDemoEl = document.getElementById("fin-demo");
const botonExperiencia = document.getElementById("btn-experiencia");
const avisoExperiencia = document.getElementById("experiencia-aviso");
let temporizadorFinDemo = null;

// El botón "Tu experiencia" solo aparece en la portada después de que alguien llegó al mensaje final de la demo.
// Se recuerda en este computador con su propia clave (así sobrevive al "Reiniciar", que borra la partida).
const CLAVE_DEMO_COMPLETADA = "bichi-demo-completada";
try {
  if (localStorage.getItem(CLAVE_DEMO_COMPLETADA) === "1") botonExperiencia.hidden = false;
} catch (e) { /* sin almacenamiento: el botón queda oculto */ }

botonExperiencia.addEventListener("click", () => {
  if (ENCUESTA_URL) {
    window.open(ENCUESTA_URL, "_blank", "noopener");   // se abre en otra pestaña
  } else {
    avisoExperiencia.hidden = false;
  }
});

function mostrarFinDemo() {
  clearTimeout(temporizadorFinDemo);
  estado.finDemoMostrado = true;
  try { localStorage.setItem(CLAVE_DEMO_COMPLETADA, "1"); } catch (e) { /* nada */ }
  guardarPartida();
  finDemoEl.hidden = false;
  document.getElementById("fin-demo-seguir").focus();
}

// Llama a esto cuando la araña termina de hablar (o al continuar una partida donde aún no se mostraba)
function programarFinDemo() {
  if (estado.finDemoMostrado || temporizadorFinDemo) return;
  temporizadorFinDemo = setTimeout(mostrarFinDemo, ESPERA_FIN_DEMO * 1000);
}

document.getElementById("fin-demo-seguir").addEventListener("click", () => {
  finDemoEl.hidden = true;   // sigue la partida tal como estaba (se puede reiniciar desde Configuración)
});
document.getElementById("fin-demo-reiniciar").addEventListener("click", borrarPartidaYVolverAlInicio);
