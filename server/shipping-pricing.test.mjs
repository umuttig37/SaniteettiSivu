import assert from 'node:assert/strict'
import test from 'node:test'
import {
  getDeliveryCost,
  legacyShippingPricing,
  normalizeShippingPricingMode,
  shippingPricingModes,
  shippingTiers,
} from './shipping-pricing.mjs'

test('shipping pricing follows every VAT-exclusive tier boundary', () => {
  assert.deepEqual(shippingTiers, [
    { minimumSubtotal: 0, fee: 28.9 },
    { minimumSubtotal: 60, fee: 21.9 },
    { minimumSubtotal: 300, fee: 14.9 },
    { minimumSubtotal: 800, fee: 0 },
  ])

  assert.equal(getDeliveryCost(0.01), 28.9)
  assert.equal(getDeliveryCost(59.99), 28.9)
  assert.equal(getDeliveryCost(60), 21.9)
  assert.equal(getDeliveryCost(299.99), 21.9)
  assert.equal(getDeliveryCost(300), 14.9)
  assert.equal(getDeliveryCost(799.99), 14.9)
  assert.equal(getDeliveryCost(800), 0)
  assert.equal(getDeliveryCost(2500), 0)
})

test('legacy customer pricing keeps the old 15 euro fee below 300 euros', () => {
  assert.deepEqual(legacyShippingPricing, {
    fee: 15,
    freeShippingThreshold: 300,
  })
  assert.equal(getDeliveryCost(0.01, shippingPricingModes.legacy), 15)
  assert.equal(getDeliveryCost(299.99, shippingPricingModes.legacy), 15)
  assert.equal(getDeliveryCost(300, shippingPricingModes.legacy), 0)
  assert.equal(getDeliveryCost(800, shippingPricingModes.legacy), 0)
})

test('unknown and missing pricing modes safely default to the new tiered pricing', () => {
  assert.equal(normalizeShippingPricingMode(undefined), shippingPricingModes.tiered)
  assert.equal(normalizeShippingPricingMode('unexpected'), shippingPricingModes.tiered)
  assert.equal(normalizeShippingPricingMode(shippingPricingModes.legacy), shippingPricingModes.legacy)
  assert.equal(getDeliveryCost(50, 'unexpected'), 28.9)
})
