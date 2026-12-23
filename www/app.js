let esPro = localStorage.getItem('calcnegocio_pro') === 'true';

function actualizarUIPro() {
  const btn = document.getElementById('btn-header-pro');
  if (esPro) {
    btn.innerText = '★ PRO Activo';
    btn.classList.add('pro-active');
    document.getElementById('pro-nombre-box').style.display = 'block';
    document.getElementById('card-historial').style.display = 'block';
    document.getElementById('nombre-negocio').value = localStorage.getItem('calcnegocio_nombre') || '';
    renderHistorial();
  }
}

function abrirModalPro() { if (!esPro) document.getElementById('modal-pro').classList.add('open'); }
function cerrarModalPro() { document.getElementById('modal-pro').classList.remove('open'); }

async function comprarPro() {
  try {
    if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.NativePurchases) {
      const res = await window.Capacitor.Plugins.NativePurchases.purchaseProduct({ productIdentifier: 'version_pro_vitalicia' });
      if (res) activarProLocal();
    } else {
      alert('La compra oficial ($39 MXN) se activará automáticamente en Google Play Store al publicar la app.');
    }
  } catch (e) {
    alert('No se pudo completar la compra: ' + (e.message || 'Cancelado'));
  }
}

async function restaurarPro() {
  try {
    if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.NativePurchases) {
      await window.Capacitor.Plugins.NativePurchases.restorePurchases();
      activarProLocal();
    } else {
      alert('Disponible al descargar desde Google Play.');
    }
  } catch (e) { alert('No se encontraron compras previas.'); }
}

function activarProLocal() {
  esPro = true;
  localStorage.setItem('calcnegocio_pro', 'true');
  cerrarModalPro();
  actualizarUIPro();
  alert('¡Versión PRO activada de por vida!');
}

function guardarNombreNegocio() {
  localStorage.setItem('calcnegocio_nombre', document.getElementById('nombre-negocio').value.trim());
}

function showTab(id, el) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.getElementById('sec-' + id).classList.add('active');
  el.classList.add('active');
}

function setCom(val) { document.getElementById('comision').value = val; calcPrecio(); }
function calcPrecio() {
  const costo = parseFloat(document.getElementById('costo').value) || 0;
  const margen = (parseFloat(document.getElementById('margen').value) || 0) / 100;
  const com = (parseFloat(document.getElementById('comision').value) || 0) / 100;
  const desc = (parseFloat(document.getElementById('descuento').value) || 0) / 100;
  const fijos = parseFloat(document.getElementById('gastosFijos').value) || 0;

  const gananciaDeseada = costo * margen;
  const base = costo + gananciaDeseada;
  const divisor = (1 - com) * (1 - desc);
  const precioFinal = divisor > 0 ? base / divisor : 0;
  const precioConDesc = precioFinal * (1 - desc);
  const comisionPesos = precioConDesc * com;

  document.getElementById('res-com').innerText = '$' + comisionPesos.toFixed(2);
  document.getElementById('res-gan').innerText = '$' + gananciaDeseada.toFixed(2);
  document.getElementById('res-final').innerText = '$' + precioFinal.toFixed(2);

  const rowEq = document.getElementById('row-equilibrio');
  if (fijos > 0 && gananciaDeseada > 0) {
    rowEq.style.display = 'flex';
    document.getElementById('res-eq').innerText = Math.ceil(fijos / gananciaDeseada) + ' pzas/mes';
  } else {
    rowEq.style.display = 'none';
  }
}

let mesesActual = 6;
function setMSI(tasa) {
  document.getElementById('msi-tasa').value = tasa;
  mesesActual = tasa <= 9 ? 3 : tasa <= 12 ? 6 : tasa <= 15 ? 9 : 12;
  calcMSI();
}
function calcMSI() {
  const monto = parseFloat(document.getElementById('msi-monto').value) || 0;
  const tasa = (parseFloat(document.getElementById('msi-tasa').value) || 0) / 100;
  const cobrar = tasa < 1 ? monto / (1 - tasa) : 0;
  document.getElementById('msi-costo').innerText = '$' + (cobrar - monto).toFixed(2);
  document.getElementById('msi-mensual').innerText = '$' + (cobrar / mesesActual).toFixed(2);
  document.getElementById('msi-cobrar').innerText = '$' + cobrar.toFixed(2);
}

let movs = JSON.parse(localStorage.getItem('calcnegocio_movs')) || new Array();
let historial = JSON.parse(localStorage.getItem('calcnegocio_hist')) || new Array();

function renderCaja() {
  const lista = document.getElementById('lista-movs');
  lista.innerHTML = '';
  let tin = 0, tout = 0;
  movs.forEach(m => {
    if (m.tipo === 'in') tin += m.monto; else tout += m.monto;
    lista.innerHTML += '<div class="mov-item"><span>' + m.desc + '</span><span class="' + (m.tipo === 'in' ? 'mov-in' : 'mov-out') + '">' + (m.tipo === 'in' ? '+' : '-') + '$' + m.monto.toFixed(2) + '</span></div>';
  });
  document.getElementById('caja-in').innerText = '$' + tin.toFixed(2);
  document.getElementById('caja-out').innerText = '$' + tout.toFixed(2);
  document.getElementById('caja-total').innerText = '$' + (tin - tout).toFixed(2);
  localStorage.setItem('calcnegocio_movs', JSON.stringify(movs));
}

function addMov() {
  const desc = document.getElementById('mov-desc').value.trim() || 'Movimiento';
  const monto = parseFloat(document.getElementById('mov-monto').value);
  const tipo = document.getElementById('mov-tipo').value;
  if (!monto || monto <= 0) return;
  movs.unshift({ desc: desc, monto: monto, tipo: tipo });
  document.getElementById('mov-desc').value = '';
  document.getElementById('mov-monto').value = '';
  renderCaja();
}

function limpiarCaja() {
  if (confirm('¿Borrar los movimientos de hoy?')) { movs = new Array(); renderCaja(); }
}

function guardarHistorialPro() {
  if (!esPro) return abrirModalPro();
  const tot = document.getElementById('caja-total').innerText;
  historial.unshift({ fecha: new Date().toLocaleDateString(), saldo: tot });
  if (historial.length > 30) historial.pop();
  localStorage.setItem('calcnegocio_hist', JSON.stringify(historial));
  renderHistorial();
  alert('Cierre guardado en tu historial PRO.');
}

function renderHistorial() {
  const div = document.getElementById('lista-historial');
  div.innerHTML = historial.map(h => '<div class="mov-item"><span>' + h.fecha + '</span><span class="mov-in">' + h.saldo + '</span></div>').join('');
}

function copiarCorte() {
  const negocio = esPro && localStorage.getItem('calcnegocio_nombre') ? localStorage.getItem('calcnegocio_nombre') : 'CalcNegocio';
  const tin = document.getElementById('caja-in').innerText;
  const tout = document.getElementById('caja-out').innerText;
  const tot = document.getElementById('caja-total').innerText;
  const texto = '*CORTE DE CAJA - ' + negocio + ' (' + new Date().toLocaleDateString() + ')*\nEntradas: ' + tin + '\nSalidas: ' + tout + '\n*Saldo Neto: ' + tot + '*';
  navigator.clipboard.writeText(texto).then(() => alert('Resumen copiado. Pégalo en WhatsApp.'));
}

renderCaja();
actualizarUIPro();
