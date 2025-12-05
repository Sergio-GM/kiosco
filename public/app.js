let MENU = {}
let COMBOS = []
let currentCat = 'desayuno'
const cart = []

function fmt(n) { return `$${n.toFixed(2)}` }

function renderTabs() {
  const tabs = document.getElementById('tabs')
  tabs.innerHTML = ''
  Object.keys(MENU).forEach(cat => {
    const el = document.createElement('button')
    el.className = 'tab' + (currentCat === cat ? ' active' : '')
    el.textContent = cat[0].toUpperCase() + cat.slice(1)
    el.onclick = () => { currentCat = cat; renderItems() }
    tabs.appendChild(el)
  })
}

function renderItems() {
  const items = document.getElementById('items')
  items.innerHTML = ''
  MENU[currentCat].forEach(it => {
    const card = document.createElement('div')
    card.className = 'card'
    const h = document.createElement('h3')
    h.textContent = it.name
    const p = document.createElement('div')
    p.className = 'price'
    p.textContent = fmt(it.price)
    const b = document.createElement('button')
    b.textContent = 'Agregar'
    b.onclick = () => { cart.push(it.id); renderCart() }
    card.appendChild(h)
    card.appendChild(p)
    card.appendChild(b)
    items.appendChild(card)
  })
}

function renderCombos() {
  const cont = document.getElementById('combos')
  cont.innerHTML = ''
  COMBOS.forEach(c => {
    const card = document.createElement('div')
    card.className = 'card'
    const h = document.createElement('h3')
    h.textContent = c.name
    const p = document.createElement('div')
    p.className = 'price'
    p.textContent = fmt(c.price)
    const b = document.createElement('button')
    b.textContent = 'Agregar'
    b.onclick = () => { cart.push(c.id); renderCart() }
    card.appendChild(h)
    card.appendChild(p)
    card.appendChild(b)
    cont.appendChild(card)
  })
}

function computeTotalsLocal(ids, idx) {
  let subtotal = 0
  const lines = []
  ids.forEach(id => {
    const it = idx[id]
    if (!it) return
    subtotal += it.price
    lines.push(it)
  })
  return { subtotal, discount: 0, total: subtotal, lines }
}

function indexAll() {
  const idx = {}
  Object.keys(MENU).forEach(cat => {
    MENU[cat].forEach(it => { idx[it.id] = { ...it, category: cat } })
  })
  COMBOS.forEach(c => { idx[c.id] = { ...c, category: 'combos' } })
  return idx
}

function renderCart() {
  const list = document.getElementById('cart-list')
  list.innerHTML = ''
  const idx = indexAll()
  cart.forEach((id, i) => {
    const it = idx[id]
    const li = document.createElement('li')
    li.className = 'cart-item'
    const left = document.createElement('div')
    left.textContent = it ? `${it.name}` : id
    const right = document.createElement('div')
    right.textContent = it ? fmt(it.price) : ''
    const rm = document.createElement('button')
    rm.className = 'remove'
    rm.textContent = 'Quitar'
    rm.onclick = () => { cart.splice(i, 1); renderCart() }
    li.appendChild(left)
    li.appendChild(right)
    li.appendChild(rm)
    list.appendChild(li)
  })
  const totals = computeTotalsLocal(cart, idx)
  document.getElementById('subtotal').textContent = fmt(totals.subtotal)
  document.getElementById('discount').textContent = fmt(totals.discount)
  document.getElementById('total').textContent = fmt(totals.total)
}

async function loadData() {
  const m = await fetch('/api/menu').then(r => r.json())
  MENU = m
  const c = await fetch('/api/combos').then(r => r.json())
  COMBOS = c
  renderTabs()
  renderItems()
  renderCombos()
  renderCart()
}

function setupPayment() {
  const form = document.getElementById('payment-form')
  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    const errEl = document.getElementById('payment-error')
    errEl.textContent = ''
    if (cart.length === 0) { errEl.textContent = 'El carrito está vacío'; return }
    const payload = {
      items: cart.slice(),
      payment: {
        name: document.getElementById('card-name').value.trim(),
        cardNumber: document.getElementById('card-number').value.trim(),
        exp: document.getElementById('card-exp').value.trim(),
        cvv: document.getElementById('card-cvv').value.trim()
      }
    }
    const res = await fetch('/api/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
    const data = await res.json()
    if (!res.ok) { errEl.textContent = data.error || 'Error de pago'; return }
    showInvoice(data)
    cart.length = 0
    renderCart()
    form.reset()
  })
}

function showInvoice(data) {
  const inv = document.getElementById('invoice')
  inv.hidden = false
  document.getElementById('inv-order').textContent = data.orderId
  document.getElementById('inv-date').textContent = new Date(data.timestamp).toLocaleString()
  const tbody = document.getElementById('inv-items')
  tbody.innerHTML = ''
  data.items.forEach(it => {
    const tr = document.createElement('tr')
    const td1 = document.createElement('td'); td1.textContent = it.name
    const td2 = document.createElement('td'); td2.textContent = it.category
    const td3 = document.createElement('td'); td3.textContent = fmt(it.price)
    tr.appendChild(td1); tr.appendChild(td2); tr.appendChild(td3)
    tbody.appendChild(tr)
  })
  document.getElementById('inv-subtotal').textContent = fmt(data.subtotal)
  document.getElementById('inv-discount').textContent = fmt(data.discount)
  document.getElementById('inv-total').textContent = fmt(data.total)
}

function setupInvoiceActions() {
  const overlay = document.getElementById('invoice')
  document.getElementById('print-btn').onclick = () => window.print()
  document.getElementById('close-invoice').onclick = () => { overlay.hidden = true }
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) overlay.hidden = true
  })
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !overlay.hidden) overlay.hidden = true
  })
}

window.addEventListener('DOMContentLoaded', () => {
  loadData()
  setupPayment()
  setupInvoiceActions()
})
