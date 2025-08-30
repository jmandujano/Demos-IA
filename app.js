// Simple Business Dashboard SPA (ESM-free, vanilla JS)
// - Auth: demo login
// - Routing: hash-based
// - Data: in-memory with localStorage persistence
// - CRUD: Clientes, Productos; Pedidos (crear/eliminar)

(function () {
  const STORAGE_KEY = 'bizdash-demo-db-v1';
  const AUTH_KEY = 'bizdash-auth';

  // -------------------- Utils --------------------
  const uid = () => Math.random().toString(36).slice(2, 10);
  const fmtMoney = (n) => new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(n || 0);
  const todayStr = () => new Date().toISOString().slice(0, 10);

  function saveDb() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  }
  function loadDb() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    try { return JSON.parse(raw); } catch { return null; }
  }
  function isAuthed() {
    try { return JSON.parse(sessionStorage.getItem(AUTH_KEY) || 'false'); } catch { return false; }
  }
  function setAuthed(v, user) {
    sessionStorage.setItem(AUTH_KEY, JSON.stringify(!!v));
    if (v) sessionStorage.setItem(AUTH_KEY + ':user', JSON.stringify(user));
    else sessionStorage.removeItem(AUTH_KEY + ':user');
  }
  function getUser() {
    try { return JSON.parse(sessionStorage.getItem(AUTH_KEY+':user')||'null'); } catch { return null; }
  }
  function navigate(hash) { location.hash = hash; }

  // -------------------- Demo Data --------------------
  const demo = {
    clientes: [
      { id: uid(), nombre: 'María López', email: 'maria.lopez@acme.com', telefono: '+51 999 111 222', empresa: 'ACME SAC' },
      { id: uid(), nombre: 'Juan Pérez', email: 'juan.perez@globex.com', telefono: '+51 988 222 333', empresa: 'Globex Peru' },
      { id: uid(), nombre: 'Lucía Torres', email: 'lucia.torres@initech.com', telefono: '+51 977 444 555', empresa: 'Initech' },
      { id: uid(), nombre: 'Carlos Ruiz', email: 'carlos.ruiz@umbrella.com', telefono: '+51 966 777 888', empresa: 'Umbrella Corp' },
    ],
    productos: [
      { id: uid(), sku: 'PRD-001', nombre: 'Suscripción Pro', precio: 29.9, stock: 120 },
      { id: uid(), sku: 'PRD-002', nombre: 'Suscripción Business', precio: 59.0, stock: 80 },
      { id: uid(), sku: 'PRD-003', nombre: 'Soporte Premium', precio: 120.0, stock: 30 },
      { id: uid(), sku: 'PRD-004', nombre: 'Implementación', precio: 800.0, stock: 12 },
    ],
    pedidos: []
  };
  // seed some pedidos
  demo.pedidos = [
    { id: uid(), fecha: todayStr(), clienteId: demo.clientes[0].id, items: [ { productoId: demo.productos[0].id, cantidad: 3, precio: demo.productos[0].precio } ] },
    { id: uid(), fecha: todayStr(), clienteId: demo.clientes[1].id, items: [ { productoId: demo.productos[1].id, cantidad: 2, precio: demo.productos[1].precio }, { productoId: demo.productos[2].id, cantidad: 1, precio: demo.productos[2].precio } ] },
  ];

  let db = loadDb() || demo;

  // -------------------- Rendering helpers --------------------
  const $ = (sel, root=document) => root.querySelector(sel);
  const $$ = (sel, root=document) => Array.from(root.querySelectorAll(sel));

  function render(root, html) { root.innerHTML = html; }

  function appShell(contentHtml, active = 'dashboard') {
    const user = getUser();
    return `
      <div class="layout">
        <aside class="sidebar">
          <div class="brand">
            <div class="logo">B</div>
            <div>
              <div class="name">BizDash</div>
              <div class="muted" style="font-size:12px">Demo</div>
            </div>
          </div>
          <nav class="nav">
            <a href="#/dashboard" data-link="dashboard" class="${active==='dashboard'?'active':''}">📊 Dashboard</a>
            <a href="#/clientes" data-link="clientes" class="${active==='clientes'?'active':''}">👥 Clientes</a>
            <a href="#/productos" data-link="productos" class="${active==='productos'?'active':''}">🛒 Productos</a>
            <a href="#/pedidos" data-link="pedidos" class="${active==='pedidos'?'active':''}">🧾 Pedidos</a>
            <a href="#/ajustes" data-link="ajustes" class="${active==='ajustes'?'active':''}">⚙️ Ajustes</a>
          </nav>
        </aside>
        <main class="main">
          <div class="topbar">
            <input class="input search" id="globalSearch" placeholder="Buscar en tablas (Ctrl + /)" />
            <div style="display:flex; gap:10px; align-items:center;">
              <span class="muted" style="font-size:13px;">${user ? user.email : ''}</span>
              <button class="btn ghost" id="logoutBtn">Cerrar sesión</button>
            </div>
          </div>
          <div id="view">${contentHtml}</div>
        </main>
      </div>
    `;
  }

  function calcPedidoTotal(p) {
    return (p.items || []).reduce((sum, it) => sum + (it.cantidad * it.precio), 0);
  }

  // -------------------- Views --------------------
  function viewDashboard() {
    const totalIngresos = db.pedidos.reduce((s,p)=>s+calcPedidoTotal(p),0);
    const cards = `
      <div class="grid cards">
        <div class="card"><h3>Clientes</h3><div class="value">${db.clientes.length}</div></div>
        <div class="card"><h3>Productos</h3><div class="value">${db.productos.length}</div></div>
        <div class="card"><h3>Pedidos</h3><div class="value">${db.pedidos.length}</div></div>
        <div class="card"><h3>Ingresos</h3><div class="value">${fmtMoney(totalIngresos)}</div></div>
      </div>
    `;
    const recent = db.pedidos.slice(-5).reverse().map(p => {
      const cli = db.clientes.find(c=>c.id===p.clienteId);
      return `<tr>
        <td>${p.fecha}</td>
        <td>${cli ? cli.nombre : '—'}</td>
        <td>${p.items.length}</td>
        <td>${fmtMoney(calcPedidoTotal(p))}</td>
      </tr>`;
    }).join('');
    const table = `
      <div class="card" style="margin-top:16px;">
        <div class="toolbar">
          <div class="left"><h3 style="margin:0">Pedidos recientes</h3></div>
          <div><a class="btn primary" href="#/pedidos">Gestionar pedidos</a></div>
        </div>
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>Fecha</th><th>Cliente</th><th>Ítems</th><th>Total</th></tr></thead>
            <tbody>${recent || '<tr><td colspan="4" class="muted">Sin pedidos</td></tr>'}</tbody>
          </table>
        </div>
      </div>`;
    return cards + table;
  }

  function viewClientes() {
    return `
      <div class="card">
        <div class="toolbar">
          <div class="left">
            <input class="input" id="clientesFilter" placeholder="Buscar clientes..."/>
          </div>
          <div>
            <button class="btn primary" id="addClienteBtn">+ Nuevo cliente</button>
          </div>
        </div>
        <div id="clienteFormWrap" class="hidden">${formCliente()}</div>
        <div class="table-wrap" style="margin-top:10px;">
          <table class="table" id="clientesTable">
            <thead><tr><th>Nombre</th><th>Email</th><th>Teléfono</th><th>Empresa</th><th></th></tr></thead>
            <tbody>${rowsClientes(db.clientes)}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  function rowsClientes(list) {
    return list.map(c => `<tr data-id="${c.id}">
      <td>${c.nombre}</td>
      <td>${c.email}</td>
      <td>${c.telefono}</td>
      <td>${c.empresa}</td>
      <td style="text-align:right;">
        <button class="btn small" data-act="edit">Editar</button>
        <button class="btn small danger" data-act="del">Eliminar</button>
      </td>
    </tr>`).join('');
  }

  function formCliente(values = {}) {
    return `
      <div class="card" style="margin: 8px 0;">
        <form id="clienteForm">
          <input type="hidden" name="id" value="${values.id||''}">
          <div class="form-grid">
            <div><label>Nombre</label><input class="input" required name="nombre" value="${values.nombre||''}" placeholder="Nombre completo"/></div>
            <div><label>Email</label><input class="input" required type="email" name="email" value="${values.email||''}" placeholder="correo@empresa.com"/></div>
            <div><label>Teléfono</label><input class="input" name="telefono" value="${values.telefono||''}" placeholder="+51 ..."/></div>
            <div><label>Empresa</label><input class="input" name="empresa" value="${values.empresa||''}" placeholder="Empresa"/></div>
          </div>
          <div class="form-actions">
            <button type="button" class="btn" id="cancelCliente">Cancelar</button>
            <button class="btn primary" type="submit">Guardar</button>
          </div>
        </form>
      </div>
    `;
  }

  function viewProductos() {
    return `
      <div class="card">
        <div class="toolbar">
          <div class="left">
            <input class="input" id="productosFilter" placeholder="Buscar productos..."/>
          </div>
          <div>
            <button class="btn primary" id="addProductoBtn">+ Nuevo producto</button>
          </div>
        </div>
        <div id="productoFormWrap" class="hidden">${formProducto()}</div>
        <div class="table-wrap" style="margin-top:10px;">
          <table class="table" id="productosTable">
            <thead><tr><th>SKU</th><th>Nombre</th><th>Precio</th><th>Stock</th><th></th></tr></thead>
            <tbody>${rowsProductos(db.productos)}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  function rowsProductos(list) {
    return list.map(p => `<tr data-id="${p.id}">
      <td>${p.sku}</td>
      <td>${p.nombre}</td>
      <td>${fmtMoney(p.precio)}</td>
      <td>${p.stock}</td>
      <td style="text-align:right;">
        <button class="btn small" data-act="edit">Editar</button>
        <button class="btn small danger" data-act="del">Eliminar</button>
      </td>
    </tr>`).join('');
  }

  function formProducto(values = {}) {
    return `
      <div class="card" style="margin: 8px 0;">
        <form id="productoForm">
          <input type="hidden" name="id" value="${values.id||''}">
          <div class="form-grid">
            <div><label>SKU</label><input class="input" required name="sku" value="${values.sku||''}" placeholder="PRD-001"/></div>
            <div><label>Nombre</label><input class="input" required name="nombre" value="${values.nombre||''}" placeholder="Nombre del producto"/></div>
            <div><label>Precio</label><input class="input" required type="number" step="0.01" min="0" name="precio" value="${values.precio??''}" placeholder="0.00"/></div>
            <div><label>Stock</label><input class="input" required type="number" min="0" name="stock" value="${values.stock??''}" placeholder="0"/></div>
          </div>
          <div class="form-actions">
            <button type="button" class="btn" id="cancelProducto">Cancelar</button>
            <button class="btn primary" type="submit">Guardar</button>
          </div>
        </form>
      </div>
    `;
  }

  function viewPedidos() {
    const rows = db.pedidos.map(p => {
      const cli = db.clientes.find(c=>c.id===p.clienteId);
      return `<tr data-id="${p.id}">
        <td>${p.fecha}</td>
        <td>${cli?cli.nombre:'—'}</td>
        <td>${p.items.reduce((n,i)=>n+i.cantidad,0)}</td>
        <td>${fmtMoney(calcPedidoTotal(p))}</td>
        <td style="text-align:right;"><button class="btn small danger" data-act="del">Eliminar</button></td>
      </tr>`;
    }).join('');
    return `
      <div class="card">
        <div class="toolbar">
          <div class="left"><h3 style="margin:0">Pedidos</h3></div>
          <div><button class="btn primary" id="nuevoPedidoBtn">+ Nuevo pedido</button></div>
        </div>
        <div id="pedidoFormWrap" class="hidden">${formPedido()}</div>
        <div class="table-wrap" style="margin-top:10px;">
          <table class="table" id="pedidosTable">
            <thead><tr><th>Fecha</th><th>Cliente</th><th>Unidades</th><th>Total</th><th></th></tr></thead>
            <tbody>${rows || '<tr><td colspan="5" class="muted">Sin pedidos</td></tr>'}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  function formPedido() {
    const cliOpts = db.clientes.map(c=>`<option value="${c.id}">${c.nombre} — ${c.empresa}</option>`).join('');
    const prodOpts = db.productos.map(p=>`<option value="${p.id}" data-price="${p.precio}">${p.sku} — ${p.nombre} (${fmtMoney(p.precio)})</option>`).join('');
    return `
      <div class="card" style="margin: 8px 0;">
        <form id="pedidoForm">
          <div class="form-grid">
            <div><label>Fecha</label><input class="input" type="date" name="fecha" value="${todayStr()}" required></div>
            <div><label>Cliente</label><select name="clienteId" class="input" required><option value="" disabled selected>Seleccione</option>${cliOpts}</select></div>
          </div>
          <div style="margin-top:10px;">
            <label>Ítems</label>
            <div id="pedidoItems"></div>
            <button type="button" class="btn small" id="addItemBtn">+ Agregar ítem</button>
          </div>
          <div class="form-actions">
            <div style="margin-right:auto"><strong>Total: <span id="pedidoTotal">$0.00</span></strong></div>
            <button type="button" class="btn" id="cancelPedido">Cancelar</button>
            <button class="btn primary" type="submit">Guardar pedido</button>
          </div>
        </form>
      </div>
    `;
  }

  // -------------------- Login --------------------
  function viewLogin() {
    return `
      <div class="login-wrap">
        <div class="card login-card">
          <h2 style="margin-top:6px;">Iniciar sesión</h2>
          <p class="muted" style="margin-top:0">Accede al Dashboard de negocios</p>
          <form id="loginForm" style="display:grid; gap:10px; margin-top:10px;">
            <div>
              <label>Email</label>
              <input class="input" name="email" type="email" required placeholder="admin@demo.com" value="admin@demo.com" />
            </div>
            <div>
              <label>Contraseña</label>
              <input class="input" name="password" type="password" required placeholder="admin123" value="admin123" />
            </div>
            <button class="btn primary" type="submit">Entrar</button>
          </form>
          <div class="login-hint">Usuario demo: admin@demo.com — Contraseña: admin123</div>
        </div>
      </div>
    `;
  }

  // -------------------- Controller/Router --------------------
  const routes = {
    '/dashboard': viewDashboard,
    '/clientes': viewClientes,
    '/productos': viewProductos,
    '/pedidos': viewPedidos,
    '/ajustes': () => `
      <div class="card">
        <h3 style="margin-top:0;">Ajustes</h3>
        <p class="muted">Datos persistidos en navegador (localStorage). Reiniciar demo:</p>
        <div style="display:flex; gap:10px;">
          <button class="btn" id="resetDataBtn">Restaurar datos de prueba</button>
          <button class="btn danger" id="wipeDataBtn">Borrar todo</button>
        </div>
      </div>`
  };

  function currentPath() {
    const h = location.hash.replace('#','');
    return h || '/dashboard';
  }

  function renderApp() {
    const root = document.getElementById('app');
    if (!isAuthed()) {
      render(root, viewLogin());
      bindLogin();
      return;
    }
    const path = currentPath();
    const viewFn = routes[path] || viewDashboard;
    const html = appShell(viewFn(), path.replace('#/','').replace('/',''));
    render(root, html);
    bindShell();
    bindRoutes(path);
  }

  // -------------------- Bindings --------------------
  function bindLogin() {
    const form = document.getElementById('loginForm');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form));
      // Demo credentials
      if (data.email === 'admin@demo.com' && data.password === 'admin123') {
        setAuthed(true, { email: data.email });
        navigate('/dashboard');
        renderApp();
      } else {
        alert('Credenciales inválidas. Use admin@demo.com / admin123');
      }
    });
  }

  function bindShell() {
    const logout = document.getElementById('logoutBtn');
    logout.addEventListener('click', () => { setAuthed(false); navigate('/'); renderApp(); });
    const globalSearch = document.getElementById('globalSearch');
    document.addEventListener('keydown', (e) => {
      if (e.key === '/' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); globalSearch.focus(); }
    });
    globalSearch.addEventListener('input', () => {
      // Simple filter: hide table rows not matching
      const q = globalSearch.value.trim().toLowerCase();
      $$('.table tbody').forEach(tbody => {
        $$('tr', tbody).forEach(tr => {
          const text = tr.innerText.toLowerCase();
          tr.style.display = text.includes(q) ? '' : 'none';
        })
      })
    });
  }

  function bindRoutes(path) {
    if (path === '/clientes') bindClientes();
    else if (path === '/productos') bindProductos();
    else if (path === '/pedidos') bindPedidos();
    else if (path === '/ajustes') bindAjustes();
  }

  // ---- Clientes ----
  function bindClientes() {
    const wrap = document.getElementById('clienteFormWrap');
    const table = document.getElementById('clientesTable');
    const filter = document.getElementById('clientesFilter');
    document.getElementById('addClienteBtn').addEventListener('click', () => {
      wrap.classList.remove('hidden');
      wrap.innerHTML = formCliente();
      attachClienteFormHandlers(wrap, table, wrap);
    });
    table.addEventListener('click', (e) => {
      const btn = e.target.closest('button'); if (!btn) return;
      const tr = e.target.closest('tr'); const id = tr?.dataset.id; if (!id) return;
      if (btn.dataset.act === 'edit') {
        const c = db.clientes.find(x=>x.id===id);
        wrap.classList.remove('hidden');
        wrap.innerHTML = formCliente(c);
        attachClienteFormHandlers(wrap, table, wrap);
      } else if (btn.dataset.act === 'del') {
        if (confirm('¿Eliminar cliente?')) {
          db.clientes = db.clientes.filter(x=>x.id!==id);
          // Also remove client from pedidos (orphan to '—')
          db.pedidos = db.pedidos.map(p => (p.clienteId===id? {...p, clienteId: null }: p));
          saveDb();
          $('tbody', table).innerHTML = rowsClientes(db.clientes);
        }
      }
    });
    filter.addEventListener('input', () => {
      const q = filter.value.trim().toLowerCase();
      const list = db.clientes.filter(c => Object.values(c).join(' ').toLowerCase().includes(q));
      $('tbody', table).innerHTML = rowsClientes(list);
    });
  }

  function attachClienteFormHandlers(root, table, wrap) {
    root.querySelector('#cancelCliente').addEventListener('click', ()=> wrap.classList.add('hidden'));
    const form = root.querySelector('#clienteForm');
    form.addEventListener('submit', (e)=>{
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form));
      const id = data.id || uid();
      const record = { id, nombre: data.nombre.trim(), email: data.email.trim(), telefono: data.telefono.trim(), empresa: data.empresa.trim() };
      const idx = db.clientes.findIndex(x=>x.id===id);
      if (idx >= 0) db.clientes[idx] = record; else db.clientes.unshift(record);
      saveDb();
      $('tbody', table).innerHTML = rowsClientes(db.clientes);
      wrap.classList.add('hidden');
    });
  }

  // ---- Productos ----
  function bindProductos() {
    const wrap = document.getElementById('productoFormWrap');
    const table = document.getElementById('productosTable');
    const filter = document.getElementById('productosFilter');
    document.getElementById('addProductoBtn').addEventListener('click', () => {
      wrap.classList.remove('hidden');
      wrap.innerHTML = formProducto();
      attachProductoFormHandlers(wrap, table, wrap);
    });
    table.addEventListener('click', (e) => {
      const btn = e.target.closest('button'); if (!btn) return;
      const tr = e.target.closest('tr'); const id = tr?.dataset.id; if (!id) return;
      if (btn.dataset.act === 'edit') {
        const p = db.productos.find(x=>x.id===id);
        wrap.classList.remove('hidden');
        wrap.innerHTML = formProducto(p);
        attachProductoFormHandlers(wrap, table, wrap);
      } else if (btn.dataset.act === 'del') {
        if (confirm('¿Eliminar producto?')) {
          db.productos = db.productos.filter(x=>x.id!==id);
          // Remove product from existing pedidos items
          db.pedidos = db.pedidos.map(p => ({...p, items: p.items.filter(i=>i.productoId!==id)}));
          saveDb();
          $('tbody', table).innerHTML = rowsProductos(db.productos);
        }
      }
    });
    filter.addEventListener('input', () => {
      const q = filter.value.trim().toLowerCase();
      const list = db.productos.filter(p => `${p.sku} ${p.nombre}`.toLowerCase().includes(q));
      $('tbody', table).innerHTML = rowsProductos(list);
    });
  }

  function attachProductoFormHandlers(root, table, wrap) {
    root.querySelector('#cancelProducto').addEventListener('click', ()=> wrap.classList.add('hidden'));
    const form = root.querySelector('#productoForm');
    form.addEventListener('submit', (e)=>{
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form));
      const id = data.id || uid();
      const record = { id, sku: data.sku.trim(), nombre: data.nombre.trim(), precio: Number(data.precio||0), stock: Number(data.stock||0) };
      const idx = db.productos.findIndex(x=>x.id===id);
      if (idx >= 0) db.productos[idx] = record; else db.productos.unshift(record);
      saveDb();
      $('tbody', table).innerHTML = rowsProductos(db.productos);
      wrap.classList.add('hidden');
    });
  }

  // ---- Pedidos ----
  function bindPedidos() {
    const wrap = document.getElementById('pedidoFormWrap');
    const table = document.getElementById('pedidosTable');
    document.getElementById('nuevoPedidoBtn').addEventListener('click', () => {
      wrap.classList.remove('hidden');
      wrap.innerHTML = formPedido();
      attachPedidoFormHandlers(wrap, table, wrap);
    });
    table.addEventListener('click', (e) => {
      const btn = e.target.closest('button'); if (!btn) return;
      const tr = e.target.closest('tr'); const id = tr?.dataset.id; if (!id) return;
      if (btn.dataset.act === 'del') {
        if (confirm('¿Eliminar pedido?')) {
          db.pedidos = db.pedidos.filter(x=>x.id!==id);
          saveDb();
          $('tbody', table).innerHTML = db.pedidos.map(p=>{
            const cli = db.clientes.find(c=>c.id===p.clienteId);
            return `<tr data-id="${p.id}">
              <td>${p.fecha}</td>
              <td>${cli?cli.nombre:'—'}</td>
              <td>${p.items.reduce((n,i)=>n+i.cantidad,0)}</td>
              <td>${fmtMoney(calcPedidoTotal(p))}</td>
              <td style="text-align:right;"><button class="btn small danger" data-act="del">Eliminar</button></td>
            </tr>`;
          }).join('');
        }
      }
    });
  }

  function attachPedidoFormHandlers(root, table, wrap) {
    const form = root.querySelector('#pedidoForm');
    const itemsWrap = root.querySelector('#pedidoItems');
    const totalEl = root.querySelector('#pedidoTotal');
    const addItemBtn = root.querySelector('#addItemBtn');
    root.querySelector('#cancelPedido').addEventListener('click', ()=> wrap.classList.add('hidden'));

    function addItemRow() {
      const row = document.createElement('div');
      row.style.display = 'grid';
      row.style.gridTemplateColumns = '2fr 1fr 1fr auto';
      row.style.gap = '8px';
      row.style.margin = '6px 0';
      const prodOpts = db.productos.map(p=>`<option value="${p.id}" data-price="${p.precio}">${p.sku} — ${p.nombre}</option>`).join('');
      row.innerHTML = `
        <select class="input item-prod"><option value="" disabled selected>Producto</option>${prodOpts}</select>
        <input class="input item-cant" type="number" min="1" value="1" />
        <input class="input item-precio" type="number" step="0.01" min="0" placeholder="Precio" />
        <button type="button" class="btn small danger item-del">✕</button>
      `;
      itemsWrap.appendChild(row);
      row.querySelector('.item-prod').addEventListener('change', (e) => {
        const opt = e.target.selectedOptions[0];
        const price = Number(opt?.dataset.price || 0);
        row.querySelector('.item-precio').value = price;
        recalc();
      });
      ['input','change'].forEach(ev=>{
        row.querySelector('.item-cant').addEventListener(ev, recalc);
        row.querySelector('.item-precio').addEventListener(ev, recalc);
      })
      row.querySelector('.item-del').addEventListener('click', ()=>{ row.remove(); recalc(); });
    }

    function recalc() {
      let total = 0;
      $$('.item-prod', itemsWrap).forEach((sel, idx) => {
        const cant = Number($$('.item-cant', itemsWrap)[idx].value || 0);
        const precio = Number($$('.item-precio', itemsWrap)[idx].value || 0);
        if (sel.value) total += cant * precio;
      });
      totalEl.textContent = fmtMoney(total);
    }

    addItemBtn.addEventListener('click', addItemRow);
    addItemRow();

    form.addEventListener('submit', (e)=>{
      e.preventDefault();
      const fd = new FormData(form);
      const clienteId = fd.get('clienteId');
      if (!clienteId) { alert('Seleccione un cliente'); return; }
      const items = [];
      const prods = $$('.item-prod', itemsWrap);
      prods.forEach((sel, idx) => {
        const productoId = sel.value;
        if (!productoId) return;
        const cantidad = Number($$('.item-cant', itemsWrap)[idx].value || 0);
        const precio = Number($$('.item-precio', itemsWrap)[idx].value || 0);
        if (cantidad > 0 && precio >= 0) items.push({ productoId, cantidad, precio });
      });
      if (items.length === 0) { alert('Agregue al menos un ítem'); return; }
      const pedido = { id: uid(), fecha: fd.get('fecha') || todayStr(), clienteId, items };
      db.pedidos.unshift(pedido);
      saveDb();
      // Refresh table
      const rows = db.pedidos.map(p => {
        const cli = db.clientes.find(c=>c.id===p.clienteId);
        return `<tr data-id="${p.id}">
          <td>${p.fecha}</td>
          <td>${cli?cli.nombre:'—'}</td>
          <td>${p.items.reduce((n,i)=>n+i.cantidad,0)}</td>
          <td>${fmtMoney(calcPedidoTotal(p))}</td>
          <td style="text-align:right;"><button class="btn small danger" data-act="del">Eliminar</button></td>
        </tr>`;
      }).join('');
      $('tbody', table).innerHTML = rows;
      wrap.classList.add('hidden');
    });
  }

  // ---- Ajustes ----
  function bindAjustes() {
    $('#resetDataBtn')?.addEventListener('click', () => {
      if (!confirm('¿Restaurar datos de prueba? Se sobrescribirá el estado actual.')) return;
      db = JSON.parse(JSON.stringify(demo));
      saveDb();
      renderApp();
    });
    $('#wipeDataBtn')?.addEventListener('click', () => {
      if (!confirm('¿Borrar todos los datos?')) return;
      db = { clientes: [], productos: [], pedidos: [] };
      saveDb();
      renderApp();
    });
  }

  // -------------------- Boot --------------------
  window.addEventListener('hashchange', () => {
    if (!isAuthed()) return renderApp();
    renderApp();
  });
  window.addEventListener('load', () => renderApp());
})();

