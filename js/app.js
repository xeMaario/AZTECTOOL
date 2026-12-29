import { db, auth } from "./firebase.js";
import { productosIniciales } from "./productos.js";

import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  onSnapshot,
  getDocs,
  getDoc,
  serverTimestamp,
  runTransaction
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

// ==========================================
// CONFIGURACIÓN GENERAL
// ==========================================

const productosRef = collection(db, "productos");
const pedidosRef = collection(db, "pedidos");

let productos = [];
let usuarioActual = null;
let carrito = [];
let detenerPedidosAdmin = null;

const PUNTOS_ENTREGA = [
  "Tlatlauquitepec, Puebla",
  "El Palacio, Teziutlán"
];

const DATOS_BANCARIOS = {
  banco: "BANCO DEMO",
  titular: "AZTEC TOOL OUTLET (PROVISIONAL)",
  cuenta: "PENDIENTE DE CONFIGURAR"
};

const CONTACTO_TELEFONO = "";

// ==========================================
// ELEMENTOS HTML
// ==========================================

const catalogo = document.getElementById("catalogo");
const buscador = document.getElementById("buscador");
const filtroCategoria = document.getElementById("filtroCategoria");

const modalCarrito = document.getElementById("modalCarrito");
const abrirCarrito = document.getElementById("abrirCarrito");
const cerrarCarrito = document.getElementById("cerrarCarrito");
const listaCarrito = document.getElementById("listaCarrito");
const totalCarrito = document.getElementById("totalCarrito");
const contadorCarrito = document.getElementById("contadorCarrito");
const vaciarCarrito = document.getElementById("vaciarCarrito");

const abrirAdmin = document.getElementById("abrirAdmin");
const modalAdmin = document.getElementById("modalAdmin");
const cerrarAdmin = document.getElementById("cerrarAdmin");

const formLogin = document.getElementById("formLogin");
const adminCorreo = document.getElementById("adminCorreo");
const adminPassword = document.getElementById("adminPassword");
const mensajeAdmin = document.getElementById("mensajeAdmin");
const panelAdmin = document.getElementById("panelAdmin");

const formProducto = document.getElementById("formProducto");

const productoId = document.getElementById("productoId");
const productoCodigo = document.getElementById("productoCodigo");
const productoNombre = document.getElementById("productoNombre");
const productoMarca = document.getElementById("productoMarca");
const productoModelo = document.getElementById("productoModelo");
const productoCategoria = document.getElementById("productoCategoria");
const productoDescripcion = document.getElementById("productoDescripcion");
const productoEspecificaciones = document.getElementById("productoEspecificaciones");
const productoPrecio = document.getElementById("productoPrecio");
const productoCondicion = document.getElementById("productoCondicion");
const productoModalidad = document.getElementById("productoModalidad");
const productoStock = document.getElementById("productoStock");
const productoPublicado = document.getElementById("productoPublicado");

const guardarProducto = document.getElementById("guardarProducto");
const cancelarEdicion = document.getElementById("cancelarEdicion");
const tituloFormularioProducto = document.getElementById("tituloFormularioProducto");
const mensajeProducto = document.getElementById("mensajeProducto");

const listaAdminProductos = document.getElementById("listaAdminProductos");
const exportarExcel = document.getElementById("exportarExcel");
const importarEjemplos = document.getElementById("importarEjemplos");

// ==========================================
// FUNCIONES GENERALES
// ==========================================

function escaparHTML(texto = "") {
  return String(texto).replace(/[&<>"']/g, caracter => {
    const entidades = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    };

    return entidades[caracter];
  });
}

function formatoPrecio(precio) {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN"
  }).format(Number(precio) || 0);
}

function textoCondicion(condicion = "nuevo") {
  const valor = String(condicion).toLowerCase();

  if (valor.includes("usad")) return "Usada";
  if (valor.includes("reacond")) return "Reacondicionada";

  return "Nueva";
}

function mostrarMensaje(elemento, mensaje, error = false) {
  if (!elemento) return;

  elemento.textContent = mensaje;
  elemento.style.color = error ? "#ff7777" : "#ddd";
}

function mostrarNotificacion(mensaje) {
  let notificacion = document.getElementById("notificacionAztec");

  if (!notificacion) {
    notificacion = document.createElement("div");
    notificacion.id = "notificacionAztec";
    notificacion.className = "notificacion-aztec";
    notificacion.setAttribute("role", "status");
    notificacion.setAttribute("aria-live", "polite");
    document.body.appendChild(notificacion);
  }

  notificacion.textContent = mensaje;
  notificacion.classList.remove("mostrar");

  void notificacion.offsetWidth;

  notificacion.classList.add("mostrar");

  clearTimeout(notificacion.timer);

  notificacion.timer = setTimeout(() => {
    notificacion.classList.remove("mostrar");
  }, 2500);
}

// ==========================================
// ATENCIÓN AL CLIENTE
// ==========================================

