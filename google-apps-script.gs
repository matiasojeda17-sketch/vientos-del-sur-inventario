/**
 * Conector Bidireccional Google Apps Script para Vientos del Sur
 * (Sociedad Procesadora de Alimentos Corte Alto Ltda. - Purranque, Los Lagos)
 * Proyecto de Asistencia Técnica — INACAP Sede Osorno
 *
 * CARACTERÍSTICAS:
 * - Bidireccional: doGet() descarga la BD compartida y doPost() guarda cambios.
 * - Esquema 100% limpio sin guiones bajos en hojas ni columnas.
 * - Control de concurrencia con LockService (bodega + dueña en simultáneo).
 *
 * INSTALACIÓN (5 minutos):
 * 1. Crea una Planilla de Google nueva en Google Drive (ej: "BD Vientos del Sur").
 * 2. Menú Extensiones -> Apps Script.
 * 3. Borra el contenido inicial, pega todo este archivo y guarda (Ctrl+S).
 * 4. Clic en "Implementar" -> "Nueva implementación" -> tipo "Aplicación web".
 * 5. Ejecutar como: "Yo" | Quién tiene acceso: "Cualquier usuario".
 * 6. Autoriza los permisos y copia la URL terminada en /exec.
 * 7. Pega esa URL en la app -> "Datos / Google Sheets" -> "Probar Conexión".
 */

var TABLASLISTA = [
  'Proveedores',
  'CatalogoProductos',
  'Recepciones',
  'DetalleRecepcion',
  'LotesFefo',
  'VentasPos',
  'MermasAjustes'
];

var COLUMNASBOOLEAN = {
  activo: true,
  registroMismoDia: true,
  autoSyncSheets: true
};

