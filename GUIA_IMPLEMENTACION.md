# Guía de Implementación — Vientos del Sur (Purranque)

**Proyecto de Asistencia Técnica · INACAP Sede Osorno**  
**Empresa:** Sociedad Procesadora de Alimentos Corte Alto Ltda. (*Vientos del Sur*)

Esta carpeta (`/home/antigravity/vientos-del-sur`) contiene todo lo necesario para operar la aplicación como **App Móvil (PWA)** conectada en vivo a **Google Sheets**, sin costos de servidor ni licencias.

---

## Contenido del Paquete

| Archivo | Función |
| :--- | :--- |
| `index.html` | Aplicación completa (móvil + panel gerencial + lector nativo `.xls` / `.xlsx` de UltraPOS). |
| `manifest.webmanifest` | Configuración para instalarla en pantalla de inicio en Android y iPhone. |
| `sw.js` | Service Worker para abrir la app rápido y seguir operando si baja la señal en cámara de frío/bodega. |
| `icon.svg`, `icon-192.png`, `icon-512.png` | Íconos oficiales de la app móvil **VS — Vientos del Sur**. |
| `google-apps-script.gs` | Código del conector **bidireccional** (`doGet` + `doPost`) para compartir datos entre celulares y PC vía Google Sheets. |

---

## Paso 1: Conectar Google Sheets Bidireccional (5 minutos)

Esto permite que **bodega** registre recepciones/mermas en un celular y la **dueña** vea el Resumen Gerencial en tiempo real desde otro equipo.

1. Abre **Google Drive** y crea una **Hoja de cálculo de Google** nueva (ej.: `BD Vientos del Sur`).
2. En el menú superior, ve a **Extensiones → Apps Script**.
3. Borra el código que aparece por defecto, copia y pega todo el contenido de `google-apps-script.gs` y guarda (`Ctrl + S`).
4. Haz clic en **Implementar → Nueva implementación**.
5. En tipo (ícono de engranaje), elige **Aplicación web**:
   - **Descripción:** `API Vientos del Sur`
   - **Ejecutar como:** `Yo`
   - **Quién tiene acceso:** `Cualquier usuario`
6. Haz clic en **Implementar**, autoriza los permisos de Google y copia la **URL de la aplicación web** (termina en `/exec`).
7. En la app de Vientos del Sur, abre **Datos / Google Sheets**:
   - Pega la URL y presiona **Guardar URL**.
   - Presiona **1. Probar Conexión** (debe mostrar el nombre de tu planilla).
   - Presiona **2. Subir a Sheets ↑** para crear automáticamente las 8 pestañas limpias (sin guiones bajos).
   - Activa **Auto-subir cambios a Google Sheets automáticamente al guardar**.
8. En el celular de la dueña (u otro dispositivo), pega la misma URL y presiona **3. Cargar de Sheets ↓** para ver los datos en vivo.

---

## Paso 2: Publicar Gratis e Instalar en Celulares (2 minutos)

### Opción más rápida (Netlify Drop — gratis, sin cuenta obligatoria para probar)
1. Ingresa a [https://app.netlify.com/drop](https://app.netlify.com/drop) desde un computador.
2. Arrastra la carpeta completa `vientos-del-sur` dentro del recuadro.
3. En segundos obtendrás un enlace seguro `https://...netlify.app` (puedes crear cuenta gratuita para conservar el link permanente y personalizar el nombre, ej. `vientos-del-sur.netlify.app`).

### Alternativa: GitHub Pages
1. Sube los archivos de `vientos-del-sur/` a un repositorio de GitHub.
2. En **Settings → Pages**, selecciona la rama `main` y guarda.

### Instalar como App Móvil (PWA)
- **Android (Chrome):** abre el link `https://...` → toca el menú **⋮ → Instalar aplicación** (o el botón **Instalar App** dentro de *Datos / Google Sheets*).
- **iPhone (Safari):** abre el link → toca el botón **Compartir (cuadrado con flecha)** → **Agregar a inicio**.

---

## Paso 3: Rutina Operativa Diaria en el Local (5 minutos/día)

1. **Día 0 (Arranque real):**
   - Entra a **Datos / Google Sheets → Respaldo y Excel → Empezar en Blanco** (mantiene tus 14 productos y los **8 proveedores oficiales** listos).
   - En **KPIs / INACAP**, verifica el nombre del responsable por defecto y tus líneas base / metas oficiales (`60 min`, `65%`, `80%`, `3,75%`, `15%`, `23%`).
   - En **Recepción → Inventario Inicial**, carga el conteo físico de cámara de frío, vitrina y bodega con sus fechas de vencimiento.
2. **Al recibir camión / proveedor:**
   - Entra a **Recepción** (el cronómetro de recepción parte automáticamente y calcula los minutos al guardar).
   - Elige el proveedor: el detalle mostrará automáticamente sus productos asociados y podrás agregar múltiples ítems por factura con **+ Agregar otro producto** o **Cargar todos los del proveedor**.
   - Ingresa temperatura (°C), cantidad facturada vs. recibida y vencimiento; la app calcula diferencias en cantidad y pesos (`$`) y genera automáticamente cada `idLote`.
3. **Al cierre de caja UltraPOS:**
   - Exporta `ListadoVentaProductos2.xls` desde UltraPOS.
   - En **Ventas POS**, elige la fecha del cierre y sube el archivo `.xls` tal cual sale de caja.
   - Si aparecieron productos nuevos en UltraPOS, deja marcada la casilla **Auto-crear productos nuevos en Catálogo** y presiona **Confirmar e Importar**.
4. **Control FEFO y Pedidos:**
   - Revisa **FEFO**: aplica **20% de descuento / prioridad en vitrina** a los lotes `AMARILLO` y retira como merma cualquier lote `ROJO`.
   - En **Stock / Reposición**, presiona **Pedido WhatsApp** para copiar la lista valorizada de productos en quiebre o punto de reorden y enviarla directo a tus proveedores.