function crearSeccionContacto() {
  if (document.getElementById("atencionCliente")) return;

  const numero = CONTACTO_TELEFONO.replace(/\D/g, "");
  const tieneNumero = numero.length > 0;

  const contacto = document.createElement("section");

  contacto.id = "atencionCliente";
  contacto.className = "atencion-cliente";

  contacto.innerHTML = `
    <div class="contacto-contenido">

      <div class="contacto-icono">
        <span>✦</span>
      </div>

      <p class="contacto-etiqueta">
        ESTAMOS PARA AYUDARTE
      </p>

      <h2>¿NECESITAS MÁS INFORMACIÓN?</h2>

      <p class="contacto-descripcion">
        ¿Tienes dudas sobre una herramienta, disponibilidad,
        características o tu pedido? Nuestro equipo puede ayudarte.
      </p>

      <div class="contacto-datos">

        ${
          tieneNumero
            ? `
              <p class="contacto-telefono">
                <strong>+${escaparHTML(numero)}</strong>
              </p>

              <div class="contacto-acciones">

                <a class="contacto-boton contacto-llamar"
                  href="tel:+${escaparHTML(numero)}">
                  ☎ LLAMAR
                </a>

                <a class="contacto-boton contacto-whatsapp"
                  href="https://wa.me/${escaparHTML(numero)}"
                  target="_blank"
                  rel="noopener noreferrer">
                  ✆ WHATSAPP
                </a>

              </div>
            `
            : `
              <p class="contacto-pendiente">
                <span>☎</span>
                Datos de contacto pendientes de configurar
              </p>

              <p class="contacto-aviso">
                Próximamente agregaremos nuestros datos
                oficiales de contacto.
              </p>
            `
        }

      </div>

      <div class="contacto-linea"></div>

      <p class="contacto-pie">
        AZTEC TOOL OUTLET · HERRAMIENTAS PARA CADA PROYECTO
      </p>

    </div>
  `;

  if (!document.getElementById("estilosContactoAztec")) {
    const estilos = document.createElement("style");

    estilos.id = "estilosContactoAztec";

    estilos.textContent = `
      .atencion-cliente {
        width: 100%;
        padding: 55px 20px;
        background: #171717;
        color: #fff;
        text-align: center;
        box-sizing: border-box;
      }

      .contacto-contenido {
        max-width: 750px;
        margin: 0 auto;
      }

      .contacto-icono {
        color: #d62828;
        font-size: 35px;
        margin-bottom: 10px;
      }

      .contacto-etiqueta {
        color: #d62828;
        font-size: 12px;
        font-weight: 800;
        letter-spacing: 3px;
      }

      .contacto-contenido h2 {
        font-size: clamp(22px, 4vw, 32px);
        margin: 12px 0;
      }

      .contacto-descripcion {
        color: #c5c5c5;
        line-height: 1.7;
        margin: 15px auto 25px;
        max-width: 600px;
      }

      .contacto-telefono {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .contacto-telefono span {
        color: #aaa;
        font-size: 11px;
        letter-spacing: 2px;
      }

      .contacto-telefono strong {
        font-size: 22px;
      }

      .contacto-pendiente {
        font-size: 20px;
        font-weight: bold;
      }

      .contacto-aviso {
        color: #aaa;
        font-size: 13px;
      }

      .contacto-acciones {
        display: flex;
        justify-content: center;
        flex-wrap: wrap;
        gap: 12px;
        margin-top: 20px;
      }

      .contacto-boton {
        display: inline-block;
        padding: 13px 22px;
        color: white;
        background: #c62828;
        text-decoration: none;
        font-weight: bold;
        border-radius: 4px;
        transition: background .2s ease;
      }

      .contacto-boton:hover {
        background: #a51d1d;
      }

      .contacto-whatsapp {
        background: #218c52;
      }

      .contacto-whatsapp:hover {
        background: #176d3e;
      }

      .contacto-linea {
        height: 1px;
        background: #444;
        margin: 35px auto 20px;
        max-width: 500px;
      }

      .contacto-pie {
        color: #888;
        font-size: 11px;
        letter-spacing: 1px;
      }

      .contacto-flotante {
        position: fixed;
        z-index: 900;
        right: 20px;
        bottom: 20px;
        border: none;
        border-radius: 30px;
        padding: 13px 18px;
        background: #c62828;
        color: white;
        font-weight: bold;
        cursor: pointer;
        box-shadow: 0 4px 15px rgba(0,0,0,.3);
      }

      .contacto-flotante:hover {
        background: #a51d1d;
      }

      @media (max-width: 480px) {
        .contacto-flotante {
          right: 12px;
          bottom: 12px;
          padding: 12px 15px;
          font-size: 11px;
        }
      }
    `;

    document.head.appendChild(estilos);
  }

  const footer = document.querySelector("footer, .footer");

  if (footer) {
    footer.parentNode.insertBefore(contacto, footer);
  } else {
    document.body.appendChild(contacto);
  }

  const boton = document.createElement("button");

  boton.type = "button";
  boton.className = "contacto-flotante";
  boton.innerHTML = "✆ ATENCIÓN AL CLIENTE";
  boton.setAttribute("aria-label", "Ir a atención al cliente");

  boton.addEventListener("click", () => {
    contacto.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  });

  document.body.appendChild(boton);
}

// ==========================================
// DETALLES DEL PRODUCTO
// ==========================================

const modalDetalles = document.createElement("div");

modalDetalles.id = "modalDetallesProducto";
modalDetalles.className = "modal modal-detalles";
modalDetalles.setAttribute("aria-hidden", "true");

document.body.appendChild(modalDetalles);

function mostrarDetallesProducto(id) {
  const producto = productos.find(item => item.id === id);
  if (!producto) return;

  modalDetalles.innerHTML = `
    <div class="modal-content modal-detalles-content"
      role="dialog"
      aria-modal="true">

      <button type="button" class="close-modal"
        data-cerrar-detalles aria-label="Cerrar">
        &times;
      </button>

      <span class="condicion-badge">
        ${escaparHTML(textoCondicion(producto.condicion))}
      </span>

      <h2>${escaparHTML(producto.nombre || "Herramienta")}</h2>

      <div class="detalles-producto-datos">
        <p><strong>Marca:</strong> ${escaparHTML(producto.marca || "No especificada")}</p>
        <p><strong>Modelo:</strong> ${escaparHTML(producto.modelo || "No especificado")}</p>
        <p><strong>Categoría:</strong> ${escaparHTML(producto.categoria || "No especificada")}</p>
        <p><strong>Código:</strong> ${escaparHTML(producto.codigo || "No especificado")}</p>
        <p><strong>Condición:</strong> ${escaparHTML(textoCondicion(producto.condicion))}</p>
        <p><strong>Disponibilidad:</strong>
          ${producto.modalidad === "pedido"
            ? "Sobre pedido"
            : `Existencias: ${Number(producto.stock) || 0}`}
        </p>
      </div>

      <h3>Descripción</h3>
      <p class="detalle-texto">
        ${escaparHTML(producto.descripcion || "Sin descripción.")}
      </p>

      <h3>Especificaciones</h3>
      <p class="detalle-texto">
        ${escaparHTML(producto.especificaciones || "Sin especificaciones registradas.")}
      </p>

      <strong class="detalles-precio">
        ${formatoPrecio(producto.precio)}
      </strong>
    </div>
  `;

  modalDetalles.classList.add("active");
  modalDetalles.setAttribute("aria-hidden", "false");
}

function cerrarDetallesProducto() {
  modalDetalles.classList.remove("active");
  modalDetalles.setAttribute("aria-hidden", "true");
}

modalDetalles.addEventListener("click", evento => {
  if (
    evento.target === modalDetalles ||
    evento.target.closest("[data-cerrar-detalles]")
  ) {
    cerrarDetallesProducto();
  }
});

document.addEventListener("keydown", evento => {
  if (evento.key === "Escape") {
    cerrarDetallesProducto();
  }
});

// ==========================================
// CATÁLOGO
// ==========================================

