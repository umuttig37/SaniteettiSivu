import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dataDir = path.resolve(__dirname, '..', 'data')
const customersFile = path.join(dataDir, 'customers.json')

let customerCache = null
let customerCacheMtimeMs = null
let customerAtomicUpdateQueue = Promise.resolve()
let atomicWriteCounter = 0

const ensureDataDir = () => {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true })
  }
}

export const ensureCustomerStore = () => {
  ensureDataDir()
  if (!fs.existsSync(customersFile)) {
    fs.writeFileSync(customersFile, '[]', 'utf8')
    customerCache = []
    customerCacheMtimeMs = fs.statSync(customersFile).mtimeMs
  }
}

const normalizeEmail = (value) => String(value ?? '').trim().toLowerCase()
const normalizeEInvoiceAddress = (value) => String(value ?? '').trim().slice(0, 100)
const normalizeShippingPricingMode = (value) => String(value ?? '').trim() === 'legacy' ? 'legacy' : 'tiered'

const isSameFileVersion = (before, after) =>
  before.size === after.size &&
  before.mtimeMs === after.mtimeMs &&
  (!before.ino || !after.ino || before.ino === after.ino)

const queueCustomerAtomicUpdate = (operation) => {
  const result = customerAtomicUpdateQueue.then(operation, operation)
  customerAtomicUpdateQueue = result.catch(() => undefined)
  return result
}

const writeRawCustomersAtomic = async (customers, sourceVersion) => {
  const tempFile = path.join(
    path.dirname(customersFile),
    `.${path.basename(customersFile)}.${process.pid}.${Date.now()}.${atomicWriteCounter += 1}.tmp`,
  )
  let fileHandle = null

  try {
    fileHandle = await fs.promises.open(tempFile, 'wx')
    await fileHandle.writeFile(JSON.stringify(customers, null, 2), 'utf8')
    await fileHandle.sync()
    await fileHandle.close()
    fileHandle = null

    const currentVersion = fs.statSync(customersFile)
    if (!isSameFileVersion(sourceVersion, currentVersion)) {
      throw new Error('Customer data changed during password update. Existing customer data was not modified; retry the update.')
    }

    fs.renameSync(tempFile, customersFile)
  } catch (error) {
    if (fileHandle) {
      try {
        await fileHandle.close()
      } catch {
        // The descriptor may already be closed after a write failure.
      }
    }
    try {
      fs.unlinkSync(tempFile)
    } catch {
      // The temporary file may not exist or may already have been renamed.
    }
    throw error
  }
}

