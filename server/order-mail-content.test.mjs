import assert from 'node:assert/strict'
import test from 'node:test'
import { renderMerchantOrderNotesHtml } from './order-mail-content.mjs'

test('merchant order notes are omitted when the customer left them empty', () => {
  assert.equal(renderMerchantOrderNotesHtml('   ', 'Lisätiedot'), '')
})

test('merchant order notes preserve line breaks and escape customer-provided HTML', () => {
  const html = renderMerchantOrderNotesHtml('<script>alert("test")</script>\nOvelle', 'Lisätiedot')

  assert.match(html, /<strong>Lisätiedot:<\/strong>/)
  assert.match(html, /&lt;script&gt;alert\(&quot;test&quot;\)&lt;\/script&gt;<br \/>Ovelle/)
  assert.doesNotMatch(html, /<script>/)
})
