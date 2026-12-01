const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

export const renderMerchantOrderNotesHtml = (notes, label) => {
  const normalizedNotes = String(notes ?? '').trim()
  if (!normalizedNotes) {
    return ''
  }

  const formattedNotes = escapeHtml(normalizedNotes).replace(/\r?\n/g, '<br />')
  return `<div style="margin:12px 0 0;padding:10px 12px;border:1px solid #d9e2f2;background:#f5f9ff;"><strong>${escapeHtml(label)}:</strong><div style="margin-top:4px;">${formattedNotes}</div></div>`
}