function mostrarProductos(lista = productos) {
  if (!catalogo) return;

  const publicados = lista.filter(
    producto => producto.publicado === true
  );

  if (publicados.length === 0) {
    catalogo.innerHTML = `
      <p class="catalog-status">
        No hay herramientas disponibles en esta categoría.
      </p>
    `;
    return;
  }

  catalogo.innerHTML = publicados.map(producto => {
    const modalidadPedido = producto.modalidad === "pedido";

    return `
      <article class="producto-card">
        <div class="producto-imagen">
          <span>${escaparHTML(producto.icono || "🔧")}</span>
        </div>

        <div class="producto-info">
          <small>${escaparHTML(producto.codigo || "")}</small>

          <span class="condicion-badge">
            ${escaparHTML(textoCondicion(producto.condicion))}
          </span>

          <h3>${escaparHTML(producto.nombre || "")}</h3>
          <p>${escaparHTML(producto.marca || "")}</p>

          <p class="producto-descripcion-resumen">
            ${escaparHTML(producto.descripcion || "Consulta los detalles de esta herramienta.")}
          </p>

          <strong>${formatoPrecio(producto.precio)}</strong>

          <p>
            ${modalidadPedido
              ? "Sobre pedido"
              : `Existencias: ${Number(producto.stock) || 0}`}
          </p>

          <button type="button" class="ver-detalles"
            data-detalles="${escaparHTML(producto.id)}">
            VER DETALLES
          </button>

          <button type="button" class="agregar-carrito"
            data-id="${escaparHTML(producto.id)}">
            ${modalidadPedido
              ? "SOLICITAR INFORMACIÓN"
              : "AGREGAR AL CARRITO"}
          </button>
        </div>
      </article>
    `;
  }).join("");
}

// ==========================================
// BUSCADOR Y FILTROS
// ==========================================

function filtrarProductos() {
  const busqueda = buscador?.value.toLowerCase().trim() || "";
  const categoria = filtroCategoria?.value || "";

  const resultado = productos.filter(producto => {
    const coincideBusqueda = [
      producto.nombre,
      producto.codigo,
      producto.marca,
      producto.modelo
    ].some(valor =>
      String(valor || "").toLowerCase().includes(busqueda)
    );

    const coincideCategoria =
      !categoria || producto.categoria === categoria;

    return coincideBusqueda && coincideCategoria;
  });

  mostrarProductos(resultado);
}

buscador?.addEventListener("input", filtrarProductos);
filtroCategoria?.addEventListener("change", filtrarProductos);

// ==========================================
// CARRITO
// ==========================================

const contenidoCarrito = modalCarrito?.querySelector(".modal-content");

const botonFinalizarCompra = document.createElement("button");

botonFinalizarCompra.type = "button";
botonFinalizarCompra.id = "finalizarCompra";
botonFinalizarCompra.className = "btn-primary full-button";
botonFinalizarCompra.textContent = "FINALIZAR COMPRA";

if (contenidoCarrito && vaciarCarrito) {
  contenidoCarrito.insertBefore(botonFinalizarCompra, vaciarCarrito);
}

function actualizarCarrito() {
  if (contadorCarrito) {
    contadorCarrito.textContent = String(carrito.length);
  }

  if (!listaCarrito || !totalCarrito) return;

  if (carrito.length === 0) {
    listaCarrito.innerHTML = `
      <p class="empty-message">Tu carrito está vacío.</p>
    `;

    totalCarrito.textContent = formatoPrecio(0);

    if (vaciarCarrito) vaciarCarrito.disabled = true;

    botonFinalizarCompra.disabled = true;

    return;
  }

  if (vaciarCarrito) vaciarCarrito.disabled = false;
  botonFinalizarCompra.disabled = false;

  listaCarrito.innerHTML = carrito.map((item, indice) => `
    <div class="carrito-item">
      <div class="carrito-item-info">
        <strong>${escaparHTML(item.nombre)}</strong>
        <small class="carrito-condicion">
          ${escaparHTML(textoCondicion(item.condicion))}
        </small>
      </div>

      <span>${formatoPrecio(item.precio)}</span>

      <button type="button" data-eliminar-indice="${indice}">
        Eliminar
      </button>
    </div>
  `).join("");

  const total = carrito.reduce(
    (suma, item) => suma + Number(item.precio || 0),
    0
  );

  totalCarrito.textContent = formatoPrecio(total);
}

catalogo?.addEventListener("click", evento => {
  const botonDetalles = evento.target.closest("[data-detalles]");

  if (botonDetalles) {
    mostrarDetallesProducto(botonDetalles.dataset.detalles);
    return;
  }

  const boton = evento.target.closest(".agregar-carrito");
  if (!boton) return;

  const producto = productos.find(
    item => item.id === boton.dataset.id
  );

  if (!producto) return;

  if (producto.modalidad === "pedido") {
    mostrarNotificacion(
      "Este producto es sobre pedido. Contáctanos para solicitar información."
    );
    return;
  }

  const cantidadEnCarrito = carrito.filter(
    item => item.id === producto.id
  ).length;

  if (cantidadEnCarrito >= Number(producto.stock)) {
    mostrarNotificacion(
      "Ya agregaste todas las existencias disponibles de este producto."
    );
    return;
  }

  carrito.push(producto);
  actualizarCarrito();

  mostrarNotificacion("¡Producto agregado al carrito!");
});

listaCarrito?.addEventListener("click", evento => {
  const boton = evento.target.closest("[data-eliminar-indice]");
  if (!boton) return;

  const indice = Number(boton.dataset.eliminarIndice);

  if (!Number.isInteger(indice) || indice < 0 || indice >= carrito.length) {
    return;
  }

  carrito.splice(indice, 1);
  actualizarCarrito();

  mostrarNotificacion("Producto eliminado del carrito.");
});

vaciarCarrito?.addEventListener("click", () => {
  if (carrito.length === 0) return;

  carrito = [];
  actualizarCarrito();

  mostrarNotificacion("El carrito se ha vaciado.");
});

abrirCarrito?.addEventListener("click", () => {
  modalCarrito?.classList.add("active");
});

cerrarCarrito?.addEventListener("click", () => {
  modalCarrito?.classList.remove("active");
});

modalCarrito?.addEventListener("click", evento => {
  if (evento.target === modalCarrito) {
    modalCarrito.classList.remove("active");
  }
});

// ==========================================
// FIREBASE: PRODUCTOS EN TIEMPO REAL
// ==========================================

onSnapshot(productosRef, snapshot => {
  productos = snapshot.docs.map(documento => ({
    id: documento.id,
    ...documento.data()
  }));

  carrito = carrito.map(item => {
    const actualizado = productos.find(p => p.id === item.id);
    return actualizado || item;
  });

  filtrarProductos();
  actualizarCarrito();
  mostrarListaAdministracion();

}, error => {
  console.error("Error al cargar productos:", error);

  if (catalogo) {
    catalogo.innerHTML = `
      <p class="catalog-status">
        No fue posible cargar el catálogo.
      </p>
    `;
  }
});

