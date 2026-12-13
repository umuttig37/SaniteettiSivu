import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const createIsolatedStore = async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'paperitukku-price-template-test-'))
  const serverDir = path.join(root, 'server')
  fs.mkdirSync(serverDir)
  fs.copyFileSync(
    path.join(__dirname, 'customer-price-template-store.mjs'),
    path.join(serverDir, 'customer-price-template-store.mjs'),
  )
  const moduleUrl = `${pathToFileURL(path.join(serverDir, 'customer-price-template-store.mjs')).href}?test=${Date.now()}-${Math.random()}`
  return {
    root,
    templatesPath: path.join(root, 'data', 'customer-price-templates.json'),
    store: await import(moduleUrl),
  }
}

test('reading templates does not create a data file and saving touches only the dedicated template store', async () => {
  const isolated = await createIsolatedStore()
  try {
    assert.deepEqual(isolated.store.readCustomerPriceTemplates(), [])
    assert.equal(fs.existsSync(isolated.templatesPath), false)

    const created = isolated.store.saveCustomerPriceTemplate({
      name: 'Sopimushinnat 2027',
      items: [
        { productId: 'product-1', price: 8.456 },
        { productId: 'product-1', price: 7.9 },
        { productId: 'product-2', price: 12 },
      ],
    })
    assert.equal(created.items.length, 2)
    assert.equal(created.items[0].price, 7.9)
    assert.equal(isolated.store.readCustomerPriceTemplates()[0].id, created.id)
    assert.deepEqual(fs.readdirSync(path.dirname(isolated.templatesPath)).sort(), ['customer-price-templates.json'])

    const updated = isolated.store.saveCustomerPriceTemplate({
      id: created.id,
      expectedUpdatedAt: created.updatedAt,
      name: 'Sopimushinnat 2027 päivitetty',
      items: [{ productId: 'product-2', price: 11.5 }],
    })
    assert.equal(updated.createdAt, created.createdAt)
    assert.equal(updated.items.length, 1)
  } finally {
    fs.rmSync(isolated.root, { recursive: true, force: true })
  }
})

test('a stale template edit is rejected without replacing the stored template', async () => {
  const isolated = await createIsolatedStore()
  try {
    const created = isolated.store.saveCustomerPriceTemplate({
      name: 'Pohja',
      items: [{ productId: 'product-1', price: 8 }],
    })
    const before = fs.readFileSync(isolated.templatesPath, 'utf8')
    assert.throws(() => isolated.store.saveCustomerPriceTemplate({
      id: created.id,
      expectedUpdatedAt: 'stale-timestamp',
      name: 'Vanhentunut muutos',
      items: [{ productId: 'product-1', price: 7 }],
    }), /changed after it was opened/)
    assert.equal(fs.readFileSync(isolated.templatesPath, 'utf8'), before)
  } finally {
    fs.rmSync(isolated.root, { recursive: true, force: true })
  }
})

test('a broken template file is never replaced or rewritten', async () => {
  const isolated = await createIsolatedStore()
  const invalidContent = '{ invalid template JSON'
  fs.mkdirSync(path.dirname(isolated.templatesPath), { recursive: true })
  fs.writeFileSync(isolated.templatesPath, invalidContent, 'utf8')
  const originalConsoleError = console.error
  console.error = () => {}

  try {
    assert.throws(() => isolated.store.readCustomerPriceTemplates(), /could not be read/)
    assert.throws(() => isolated.store.saveCustomerPriceTemplate({
      name: 'Uusi pohja',
      items: [{ productId: 'product-1', price: 8 }],
    }), /could not be read/)
    assert.equal(fs.readFileSync(isolated.templatesPath, 'utf8'), invalidContent)
  } finally {
    console.error = originalConsoleError
    fs.rmSync(isolated.root, { recursive: true, force: true })
  }
})
