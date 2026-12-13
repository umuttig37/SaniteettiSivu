import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dataDir = path.resolve(__dirname, '..', 'data')
const templatesFile = path.join(dataDir, 'customer-price-templates.json')

let atomicWriteCounter = 0

const normalizePrice = (value) => Math.round(Number(value) * 100) / 100

const normalizeItems = (items) => {
  const uniqueItems = new Map()
  for (const rawItem of Array.isArray(items) ? items : []) {
    const productId = String(rawItem?.productId ?? '').trim()
    const price = normalizePrice(rawItem?.price)
    if (productId && Number.isFinite(price) && price > 0) {
      uniqueItems.set(productId, { productId, price })
    }
  }
  return [...uniqueItems.values()]
}

const normalizeTemplate = (template) => {
  const id = String(template?.id ?? '').trim()
  const name = String(template?.name ?? '').trim()
  const items = normalizeItems(template?.items)
  if (!id || !name || items.length === 0) {
    return null
  }

  const createdAt = String(template?.createdAt ?? new Date().toISOString())
  return {
    id,
    name,
    items,
    createdAt,
    updatedAt: String(template?.updatedAt ?? createdAt),
  }
}

const writeJsonAtomic = (filePath, value) => {
  fs.mkdirSync(path.dirname(filePath), { recursive: true })
  const tempFile = path.join(
    path.dirname(filePath),
    `.${path.basename(filePath)}.${process.pid}.${Date.now()}.${atomicWriteCounter += 1}.tmp`,
  )
  let fileDescriptor = null

  try {
    fileDescriptor = fs.openSync(tempFile, 'wx')
    fs.writeFileSync(fileDescriptor, JSON.stringify(value, null, 2), 'utf8')
    fs.fsyncSync(fileDescriptor)
    fs.closeSync(fileDescriptor)
    fileDescriptor = null
    fs.renameSync(tempFile, filePath)
  } catch (error) {
    if (fileDescriptor !== null) {
      fs.closeSync(fileDescriptor)
    }
    try {
      fs.unlinkSync(tempFile)
    } catch {
      // The temporary file may already have been renamed or may not exist.
    }
    throw error
  }
}

export const readCustomerPriceTemplates = () => {
  if (!fs.existsSync(templatesFile)) {
    return []
  }

  try {
    const parsed = JSON.parse(fs.readFileSync(templatesFile, 'utf8'))
    const source = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.templates) ? parsed.templates : []
    return source.map(normalizeTemplate).filter(Boolean)
  } catch (error) {
    console.error(`[customer-price-templates] Failed to read ${templatesFile}. Existing templates were not modified.`, error)
    throw new Error('Customer price templates could not be read. No template data was written.', { cause: error })
  }
}

export const saveCustomerPriceTemplate = ({ id, name, items, expectedUpdatedAt = null }) => {
  const normalizedName = String(name ?? '').trim()
  const normalizedItems = normalizeItems(items)
  if (!normalizedName || normalizedItems.length === 0) {
    throw new Error('Template name and at least one valid product price are required.')
  }

  const templates = readCustomerPriceTemplates()
  const normalizedId = String(id ?? '').trim()
  const existing = normalizedId ? templates.find((template) => template.id === normalizedId) : null
  if (normalizedId && !existing) {
    const error = new Error('Template not found.')
    error.code = 'TEMPLATE_NOT_FOUND'
    throw error
  }
  if (existing && expectedUpdatedAt && existing.updatedAt !== expectedUpdatedAt) {
    const error = new Error('Template changed after it was opened. Reload it before saving.')
    error.code = 'TEMPLATE_CHANGED'
    throw error
  }

  const now = new Date().toISOString()
  const template = {
    id: existing?.id ?? crypto.randomUUID(),
    name: normalizedName,
    items: normalizedItems,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  }
  const nextTemplates = existing
    ? templates.map((current) => (current.id === existing.id ? template : current))
    : [...templates, template]

  writeJsonAtomic(templatesFile, { version: 1, templates: nextTemplates })
  return template
}

export const getCustomerPriceTemplateFilePath = () => templatesFile