// ==========================================
// ADMINISTRACIÓN: MODALES
// ==========================================

abrirAdmin?.addEventListener("click", () => {
  modalAdmin?.classList.add("active");
});

cerrarAdmin?.addEventListener("click", () => {
  modalAdmin?.classList.remove("active");
});

modalAdmin?.addEventListener("click", evento => {
  if (evento.target === modalAdmin) {
    modalAdmin.classList.remove("active");
  }
});

// ==========================================
// INICIAR SESIÓN
// ==========================================

formLogin?.addEventListener("submit", async evento => {
  evento.preventDefault();

  const correo = adminCorreo.value.trim();
  const password = adminPassword.value;

  mostrarMensaje(mensajeAdmin, "Verificando acceso...");

  try {
    await signInWithEmailAndPassword(auth, correo, password);
  } catch (error) {
    console.error("Error de inicio de sesión:", error);

    mostrarMensaje(
      mensajeAdmin,
      "No se pudo iniciar sesión. Revisa tu correo y contraseña.",
      true
    );
  }
});

// ==========================================
// VERIFICAR ADMINISTRADOR
// ==========================================

onAuthStateChanged(auth, async user => {
  usuarioActual = user;

  if (!user) {
    if (formLogin) formLogin.hidden = false;
    if (panelAdmin) panelAdmin.hidden = true;

    mostrarMensaje(mensajeAdmin, "");
    mostrarListaAdministracion();

    if (detenerPedidosAdmin) {
      detenerPedidosAdmin();
      detenerPedidosAdmin = null;
    }

    if (listaAdminPedidos) listaAdminPedidos.innerHTML = "";

    return;
  }

  try {
    const referenciaAdmin = doc(db, "administradores", user.uid);
    const documentoAdmin = await getDoc(referenciaAdmin);

    if (
      !documentoAdmin.exists() ||
      documentoAdmin.data().activo !== true
    ) {
      usuarioActual = null;
      await signOut(auth);

      mostrarMensaje(
        mensajeAdmin,
        "Tu cuenta no tiene permisos de administrador.",
        true
      );

      return;
    }

    if (formLogin) formLogin.hidden = true;
    if (panelAdmin) panelAdmin.hidden = false;

    const identidad = document.getElementById("adminIdentidad");

    if (identidad) {
      identidad.textContent = user.email;
    }

    mostrarMensaje(
      mensajeAdmin,
      `Sesión iniciada: ${user.email}`
    );

    mostrarListaAdministracion();
    iniciarEscuchaPedidosAdmin(user);

  } catch (error) {
    console.error("Error verificando administrador:", error);

    mostrarMensaje(
      mensajeAdmin,
      "No se pudo verificar tu cuenta. Revisa la conexión.",
      true
    );
  }
});

// ==========================================
// CERRAR SESIÓN
// ==========================================

document.getElementById("cerrarSesion")?.addEventListener(
  "click",
  async () => {
    try {
      await signOut(auth);
      mostrarMensaje(mensajeAdmin, "Sesión cerrada.");
    } catch (error) {
      console.error(error);
      mostrarMensaje(mensajeAdmin, "No se pudo cerrar sesión.", true);
    }
  }
);

// ==========================================
// LISTA DE PRODUCTOS EN ADMINISTRACIÓN
// ==========================================

function mostrarListaAdministracion() {
  if (!listaAdminProductos) return;

  if (!usuarioActual) {
    listaAdminProductos.innerHTML = "";
    return;
  }

  if (productos.length === 0) {
    listaAdminProductos.innerHTML = `
      <p>No hay productos registrados.</p>
    `;
    return;
  }

  listaAdminProductos.innerHTML = productos.map(producto => `
    <div class="admin-product-row">
      <div>
        <strong>${escaparHTML(producto.nombre)}</strong>

        <small>
          Código: ${escaparHTML(producto.codigo || "")}
          | Precio: ${formatoPrecio(producto.precio)}
          | Existencias: ${Number(producto.stock) || 0}
          | ${producto.publicado ? "Publicado" : "Oculto"}
        </small>
      </div>

      <div class="admin-row-actions">
        <button type="button" class="admin-secondary"
          data-editar="${escaparHTML(producto.id)}">
          Editar
        </button>

        <button type="button" class="admin-danger"
          data-eliminar-producto="${escaparHTML(producto.id)}">
          Eliminar
        </button>
      </div>
    </div>
  `).join("");
}

// ==========================================
// EDITAR Y ELIMINAR PRODUCTOS
// ==========================================

listaAdminProductos?.addEventListener("click", async evento => {
  const botonEditar = evento.target.closest("[data-editar]");
  const botonEliminar = evento.target.closest("[data-eliminar-producto]");

  if (!usuarioActual) return;

  if (botonEditar) {
    const producto = productos.find(
      item => item.id === botonEditar.dataset.editar
    );

    if (!producto) return;

    productoId.value = producto.id;
    productoCodigo.value = producto.codigo || "";
    productoNombre.value = producto.nombre || "";
    productoMarca.value = producto.marca || "";
    productoModelo.value = producto.modelo || "";
    productoCategoria.value = producto.categoria || "";
    productoDescripcion.value = producto.descripcion || "";
    productoEspecificaciones.value = producto.especificaciones || "";
    productoPrecio.value = producto.precio ?? "";
    productoCondicion.value = producto.condicion || "Nuevo";
    productoModalidad.value = producto.modalidad || "inventario";
    productoStock.value = producto.stock ?? 0;
    productoPublicado.checked = producto.publicado === true;

    if (tituloFormularioProducto) {
      tituloFormularioProducto.textContent = "EDITAR PRODUCTO";
    }

    if (guardarProducto) {
      guardarProducto.textContent = "ACTUALIZAR PRODUCTO";
    }

    if (cancelarEdicion) cancelarEdicion.hidden = false;

    mostrarMensaje(mensajeProducto, "Editando producto.");

    formProducto?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });

    return;
  }

  if (botonEliminar) {
    const id = botonEliminar.dataset.eliminarProducto;

    if (!confirm("¿Seguro que deseas eliminar este producto?")) return;

    try {
      await deleteDoc(doc(db, "productos", id));
      mostrarNotificacion("Producto eliminado correctamente.");
    } catch (error) {
      console.error("Error al eliminar:", error);
      mostrarMensaje(mensajeProducto, "No se pudo eliminar el producto.", true);
    }
  }
});

// ==========================================
// LIMPIAR FORMULARIO DE PRODUCTO
// ==========================================

