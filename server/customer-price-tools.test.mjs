import assert from 'node:assert/strict'
import test from 'node:test'
import { buildCustomerPriceTemplatePreview, renderCustomerPricesXml } from './customer-price-tools.mjs'

const customers = [
  { id: 'customer-1', companyName: 'A & B Oy' },
  { id: 'customer-2', companyName: 'Toinen Oy' },
]
const products = [
  {
    id: 'product-1',
    name: 'Pyyhe <Soft>',
    sku: 'SKU&1',
    optionGroups: [{ id: 'unit', name: 'Yksikkö', values: [{ id: 'roll', label: 'Rulla', detail: '1' }] }],
  },
]

test('template preview reports only real changes and returns a stable confirmation token', () => {
  const template = {
    id: 'template-1',
    updatedAt: '2026-12-13T10:00:00.000Z',
    items: [{ productId: 'product-1', price: 8.9 }],
  }
  const inputPrices = [{ customerId: 'customer-1', productId: 'product-1', price: 8.9 }]
  const before = JSON.stringify(inputPrices)
  const first = buildCustomerPriceTemplatePreview({
    template,
    customerIds: ['customer-2', 'customer-1'],
    prices: inputPrices,
    customers,
    products,
  })
  const second = buildCustomerPriceTemplatePreview({
    template,
    customerIds: ['customer-1', 'customer-2'],
    prices: inputPrices,
    customers,
    products,
  })

  assert.equal(first.changes.length, 1)
  assert.equal(first.changes[0].customerId, 'customer-2')
  assert.equal(first.changes[0].variant, 'Rulla')
  assert.equal(first.previewToken, second.previewToken)
  assert.equal(JSON.stringify(inputPrices), before)
})

test('customer price XML includes required fields and escapes XML-sensitive text', () => {
  const xml = renderCustomerPricesXml({
    prices: [{ customerId: 'customer-1', productId: 'product-1', price: 8.9 }],
    customers,
    products,
    generatedAt: '2026-12-13T10:00:00.000Z',
  })

  assert.match(xml, /<companyName>A &amp; B Oy<\/companyName>/)
  assert.match(xml, /<customerId>customer-1<\/customerId>/)
  assert.match(xml, /<productName>Pyyhe &lt;Soft&gt;<\/productName>/)
  assert.match(xml, /<productNumber>SKU&amp;1<\/productNumber>/)
  assert.match(xml, /<variant>Rulla<\/variant>/)
  assert.match(xml, /<price currency="EUR" vatPercent="0">8\.90<\/price>/)
})
