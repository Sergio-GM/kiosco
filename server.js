const express = require('express')
const path = require('path')
const { v4: uuidv4 } = require('uuid')

const app = express()
app.use(express.json())
app.use(express.static(path.join(__dirname, 'public')))

const menu = require('./data/menu.json')
const combos = require('./data/combos.json')

function luhn(number) {
  const digits = number.replace(/\D/g, '').split('').reverse().map(n => parseInt(n, 10))
  if (digits.length < 13 || digits.length > 19) return false
  let sum = 0
  for (let i = 0; i < digits.length; i++) {
    let d = digits[i]
    if (i % 2 === 1) {
      d *= 2
      if (d > 9) d -= 9
    }
    sum += d
  }
  return sum % 10 === 0
}

function indexMenu() {
  const index = {}
  Object.keys(menu).forEach(cat => {
    menu[cat].forEach(item => {
      index[item.id] = { ...item, category: cat }
    })
  })
  combos.forEach(c => {
    index[c.id] = { ...c, category: 'combos' }
  })
  return index
}

function computeTotals(items, itemIndex) {
  const counts = {}
  let subtotal = 0
  const detailed = []
  items.forEach(id => {
    const it = itemIndex[id]
    if (!it) return
    subtotal += it.price
    counts[id] = (counts[id] || 0) + 1
    detailed.push({ id: it.id, name: it.name, price: it.price, category: it.category })
  })
  const applied = []
  Object.keys(counts).forEach(id => {
    const it = itemIndex[id]
    if (it && it.category === 'combos') {
      applied.push({ name: it.name, times: counts[id], discount: 0 })
    }
  })
  const total = parseFloat(subtotal.toFixed(2))
  return { detailed, subtotal: parseFloat(subtotal.toFixed(2)), discount: 0, total, applied }
}

app.get('/api/menu', (req, res) => {
  res.json(menu)
})

app.get('/api/combos', (req, res) => {
  res.json(combos)
})

app.post('/api/checkout', (req, res) => {
  const { items, payment } = req.body || {}
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Carrito vacío' })
  }
  if (!payment || !payment.cardNumber || !payment.name || !payment.exp || !payment.cvv) {
    return res.status(400).json({ error: 'Datos de pago incompletos' })
  }
  if (!luhn(payment.cardNumber)) {
    return res.status(400).json({ error: 'Tarjeta inválida' })
  }
  const idx = indexMenu()
  const totals = computeTotals(items, idx)
  const orderId = 'ORD-' + uuidv4().split('-')[0].toUpperCase()
  const timestamp = new Date().toISOString()
  res.json({ orderId, timestamp, items: totals.detailed, combos: totals.applied, subtotal: totals.subtotal, discount: totals.discount, total: totals.total })
})

const port = process.env.PORT || 3000
app.listen(port, () => {})