function limpiarFormularioProducto() {
  formProducto?.reset();

  if (productoId) productoId.value = "";

  if (tituloFormularioProducto) {
    tituloFormularioProducto.textContent = "REGISTRAR HERRAMIENTA";
  }

  if (guardarProducto) {
    guardarProducto.textContent = "GUARDAR PRODUCTO";
  }

  if (cancelarEdicion) cancelarEdicion.hidden = true;
  if (productoPublicado) productoPublicado.checked = true;

  mostrarMensaje(mensajeProducto, "");
}

cancelarEdicion?.addEventListener("click", limpiarFormularioProducto);

// ==========================================
// GUARDAR O ACTUALIZAR PRODUCTO
// ==========================================

formProducto?.addEventListener("submit", async evento => {
  evento.preventDefault();

  if (!usuarioActual) {
    mostrarMensaje(
      mensajeProducto,
      "Debes iniciar sesión como administrador.",
      true
    );
    return;
  }

  const precio = Number(productoPrecio.value);
  const stock = Number(productoStock.value);

  if (!Number.isFinite(precio) || precio < 0) {
    mostrarMensaje(mensajeProducto, "Ingresa un precio válido.", true);
    return;
  }

  if (!Number.isInteger(stock) || stock < 0) {
    mostrarMensaje(mensajeProducto, "Ingresa existencias válidas.", true);
    return;
  }

  const datosProducto = {
    codigo: productoCodigo.value.trim(),
    nombre: productoNombre.value.trim(),
    marca: productoMarca.value.trim(),
    modelo: productoModelo.value.trim(),
    categoria: productoCategoria.value,
    descripcion: productoDescripcion.value.trim(),
    especificaciones: productoEspecificaciones.value.trim(),
    precio,
    condicion: productoCondicion.value,
    modalidad: productoModalidad.value,
    stock,
    publicado: productoPublicado.checked,
    actualizado: serverTimestamp()
  };

  if (!datosProducto.codigo || !datosProducto.nombre) {
    mostrarMensaje(
      mensajeProducto,
      "El código y el nombre son obligatorios.",
      true
    );
    return;
  }

  try {
    if (guardarProducto) guardarProducto.disabled = true;

    mostrarMensaje(mensajeProducto, "Guardando producto...");

    if (productoId.value) {
      await updateDoc(
        doc(db, "productos", productoId.value),
        datosProducto
      );

      mostrarNotificacion("Producto actualizado correctamente.");
    } else {
      await addDoc(productosRef, {
        ...datosProducto,
        creado: serverTimestamp()
      });

      mostrarNotificacion("Producto registrado correctamente.");
    }

    limpiarFormularioProducto();

  } catch (error) {
    console.error("Error guardando producto:", error);

    mostrarMensaje(
      mensajeProducto,
      "No se pudo guardar. Comprueba tus permisos y conexión.",
      true
    );

  } finally {
    if (guardarProducto) guardarProducto.disabled = false;
  }
});

// ==========================================
// IMPORTAR PRODUCTOS DE EJEMPLO
// ==========================================

importarEjemplos?.addEventListener("click", async () => {
  if (!usuarioActual) {
    mostrarNotificacion("Debes iniciar sesión como administrador.");
    return;
  }

  if (!confirm(
    "Se importarán los seis productos de ejemplo. ¿Deseas continuar?"
  )) return;

  try {
    const existentes = await getDocs(productosRef);

    if (!existentes.empty) {
      mostrarNotificacion(
        "Ya existen productos. No se importaron los ejemplos."
      );
      return;
    }

    for (const producto of productosIniciales) {
      const { id, ...datos } = producto;

      await addDoc(productosRef, {
        ...datos,
        creado: serverTimestamp(),
        actualizado: serverTimestamp()
      });
    }

    mostrarNotificacion(
      "Los productos de ejemplo se importaron correctamente."
    );

  } catch (error) {
    console.error("Error importando ejemplos:", error);
    mostrarNotificacion("No se pudieron importar los productos.");
  }
});

// ==========================================
// EXPORTAR INVENTARIO A EXCEL
// ==========================================

exportarExcel?.addEventListener("click", async () => {
  if (!usuarioActual) {
    mostrarNotificacion("Debes iniciar sesión como administrador.");
    return;
  }

  if (typeof XLSX === "undefined") {
    mostrarNotificacion("No se pudo cargar Excel. Revisa tu conexión.");
    return;
  }

  try {
    mostrarNotificacion("Consultando inventario actualizado...");

    const snapshot = await getDocs(productosRef);

    const productosFirebase = snapshot.docs.map(documento => ({
      id: documento.id,
      ...documento.data()
    }));

    const datosExcel = productosFirebase.map(producto => ({
      Código: producto.codigo || "",
      Nombre: producto.nombre || "",
      Marca: producto.marca || "",
      Modelo: producto.modelo || "",
      Categoría: producto.categoria || "",
      Descripción: producto.descripcion || "",
      Especificaciones: producto.especificaciones || "",
      Precio: Number(producto.precio) || 0,
      Condición: producto.condicion || "",
      Modalidad: producto.modalidad || "",
      Existencias: Number(producto.stock) || 0,
      Publicado: producto.publicado ? "Sí" : "No"
    }));

    const hoja = XLSX.utils.json_to_sheet(datosExcel);
    const libro = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(libro, hoja, "Inventario");

    XLSX.writeFile(
      libro,
      "Inventario_Aztec_Tool_Outlet.xlsx"
    );

    mostrarNotificacion(
      `Excel generado: ${productosFirebase.length} productos.`
    );

  } catch (error) {
    console.error("Error exportando inventario:", error);
    mostrarNotificacion(
      "No se pudo exportar el inventario. Revisa tu conexión."
    );
  }
});

// ==========================================
// CHECKOUT: MODAL
// ==========================================

const modalCheckout = document.createElement("div");

modalCheckout.id = "modalCheckout";
modalCheckout.className = "modal";

