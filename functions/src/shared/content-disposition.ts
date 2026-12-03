/**
 * Monta Content-Disposition seguro para HTTP (Node rejeita caracteres não-ASCII em headers).
 * Preserva o nome UTF-8 via filename* (RFC 5987).
 */
export function buildAttachmentContentDisposition(fileName: string): string {
  const trimmed = (fileName || 'download').trim() || 'download';
  const asciiFallback = trimmed
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, '_')
    .replace(/\\/g, '_')
    .replace(/"/g, "'");
  const utf8Encoded = encodeURIComponent(trimmed);
  return `attachment; filename="${asciiFallback}"; filename*=UTF-8''${utf8Encoded}`;
}