export const normalizeBusinessId = (value) => {
  const cleaned = String(value ?? '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '')
    .replace(/[^0-9-]/g, '')

  if (/^\d{8}$/.test(cleaned)) {
    return `${cleaned.slice(0, 7)}-${cleaned.slice(7)}`
  }

  return cleaned
}

export const isValidBusinessId = (value) => {
  const normalized = normalizeBusinessId(value)
  return /^\d{7}-\d$/.test(normalized)
}

export const businessIdToVatId = (value) => {
  const normalized = normalizeBusinessId(value)
  return /^\d{7}-\d$/.test(normalized) ? `FI${normalized.replace('-', '')}` : ''
}

const normalizeAddress = (input) => {
  if (!input || typeof input !== 'object') {
    return null
  }

  const streetAddress = String(input.streetAddress ?? '').trim()
  const postalCode = String(input.postalCode ?? '').trim()
  const city = String(input.city ?? '').trim()
  const country = String(input.country ?? 'FI').trim().toUpperCase() || 'FI'

  if (!streetAddress || !postalCode || !city) {
    return null
  }

  return {
    streetAddress,
    postalCode,
    city,
    country,
  }
}

const normalizeCustomer = (customer) => {
  const createdAt = String(customer?.createdAt ?? new Date().toISOString())
  const updatedAt = String(customer?.updatedAt ?? createdAt)
  const approvalStatus = String(customer?.approvalStatus ?? 'approved').trim() === 'pending' ? 'pending' : 'approved'
  const approvedAt =
    approvalStatus === 'approved'
      ? String(customer?.approvedAt ?? createdAt).trim() || createdAt
      : null

  return {
    id: String(customer?.id ?? `cus_${Date.now()}`),
    createdAt,
    updatedAt,
    approvalStatus,
    approvedAt,
    firstName: String(customer?.firstName ?? '').trim(),
    lastName: String(customer?.lastName ?? '').trim(),
    companyName: String(customer?.companyName ?? '').trim(),
    businessId: normalizeBusinessId(customer?.businessId),
    phone: String(customer?.phone ?? '').trim(),
    email: normalizeEmail(customer?.email),
    eInvoiceAddress: normalizeEInvoiceAddress(customer?.eInvoiceAddress) || undefined,
    ...(Object.prototype.hasOwnProperty.call(customer ?? {}, 'shippingPricingMode')
      ? { shippingPricingMode: normalizeShippingPricingMode(customer?.shippingPricingMode) }
      : {}),
    passwordHash: String(customer?.passwordHash ?? '').trim(),
    passwordSalt: String(customer?.passwordSalt ?? '').trim(),
    defaultShippingAddress: normalizeAddress(customer?.defaultShippingAddress) ?? undefined,
    defaultBillingCompany: String(customer?.defaultBillingCompany ?? '').trim() || undefined,
    defaultBillingAddress: normalizeAddress(customer?.defaultBillingAddress) ?? undefined,
  }
}

const rememberCustomers = (customers) => {
  customerCache = customers
  try {
    customerCacheMtimeMs = fs.statSync(customersFile).mtimeMs
  } catch {
    customerCacheMtimeMs = null
  }
  return customers
}

const getCachedCustomers = () => {
  if (!customerCache || customerCacheMtimeMs === null) {
    return null
  }

  try {
    const nextMtime = fs.statSync(customersFile).mtimeMs
    return nextMtime === customerCacheMtimeMs ? customerCache : null
  } catch {
    return null
  }
}

export const readCustomers = () => {
  ensureCustomerStore()
  const cached = getCachedCustomers()
  if (cached) {
    return cached
  }

  const raw = fs.readFileSync(customersFile, 'utf8')
  const parsed = JSON.parse(raw)
  const customers = Array.isArray(parsed) ? parsed.map(normalizeCustomer) : []
  return rememberCustomers(customers)
}

export const writeCustomers = (customers) => {
  ensureCustomerStore()
  const normalized = Array.isArray(customers) ? customers.map(normalizeCustomer) : []
  fs.writeFileSync(customersFile, JSON.stringify(normalized, null, 2), 'utf8')
  return rememberCustomers(normalized)
}

export const getCustomerById = (customerId) =>
  readCustomers().find((customer) => customer.id === String(customerId).trim()) ?? null

export const getCustomerByEmail = (email) => {
  const normalizedEmail = normalizeEmail(email)
  return readCustomers().find((customer) => customer.email === normalizedEmail) ?? null
}

export const isCustomerApproved = (customer) => customer?.approvalStatus === 'approved'

export const createPasswordDigest = (password, salt = crypto.randomBytes(16).toString('hex')) => {
  const digest = crypto.scryptSync(String(password ?? ''), salt, 64)
  return {
    salt,
    hash: digest.toString('hex'),
  }
}

const safeCompareHex = (leftHex, rightHex) => {
  try {
    const left = Buffer.from(leftHex, 'hex')
    const right = Buffer.from(rightHex, 'hex')
    return left.length === right.length && crypto.timingSafeEqual(left, right)
  } catch {
    return false
  }
}

export const verifyPassword = (password, customer) => {
  if (!customer?.passwordHash || !customer?.passwordSalt) {
    return false
  }

  const nextDigest = crypto.scryptSync(String(password ?? ''), customer.passwordSalt, 64).toString('hex')
  return safeCompareHex(nextDigest, customer.passwordHash)
}

const replaceCustomerPassword = (customerId, newPassword, currentPassword = null) =>
  queueCustomerAtomicUpdate(async () => {
    ensureCustomerStore()
    const normalizedCustomerId = String(customerId ?? '').trim()
    if (!normalizedCustomerId) {
      return null
    }

    const sourceVersion = fs.statSync(customersFile)
    const parsed = JSON.parse(fs.readFileSync(customersFile, 'utf8'))
    if (!Array.isArray(parsed)) {
      throw new Error('Customer data is invalid. Existing customer data was not modified.')
    }

    const targetIndex = parsed.findIndex((customer) => String(customer?.id ?? '').trim() === normalizedCustomerId)
    if (targetIndex < 0) {
      return null
    }

    const existingCustomer = normalizeCustomer(parsed[targetIndex])
    if (currentPassword !== null && !verifyPassword(currentPassword, existingCustomer)) {
      return null
    }

    const { salt, hash } = createPasswordDigest(newPassword)
    const nextCustomers = parsed.slice()
    nextCustomers[targetIndex] = {
      ...parsed[targetIndex],
      passwordHash: hash,
      passwordSalt: salt,
    }

    await writeRawCustomersAtomic(nextCustomers, sourceVersion)
    const normalizedCustomers = nextCustomers.map(normalizeCustomer)
    rememberCustomers(normalizedCustomers)
    return normalizedCustomers[targetIndex]
  })

export const updateCustomerPassword = (customerId, newPassword) =>
  replaceCustomerPassword(customerId, newPassword)

export const changeCustomerPassword = (customerId, currentPassword, newPassword) =>
  replaceCustomerPassword(customerId, newPassword, String(currentPassword ?? ''))

export const updateCustomerShippingPricingMode = (customerId, shippingPricingMode) =>
  queueCustomerAtomicUpdate(async () => {
    ensureCustomerStore()
    const normalizedCustomerId = String(customerId ?? '').trim()
    if (!normalizedCustomerId) {
      return null
    }

    const sourceVersion = fs.statSync(customersFile)
    const parsed = JSON.parse(fs.readFileSync(customersFile, 'utf8'))
    if (!Array.isArray(parsed)) {
      throw new Error('Customer data is invalid. Existing customer data was not modified.')
    }

    const targetIndex = parsed.findIndex((customer) => String(customer?.id ?? '').trim() === normalizedCustomerId)
    if (targetIndex < 0) {
      return null
    }

    const nextCustomers = parsed.slice()
    nextCustomers[targetIndex] = {
      ...parsed[targetIndex],
      shippingPricingMode: normalizeShippingPricingMode(shippingPricingMode),
      updatedAt: new Date().toISOString(),
    }

    await writeRawCustomersAtomic(nextCustomers, sourceVersion)
    const normalizedCustomers = nextCustomers.map(normalizeCustomer)
    rememberCustomers(normalizedCustomers)
    return normalizedCustomers[targetIndex]
  })

export const createCustomer = (input) => {
  const email = normalizeEmail(input?.email)
  if (!email) {
    throw new Error('Email is required')
  }
  if (getCustomerByEmail(email)) {
    throw new Error('An account with this email already exists.')
  }

  const now = new Date().toISOString()
  const { salt, hash } = createPasswordDigest(String(input?.password ?? ''))
  const customers = readCustomers()
  const customer = normalizeCustomer({
    id: `cus_${Date.now()}`,
    createdAt: now,
    updatedAt: now,
    approvalStatus: input?.approvalStatus,
    approvedAt: input?.approvedAt,
    firstName: input?.firstName,
    lastName: input?.lastName,
    companyName: input?.companyName,
    businessId: input?.businessId,
    phone: input?.phone,
    email,
    eInvoiceAddress: input?.eInvoiceAddress,
    passwordHash: hash,
    passwordSalt: salt,
  })

  writeCustomers([customer, ...customers])
  return customer
}

const replaceCustomer = (customerId, updater) => {
  const normalizedCustomerId = String(customerId ?? '').trim()
  if (!normalizedCustomerId) {
    return null
  }

  const customers = readCustomers()
  let updatedCustomer = null

  const nextCustomers = customers.map((customer) => {
    if (customer.id !== normalizedCustomerId) {
      return customer
    }

    const draft = updater(customer)
    if (!draft) {
      return customer
    }

    updatedCustomer = normalizeCustomer({
      ...customer,
      ...draft,
      id: customer.id,
      updatedAt: String(draft?.updatedAt ?? new Date().toISOString()),
    })

    return updatedCustomer
  })

  if (!updatedCustomer) {
    return null
  }

  writeCustomers(nextCustomers)
  return updatedCustomer
}

export const approveCustomer = (customerId) =>
  replaceCustomer(customerId, (customer) => ({
    ...customer,
    approvalStatus: 'approved',
    approvedAt: new Date().toISOString(),
  }))

export const deleteCustomer = (customerId) => {
  const normalizedCustomerId = String(customerId ?? '').trim()
  if (!normalizedCustomerId) {
    return null
  }

  const customers = readCustomers()
  const customer = customers.find((item) => item.id === normalizedCustomerId) ?? null
  if (!customer) {
    return null
  }

  writeCustomers(customers.filter((item) => item.id !== normalizedCustomerId))
  return customer
}

export const updateCustomerAddresses = (customerId, input) => {
  const customers = readCustomers()
  const nextShippingAddress = normalizeAddress(input?.defaultShippingAddress)
  const nextBillingAddress = normalizeAddress(input?.defaultBillingAddress)
  const nextBillingCompany = String(input?.defaultBillingCompany ?? '').trim() || undefined
  const hasEInvoiceAddress = Object.prototype.hasOwnProperty.call(input ?? {}, 'eInvoiceAddress')
  const nextEInvoiceAddress = normalizeEInvoiceAddress(input?.eInvoiceAddress) || undefined
  let updatedCustomer = null

  const nextCustomers = customers.map((customer) => {
    if (customer.id !== customerId) {
      return customer
    }

    updatedCustomer = normalizeCustomer({
      ...customer,
      updatedAt: new Date().toISOString(),
      defaultShippingAddress: nextShippingAddress ?? customer.defaultShippingAddress,
      defaultBillingCompany: nextBillingCompany ?? customer.defaultBillingCompany,
      defaultBillingAddress: nextBillingAddress ?? customer.defaultBillingAddress,
      eInvoiceAddress: hasEInvoiceAddress ? nextEInvoiceAddress : customer.eInvoiceAddress,
    })

    return updatedCustomer
  })

  if (!updatedCustomer) {
    return null
  }

  writeCustomers(nextCustomers)
  return updatedCustomer
}

export const updateCustomerProfile = (customerId, input) =>
  replaceCustomer(customerId, () => ({
    firstName: String(input?.firstName ?? '').trim(),
    lastName: String(input?.lastName ?? '').trim(),
    companyName: String(input?.companyName ?? '').trim(),
    businessId: normalizeBusinessId(input?.businessId),
    phone: String(input?.phone ?? '').trim(),
    email: normalizeEmail(input?.email),
    eInvoiceAddress: normalizeEInvoiceAddress(input?.eInvoiceAddress) || undefined,
  }))

export const toPublicCustomer = (customer) => {
  if (!customer) {
    return null
  }

  return {
    id: customer.id,
    approvalStatus: customer.approvalStatus,
    approvedAt: customer.approvedAt ?? null,
    firstName: customer.firstName,
    lastName: customer.lastName,
    companyName: customer.companyName,
    businessId: customer.businessId,
    phone: customer.phone,
    email: customer.email,
    eInvoiceAddress: customer.eInvoiceAddress ?? '',
    shippingPricingMode: normalizeShippingPricingMode(customer.shippingPricingMode),
    defaultShippingAddress: customer.defaultShippingAddress ?? null,
    defaultBillingCompany: customer.defaultBillingCompany ?? customer.companyName,
    defaultBillingAddress: customer.defaultBillingAddress ?? null,
  }
}

export const toAdminCustomer = (customer) => {
  if (!customer) {
    return null
  }

  return {
    id: customer.id,
    createdAt: customer.createdAt,
    updatedAt: customer.updatedAt,
    approvalStatus: customer.approvalStatus,
    approvedAt: customer.approvedAt ?? null,
    firstName: customer.firstName,
    lastName: customer.lastName,
    companyName: customer.companyName,
    businessId: customer.businessId,
    phone: customer.phone,
    email: customer.email,
    eInvoiceAddress: customer.eInvoiceAddress ?? '',
    shippingPricingMode: normalizeShippingPricingMode(customer.shippingPricingMode),
  }
}