modalCheckout.innerHTML = `
  <div class="modal-content">
    <button type="button" class="close-modal" id="cerrarCheckout">×</button>

    <span class="eyebrow">AZTEC TOOL OUTLET</span>
    <h2>FINALIZAR COMPRA</h2>

    <form id="formCheckout">

      <label for="clienteNombre">Nombre completo</label>
      <input id="clienteNombre" required maxlength="100"
        placeholder="Nombre de quien realiza el pedido">

      <label for="clienteTelefono">Teléfono de contacto</label>
      <input id="clienteTelefono" type="tel" required
        maxlength="20" placeholder="Tu número de teléfono">

      <label for="puntoEntrega">Punto de entrega</label>
      <select id="puntoEntrega" required>
        <option value="">Selecciona un punto</option>
        ${PUNTOS_ENTREGA.map(punto => `
          <option value="${escaparHTML(punto)}">
            ${escaparHTML(punto)}
          </option>
        `).join("")}
      </select>

      <label for="metodoPago">Método de pago</label>
      <select id="metodoPago" required>
        <option value="">Selecciona un método</option>
        <option value="transferencia">Transferencia bancaria</option>
        <option value="efectivo">Efectivo al recoger</option>
      </select>

      <div id="informacionPago" class="cart-note">
        Selecciona un método de pago para ver la información.
      </div>

      <div class="cart-total">
        <span>Total del pedido:</span>
        <strong id="totalCheckout">$0.00</strong>
      </div>

      <p class="cart-note">
        Al confirmar, se generará un pedido pendiente de pago.
        La compra no se considerará pagada hasta que un administrador
        confirme el pago.
      </p>

      <button type="submit" id="confirmarPedido"
        class="btn-primary full-button">
        CONFIRMAR PEDIDO
      </button>
    </form>
  </div>
`;

document.body.appendChild(modalCheckout);

const formCheckout = document.getElementById("formCheckout");
const metodoPago = document.getElementById("metodoPago");
const informacionPago = document.getElementById("informacionPago");
const totalCheckout = document.getElementById("totalCheckout");
const confirmarPedido = document.getElementById("confirmarPedido");

// ==========================================
// INFORMACIÓN DE PAGO
// ==========================================

metodoPago.addEventListener("change", () => {
  if (metodoPago.value === "transferencia") {
    informacionPago.innerHTML = `
      <strong>DATOS BANCARIOS PROVISIONALES</strong>
      <p>Banco: ${escaparHTML(DATOS_BANCARIOS.banco)}</p>
      <p>Titular: ${escaparHTML(DATOS_BANCARIOS.titular)}</p>
      <p>Cuenta: ${escaparHTML(DATOS_BANCARIOS.cuenta)}</p>
      <p><strong>ATENCIÓN:</strong> No realices transferencias.
      Los datos bancarios reales están pendientes de configurar.</p>
    `;
  } else if (metodoPago.value === "efectivo") {
    informacionPago.innerHTML = `
      <strong>PAGO EN EFECTIVO</strong>
      <p>El pago se realizará al recoger tu pedido
      en el punto de entrega seleccionado.</p>
    `;
  } else {
    informacionPago.textContent =
      "Selecciona un método de pago para ver la información.";
  }
});

// ==========================================
// ABRIR Y CERRAR CHECKOUT
// ==========================================

botonFinalizarCompra.addEventListener("click", () => {
  if (carrito.length === 0) {
    mostrarNotificacion("Tu carrito está vacío.");
    return;
  }

  const total = carrito.reduce(
    (suma, item) => suma + Number(item.precio || 0),
    0
  );

  totalCheckout.textContent = formatoPrecio(total);

  modalCheckout.classList.add("active");
  modalCarrito?.classList.remove("active");
});

document.getElementById("cerrarCheckout").addEventListener("click", () => {
  modalCheckout.classList.remove("active");
});

modalCheckout.addEventListener("click", evento => {
  if (evento.target === modalCheckout) {
    modalCheckout.classList.remove("active");
  }
});

// ==========================================
// COMPROBANTE DE PEDIDO
// ==========================================

function imprimirComprobante(pedido, ventana) {
  const productosHTML = pedido.productos.map(item => `
    <tr>
      <td>${escaparHTML(item.nombre)}</td>
      <td>${item.cantidad}</td>
      <td>${formatoPrecio(item.precio)}</td>
      <td>${formatoPrecio(item.precio * item.cantidad)}</td>
    </tr>
  `).join("");

  const fecha = new Date().toLocaleString("es-MX");

  ventana.document.open();

  ventana.document.write(`
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Comprobante ${escaparHTML(pedido.folio)}</title>

      <style>
        body {
          font-family: Arial, sans-serif;
          max-width: 750px;
          margin: 35px auto;
          padding: 25px;
          color: #222;
        }

        h1 {
          color: #c62828;
          margin-bottom: 5px;
        }

        .folio {
          font-size: 18px;
          font-weight: bold;
        }

        table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 25px;
        }

        th, td {
          border-bottom: 1px solid #ddd;
          padding: 12px 8px;
          text-align: left;
        }

        .total {
          text-align: right;
          font-size: 23px;
          margin-top: 25px;
          font-weight: bold;
        }

        .aviso {
          padding: 16px;
          background: #eee;
          margin-top: 25px;
          line-height: 1.6;
        }

        .acciones {
          display: flex;
          gap: 12px;
          margin-top: 25px;
        }

        button {
          padding: 14px 20px;
          background: #c62828;
          color: white;
          border: 0;
          cursor: pointer;
          font-weight: bold;
        }

        @media print {
          .acciones {
            display: none;
          }

          body {
            margin: 0 auto;
          }
        }
      </style>
    </head>

    <body>
      <h1>AZTEC TOOL OUTLET</h1>
      <h2>Comprobante de pedido</h2>

      <p class="folio">Folio: ${escaparHTML(pedido.folio)}</p>
      <p><strong>Fecha:</strong> ${fecha}</p>
      <p><strong>Cliente:</strong> ${escaparHTML(pedido.cliente.nombre)}</p>
      <p><strong>Teléfono:</strong> ${escaparHTML(pedido.cliente.telefono)}</p>
      <p><strong>Punto de entrega:</strong> ${escaparHTML(pedido.entrega)}</p>
      <p><strong>Método de pago:</strong> ${escaparHTML(pedido.metodoPago)}</p>

      <table>
        <thead>
          <tr>
            <th>Producto</th>
            <th>Cantidad</th>
            <th>Precio</th>
            <th>Subtotal</th>
          </tr>
        </thead>

        <tbody>${productosHTML}</tbody>
      </table>

      <p class="total">Total: ${formatoPrecio(pedido.total)}</p>

      <div class="aviso">
        <strong>Estado del pedido:</strong> Pendiente de pago.
        <br>
        Este comprobante confirma el registro del pedido,
        pero no acredita que se haya realizado el pago.
        <br><br>
        ${
          pedido.metodoPago === "transferencia"
            ? "Los datos bancarios reales están pendientes de configurar. No realices transferencias con datos provisionales."
            : "El pago se realizará en efectivo al recoger el pedido."
        }
      </div>

      <p>Gracias por elegir AZTEC TOOL OUTLET.</p>

      <div class="acciones">
        <button onclick="window.print()">
          IMPRIMIR / GUARDAR COMO PDF
        </button>
      </div>
    </body>
    </html>
  `);

  ventana.document.close();
}

