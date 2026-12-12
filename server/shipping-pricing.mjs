import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const shippingConfigPath = path.resolve(__dirname, '..', 'config', 'shipping.json')
const shippingConfig = JSON.parse(fs.readFileSync(shippingConfigPath, 'utf8'))

export const shippingPricingModes = Object.freeze({
  tiered: 'tiered',
  legacy: 'legacy',
})

export const normalizeShippingPricingMode = (value) => (
  String(value ?? '').trim() === shippingPricingModes.legacy
    ? shippingPricingModes.legacy
    : shippingPricingModes.tiered
)

const legacyFee = Number(shippingConfig?.legacy?.fee)
const legacyFreeShippingThreshold = Number(shippingConfig?.legacy?.freeShippingThreshold)

if (
  !Number.isFinite(legacyFee)
  || legacyFee < 0
  || !Number.isFinite(legacyFreeShippingThreshold)
  || legacyFreeShippingThreshold <= 0
) {
  throw new Error('Legacy shipping pricing must contain a valid fee and free-shipping threshold.')
}

export const legacyShippingPricing = Object.freeze({
  fee: legacyFee,
  freeShippingThreshold: legacyFreeShippingThreshold,
})

const normalizedTiers = Array.isArray(shippingConfig?.tiers)
  ? shippingConfig.tiers
      .map((tier) => ({
        minimumSubtotal: Number(tier?.minimumSubtotal),
        fee: Number(tier?.fee),
      }))
      .filter((tier) => Number.isFinite(tier.minimumSubtotal) && tier.minimumSubtotal >= 0 && Number.isFinite(tier.fee) && tier.fee >= 0)
      .sort((left, right) => left.minimumSubtotal - right.minimumSubtotal)
  : []

if (normalizedTiers.length === 0 || normalizedTiers[0].minimumSubtotal !== 0) {
  throw new Error('Shipping pricing must contain a tier starting at zero.')
}

export const shippingTiers = Object.freeze(normalizedTiers.map((tier) => Object.freeze(tier)))

export const getDeliveryCost = (subtotal, pricingMode = shippingPricingModes.tiered) => {
  const normalizedSubtotal = Math.max(0, Number(subtotal) || 0)
  if (normalizeShippingPricingMode(pricingMode) === shippingPricingModes.legacy) {
    return normalizedSubtotal < legacyShippingPricing.freeShippingThreshold
      ? legacyShippingPricing.fee
      : 0
  }

  let applicableTier = shippingTiers[0]

  for (const tier of shippingTiers) {
    if (normalizedSubtotal < tier.minimumSubtotal) {
      break
    }
    applicableTier = tier
  }

  return applicableTier.fee
}