var COLUMNASNUMERO = {
  codigoPos: true,
  costoNeto: true,
  precioVenta: true,
  leadTimeDias: true,
  plazoEntregaDias: true,
  stockSeguridad: true,
  stockMaximo: true,
  alertaFefoDias: true,
  temperaturaGrados: true,
  tiempoMinutos: true,
  duracionSegundos: true,
  cantidadFacturada: true,
  cantidadRecibida: true,
  diferenciaCantidad: true,
  costoUnitario: true,
  diferenciaPesos: true,
  subtotalNeto: true,
  cantidadInicial: true,
  cantidadDisponible: true,
  cantidadVendida: true,
  ventaTotal: true,
  costoRealTotal: true,
  margenReal: true,
  cantidad: true,
  valorPerdida: true,
  baseTiempoMin: true,
  metaTiempoMin: true,
  baseOportunoPct: true,
  metaOportunoPct: true,
  baseCompletitudPct: true,
  metaCompletitudPct: true,
  baseMermasPct: true,
  metaMermasPct: true,
  baseReordenPct: true,
  metaReordenPct: true,
  baseMargenPct: true,
  metaMargenPct: true
};

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function parseTypedCell(col, val) {
  if (val === '' || val === null || val === undefined) return '';
  if (COLUMNASBOOLEAN[col]) {
    if (typeof val === 'boolean') return val;
    var s = String(val).toLowerCase().trim();
    return s === 'true' || s === 'verdadero' || s === 'sí' || s === 'si' || s === '1';
  }
  if (COLUMNASNUMERO[col]) {
    var n = Number(val);
    return isNaN(n) ? 0 : n;
  }
  if (val instanceof Date) {
    return Utilities.formatDate(val, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  }
  return String(val);
}

function doGet(e) {
  try {
    var action = (e && e.parameter && e.parameter.action) ? String(e.parameter.action) : 'load';
    var ss = SpreadsheetApp.getActiveSpreadsheet();

    if (action === 'ping') {
      return jsonResponse({
        ok: true,
        mensaje: 'Conexión exitosa con Google Sheets',
        planilla: ss.getName(),
        horaServidor: new Date().toISOString()
      });
    }

    var resultado = { ok: true, data: {} };

    // Leer ConfiguracionNegocio (clave / valor)
    var hojaCfg = ss.getSheetByName('ConfiguracionNegocio');
    var cfg = {};
    if (hojaCfg && hojaCfg.getLastRow() >= 2) {
      var cfgVals = hojaCfg.getDataRange().getValues();
      for (var r = 1; r < cfgVals.length; r++) {
        var k = String(cfgVals[r][0] || '').trim();
        if (k) cfg[k] = parseTypedCell(k, cfgVals[r][1]);
      }
    }
    resultado.data.ConfiguracionNegocio = cfg;

    // Leer cada tabla relacional
    TABLASLISTA.forEach(function (nombreTabla) {
      var hoja = ss.getSheetByName(nombreTabla);
      var registros = [];
      if (hoja && hoja.getLastRow() >= 2) {
        var vals = hoja.getDataRange().getValues();
        var headers = vals[0].map(function (h) { return String(h || '').trim(); });
        for (var i = 1; i < vals.length; i++) {
          var row = vals[i];
          var hasValue = row.some(function (c) { return c !== '' && c !== null && c !== undefined; });
          if (!hasValue) continue;
          var obj = {};
          for (var c = 0; c < headers.length; c++) {
            var col = headers[c];
            if (!col) continue;
            if (col === 'lotesDescontadosJson') {
              try { obj.lotesDescontados = JSON.parse(String(row[c] || '[]')); }
              catch (err) { obj.lotesDescontados = []; }
            } else {
              obj[col] = parseTypedCell(col, row[c]);
            }
          }
          registros.push(obj);
        }
      }
      resultado.data[nombreTabla] = registros;
    });

    resultado.actualizado = new Date().toISOString();
    return jsonResponse(resultado);
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message });
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    var rawBody = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    var payload = JSON.parse(rawBody);
    var ss = SpreadsheetApp.getActiveSpreadsheet();

    // Guardar ConfiguracionNegocio (Clave / Valor)
    if (payload.ConfiguracionNegocio) {
      var hojaCfg = ss.getSheetByName('ConfiguracionNegocio') || ss.insertSheet('ConfiguracionNegocio');
      hojaCfg.clearContents();
      var cfgObj = payload.ConfiguracionNegocio;
      var cfgRows = [['parametro', 'valor']];
      Object.keys(cfgObj).forEach(function (k) {
        cfgRows.push([k, cfgObj[k] === null || cfgObj[k] === undefined ? '' : cfgObj[k]]);
      });
      hojaCfg.getRange(1, 1, cfgRows.length, 2).setValues(cfgRows);
      hojaCfg.getRange(1, 1, 1, 2).setFontWeight('bold');
      hojaCfg.setFrozenRows(1);
    }

    // Guardar cada tabla relacional
    var resumenConteo = {};
    TABLASLISTA.forEach(function (nombreTabla) {
      var filas = payload[nombreTabla] || [];
      var hoja = ss.getSheetByName(nombreTabla) || ss.insertSheet(nombreTabla);
      hoja.clearContents();
      resumenConteo[nombreTabla] = filas.length;
      if (!filas.length) return;

      var columnasSet = {};
      filas.forEach(function (f) {
        Object.keys(f).forEach(function (k) {
          columnasSet[k === 'lotesDescontados' ? 'lotesDescontadosJson' : k] = true;
        });
      });
      var columnas = Object.keys(columnasSet);

      var matriz = [columnas];
      filas.forEach(function (fila) {
        matriz.push(columnas.map(function (col) {
          if (col === 'lotesDescontadosJson') {
            return JSON.stringify(fila.lotesDescontados || []);
          }
          var val = fila[col];
          return (val === null || val === undefined) ? '' : val;
        }));
      });

      hoja.getRange(1, 1, matriz.length, columnas.length).setValues(matriz);
      hoja.getRange(1, 1, 1, columnas.length).setFontWeight('bold');
      hoja.setFrozenRows(1);
    });

    return jsonResponse({
      ok: true,
      mensaje: 'Base de datos sincronizada correctamente',
      planilla: ss.getName(),
      registros: resumenConteo,
      actualizado: new Date().toISOString()
    });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message });
  } finally {
    try { lock.releaseLock(); } catch (e2) {}
  }
}