// ==========================================
// GUARDAR PEDIDO EN FIREBASE
// ==========================================

formCheckout.addEventListener("submit", async evento => {
  evento.preventDefault();

  if (confirmarPedido.disabled) return;

  if (carrito.length === 0) {
    mostrarNotificacion("No hay productos en el carrito.");
    return;
  }

  const nombre = document.getElementById("clienteNombre").value.trim();
  const telefono = document.getElementById("clienteTelefono").value.trim();
  const entrega = document.getElementById("puntoEntrega").value;
  const pago = metodoPago.value;

  if (!nombre || !telefono || !entrega || !pago) {
    mostrarNotificacion("Completa todos los campos.");
    return;
  }

  if (!PUNTOS_ENTREGA.includes(entrega)) {
    mostrarNotificacion("Selecciona un punto de entrega válido.");
    return;
  }

  if (!["transferencia", "efectivo"].includes(pago)) {
    mostrarNotificacion("Selecciona un método de pago válido.");
    return;
  }

  const cantidades = {};

  carrito.forEach(item => {
    cantidades[item.id] = (cantidades[item.id] || 0) + 1;
  });

  const productosPedido = [];

  for (const [id, cantidad] of Object.entries(cantidades)) {
    const productoActual = productos.find(item => item.id === id);

    if (
      !productoActual ||
      productoActual.publicado !== true ||
      productoActual.modalidad === "pedido" ||
      cantidad > Number(productoActual.stock)
    ) {
      mostrarNotificacion(
        "Un producto ya no tiene existencias suficientes. Revisa tu carrito."
      );
      return;
    }

    productosPedido.push({
      productoId: id,
      codigo: String(productoActual.codigo || ""),
      nombre: String(productoActual.nombre || ""),
      precio: Number(productoActual.precio),
      cantidad
    });
  }

  const total = productosPedido.reduce(
    (suma, item) => suma + item.precio * item.cantidad,
    0
  );

  const folio = "ATO-" + Date.now().toString(36).toUpperCase();

  const pedido = {
    folio,

    cliente: {
      nombre,
      telefono
    },

    productos: productosPedido,
    total,
    entrega,
    metodoPago: pago,

    estadoPedido: "Pendiente",
    estadoPago: "Pendiente",

    creado: serverTimestamp()
  };

  // Abrir comprobante antes de esperar la respuesta de Firebase.
  const ventanaComprobante = window.open("", "_blank");

  if (ventanaComprobante) {
    ventanaComprobante.document.open();
    ventanaComprobante.document.write(`
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="UTF-8">
        <title>Preparando comprobante</title>
      </head>
      <body>
        <h2>AZTEC TOOL OUTLET</h2>
        <p>Registrando tu pedido. Espera un momento...</p>
      </body>
      </html>
    `);
    ventanaComprobante.document.close();
  }

  try {
    confirmarPedido.disabled = true;
    confirmarPedido.textContent = "GUARDANDO PEDIDO...";

    await addDoc(pedidosRef, pedido);

    if (ventanaComprobante && !ventanaComprobante.closed) {
      imprimirComprobante(pedido, ventanaComprobante);
    } else {
      mostrarNotificacion(
        "Pedido guardado. El navegador bloqueó el comprobante; permite ventanas emergentes para imprimirlo."
      );
    }

    carrito = [];
    actualizarCarrito();
    formCheckout.reset();

    informacionPago.textContent =
      "Selecciona un método de pago para ver la información.";

    modalCheckout.classList.remove("active");

    mostrarNotificacion(
      `Pedido ${folio} registrado correctamente.`
    );

  } catch (error) {
    if (ventanaComprobante && !ventanaComprobante.closed) {
      ventanaComprobante.close();
    }

    console.error("Error guardando pedido:", error);

    mostrarNotificacion(
      "No se pudo registrar el pedido. Revisa las reglas de Firebase y tu conexión."
    );

  } finally {
    confirmarPedido.disabled = false;
    confirmarPedido.textContent = "CONFIRMAR PEDIDO";
  }
});

// ==========================================
// PANEL ADMINISTRATIVO DE PEDIDOS
// ==========================================

const seccionPedidosAdmin = document.createElement("section");

seccionPedidosAdmin.id = "seccionPedidosAdmin";

seccionPedidosAdmin.innerHTML = `
  <hr>
  <h3>PEDIDOS Y VENTAS</h3>
  <p>Consulta los pedidos y confirma los pagos recibidos.</p>
  <div id="listaAdminPedidos"></div>
`;

panelAdmin?.appendChild(seccionPedidosAdmin);

const listaAdminPedidos = document.getElementById("listaAdminPedidos");

// ==========================================
// MOSTRAR PEDIDOS EN ADMINISTRACIÓN
// ==========================================

function mostrarPedidosAdmin(pedidos) {
  if (!listaAdminPedidos) return;

  if (pedidos.length === 0) {
    listaAdminPedidos.innerHTML = `
      <p>Aún no hay pedidos registrados.</p>
    `;
    return;
  }

  listaAdminPedidos.innerHTML = pedidos.map(pedido => {
    const productosHTML = (pedido.productos || []).map(item => `
      <li>
        ${escaparHTML(item.nombre)} × ${Number(item.cantidad)}
      </li>
    `).join("");

    return `
      <article class="admin-product-row">
        <div>
          <strong>${escaparHTML(pedido.folio || "Pedido")}</strong>

          <p>Cliente: ${escaparHTML(pedido.cliente?.nombre || "")}</p>
          <p>Teléfono: ${escaparHTML(pedido.cliente?.telefono || "")}</p>
          <p>Entrega: ${escaparHTML(pedido.entrega || "")}</p>
          <p>Método: ${escaparHTML(pedido.metodoPago || "")}</p>

          <ul>${productosHTML}</ul>

          <p><strong>Total: ${formatoPrecio(pedido.total)}</strong></p>

          <p>Pago:
            <strong>${escaparHTML(pedido.estadoPago || "Pendiente")}</strong>
          </p>

          <p>Pedido:
            <strong>${escaparHTML(pedido.estadoPedido || "Pendiente")}</strong>
          </p>
        </div>

        <div class="admin-row-actions">
          ${
            pedido.estadoPago !== "Pagado"
              ? `<button class="admin-secondary"
                  data-confirmar-pago="${escaparHTML(pedido.id)}">
                  CONFIRMAR PAGO
                </button>`
              : `<span>Pago confirmado</span>`
          }

          ${
            pedido.estadoPedido !== "Entregado"
              ? `<button class="admin-danger"
                  data-entregar-pedido="${escaparHTML(pedido.id)}">
                  MARCAR ENTREGADO
                </button>`
              : `<span>Pedido entregado</span>`
          }
        </div>
      </article>
    `;
  }).join("");
}

