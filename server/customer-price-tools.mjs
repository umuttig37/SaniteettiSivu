import crypto from 'node:crypto'
import { getBaseUnitLabel } from './unit-pricing.mjs'

const escapeXml = (value) => String(value ?? '')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&apos;')

const formatPrice = (value) => Number(value).toFixed(2)

const getCompanyName = (customer) => String(customer?.companyName ?? customer?.company ?? '').trim()

export const buildCustomerPriceTemplatePreview = ({ template, customerIds, prices, customers, products }) => {
  const customerMap = new Map((Array.isArray(customers) ? customers : []).map((customer) => [customer.id, customer]))
  const productMap = new Map((Array.isArray(products) ? products : []).map((product) => [product.id, product]))
  const priceMap = new Map((Array.isArray(prices) ? prices : []).map((entry) => [
    `${entry.customerId}:${entry.productId}`,
    entry,
  ]))
  const normalizedCustomerIds = [...new Set(
    (Array.isArray(customerIds) ? customerIds : []).map((id) => String(id ?? '').trim()).filter(Boolean),
  )].sort()
  const items = Array.isArray(template?.items) ? template.items : []
  const changes = []

  for (const customerId of normalizedCustomerIds) {
    const customer = customerMap.get(customerId)
    if (!customer) {
      throw new Error(`Customer not found: ${customerId}`)
    }
    for (const item of items) {
      const product = productMap.get(item.productId)
      if (!product) {
        throw new Error(`Product not found: ${item.productId}`)
      }
      const currentPrice = priceMap.get(`${customerId}:${item.productId}`)?.price ?? null
      if (currentPrice === item.price) {
        continue
      }
      changes.push({
        customerId,
        companyName: getCompanyName(customer),
        productId: product.id,
        productName: product.name,
        productNumber: product.sku ?? '',
        variant: getBaseUnitLabel(product),
        currentPrice,
        newPrice: item.price,
      })
    }
  }

  const fingerprintSource = {
    templateId: template?.id ?? '',
    templateUpdatedAt: template?.updatedAt ?? '',
    customerIds: normalizedCustomerIds,
    values: changes.map((change) => ({
      customerId: change.customerId,
      productId: change.productId,
      currentPrice: change.currentPrice,
      newPrice: change.newPrice,
    })),
  }
  return {
    changes,
    previewToken: crypto.createHash('sha256').update(JSON.stringify(fingerprintSource)).digest('hex'),
  }
}

export const renderCustomerPricesXml = ({ prices, customers, products, generatedAt = new Date().toISOString() }) => {
  const customerMap = new Map((Array.isArray(customers) ? customers : []).map((customer) => [customer.id, customer]))
  const productMap = new Map((Array.isArray(products) ? products : []).map((product) => [product.id, product]))
  const rows = (Array.isArray(prices) ? prices : [])
    .map((entry) => ({ entry, customer: customerMap.get(entry.customerId), product: productMap.get(entry.productId) }))
    .filter(({ customer, product }) => customer && product)
    .sort((left, right) => {
      const companyResult = getCompanyName(left.customer).localeCompare(getCompanyName(right.customer), 'fi')
      return companyResult || String(left.product.name).localeCompare(String(right.product.name), 'fi')
    })

  const xmlRows = rows.map(({ entry, customer, product }) => [
    '  <offerPrice>',
    `    <companyName>${escapeXml(getCompanyName(customer))}</companyName>`,
    `    <customerId>${escapeXml(entry.customerId)}</customerId>`,
    `    <productName>${escapeXml(product.name)}</productName>`,
    `    <productNumber>${escapeXml(product.sku ?? '')}</productNumber>`,
    `    <variant>${escapeXml(getBaseUnitLabel(product))}</variant>`,
    `    <price currency="EUR" vatPercent="0">${formatPrice(entry.price)}</price>`,
    '  </offerPrice>',
  ].join('\n'))

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<customerOfferPrices generatedAt="${escapeXml(generatedAt)}">`,
    ...xmlRows,
    '</customerOfferPrices>',
    '',
  ].join('\n')
}
