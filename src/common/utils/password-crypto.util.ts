import { createDecipheriv } from 'node:crypto';

// Mirror of books-ville-FE/src/hooks/useEncryption.js.
// Frontend uses AES-CBC with ZeroPadding where key and IV are the same 16-byte Latin1 string.
// Java backend decrypts with AES/CBC/NoPadding and trims the result - we do the same.
export function decryptFrontendPassword(cipherTextBase64: string, key16: string): string {
  const key = Buffer.from(key16, 'latin1');
  if (key.length !== 16) {
    throw new Error('ENCRYPTION_KEY must be exactly 16 bytes to match the frontend');
  }
  const cipherText = Buffer.from(cipherTextBase64, 'base64');
  const decipher = createDecipheriv('aes-128-cbc', key, key);
  decipher.setAutoPadding(false);
  const plain = Buffer.concat([decipher.update(cipherText), decipher.final()]);
  return plain.toString('utf8').replace(/\0+$/, '').trim();
}