// ==========================================
// CONFIRMAR PAGO Y DESCONTAR INVENTARIO
// ==========================================

listaAdminPedidos?.addEventListener("click", async evento => {
  const botonPago = evento.target.closest("[data-confirmar-pago]");
  const botonEntregado = evento.target.closest("[data-entregar-pedido]");

  if (!usuarioActual) return;

  try {
    // ======================================
    // CONFIRMAR PAGO
    // ======================================

    if (botonPago) {
      if (!confirm(
        "Confirma que ya recibiste y verificaste el pago. Se descontarán las existencias del inventario."
      )) return;

      const pedidoId = botonPago.dataset.confirmarPago;
      const pedidoRef = doc(db, "pedidos", pedidoId);

      const resultado = await runTransaction(db, async transaction => {
        const pedidoSnapshot = await transaction.get(pedidoRef);

        if (!pedidoSnapshot.exists()) {
          throw new Error("PEDIDO_NO_ENCONTRADO");
        }

        const pedido = pedidoSnapshot.data();

        // No volver a descontar un pedido ya pagado.
        if (pedido.estadoPago === "Pagado") {
          return { yaPagado: true };
        }

        if (
          !Array.isArray(pedido.productos) ||
          pedido.productos.length === 0
        ) {
          throw new Error("PEDIDO_SIN_PRODUCTOS");
        }

        // Agrupar las cantidades por ID de producto.
        const cantidades = new Map();

        for (const item of pedido.productos) {
          const id = String(item.productoId || "");
          const cantidad = Number(item.cantidad);

          if (
            !id ||
            !Number.isInteger(cantidad) ||
            cantidad <= 0
          ) {
            throw new Error("PRODUCTO_PEDIDO_INVALIDO");
          }

          cantidades.set(
            id,
            (cantidades.get(id) || 0) + cantidad
          );
        }

        // Primero se leen todos los productos.
        const productosLeidos = [];

        for (const [id, cantidad] of cantidades.entries()) {
          const productoRef = doc(db, "productos", id);
          const productoSnapshot = await transaction.get(productoRef);

          if (!productoSnapshot.exists()) {
            throw new Error("PRODUCTO_NO_ENCONTRADO:" + id);
          }

          const producto = productoSnapshot.data();
          const stockActual = Number(producto.stock);

          if (
            !Number.isInteger(stockActual) ||
            stockActual < cantidad
          ) {
            throw new Error(
              "STOCK_INSUFICIENTE:" +
              (producto.nombre || id)
            );
          }

          productosLeidos.push({
            referencia: productoRef,
            nuevoStock: stockActual - cantidad
          });
        }

        // Después se actualizan las existencias.
        for (const producto of productosLeidos) {
          transaction.update(producto.referencia, {
            stock: producto.nuevoStock,
            actualizado: serverTimestamp()
          });
        }

        // Confirmar el pago dentro de la misma transacción.
        transaction.update(pedidoRef, {
          estadoPago: "Pagado",
          actualizado: serverTimestamp(),
          inventarioDescontado: true,
          inventarioDescontadoEn: serverTimestamp()
        });

        return { yaPagado: false };
      });

      if (resultado.yaPagado) {
        mostrarNotificacion(
          "Este pedido ya estaba pagado. No se volvió a descontar inventario."
        );
      } else {
        mostrarNotificacion(
          "Pago confirmado y existencias descontadas correctamente."
        );
      }
    }

    // ======================================
    // MARCAR PEDIDO COMO ENTREGADO
    // ======================================

    if (botonEntregado) {
      if (!confirm("¿Confirmas que el pedido ya fue entregado?")) {
        return;
      }

      await updateDoc(
        doc(db, "pedidos", botonEntregado.dataset.entregarPedido),
        {
          estadoPedido: "Entregado",
          actualizado: serverTimestamp()
        }
      );

      mostrarNotificacion("Pedido marcado como entregado.");
    }

  } catch (error) {
    console.error("Error actualizando pedido:", error);

    const mensaje = String(error?.message || "");

    if (mensaje.startsWith("STOCK_INSUFICIENTE:")) {
      mostrarNotificacion(
        "No se confirmó el pago: existencias insuficientes de " +
        mensaje.split(":").slice(1).join(":")
      );

    } else if (mensaje === "PEDIDO_NO_ENCONTRADO") {
      mostrarNotificacion("No se encontró el pedido.");

    } else if (
      mensaje === "PEDIDO_SIN_PRODUCTOS" ||
      mensaje === "PRODUCTO_PEDIDO_INVALIDO"
    ) {
      mostrarNotificacion(
        "El pedido tiene datos inválidos. No se modificó el inventario."
      );

    } else if (mensaje.startsWith("PRODUCTO_NO_ENCONTRADO:")) {
      mostrarNotificacion(
        "Uno de los productos ya no existe. No se modificó el inventario."
      );

    } else {
      mostrarNotificacion(
        "No se pudo actualizar el pedido. Revisa permisos y conexión."
      );
    }
  }
});

// ==========================================
// ESCUCHAR PEDIDOS COMO ADMINISTRADOR
// ==========================================

async function iniciarEscuchaPedidosAdmin(user) {
  if (detenerPedidosAdmin) {
    detenerPedidosAdmin();
    detenerPedidosAdmin = null;
  }

  try {
    const adminDoc = await getDoc(
      doc(db, "administradores", user.uid)
    );

    if (!adminDoc.exists() || adminDoc.data().activo !== true) {
      if (listaAdminPedidos) listaAdminPedidos.innerHTML = "";
      return;
    }

    detenerPedidosAdmin = onSnapshot(
      pedidosRef,
      snapshot => {
        const pedidos = snapshot.docs.map(documento => ({
          id: documento.id,
          ...documento.data()
        }));

        pedidos.sort((a, b) => {
          const fechaA = a.creado?.seconds || 0;
          const fechaB = b.creado?.seconds || 0;
          return fechaB - fechaA;
        });

        mostrarPedidosAdmin(pedidos);
      },
      error => {
        console.error("Error consultando pedidos:", error);

        if (listaAdminPedidos) {
          listaAdminPedidos.textContent =
            "No se pudieron cargar los pedidos. Revisa las reglas de Firebase.";
        }
      }
    );

  } catch (error) {
    console.error("No se pudo verificar el administrador:", error);
  }
}

// ==========================================
// INICIO
// ==========================================

crearSeccionContacto();
actualizarCarrito();

console.log("AZTEC TOOL OUTLET: sistema completo cargado.");