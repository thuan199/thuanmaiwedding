export const MAX_IMPORT_ROWS = 500;
export const MAX_EXCEL_BYTES = 5 * 1024 * 1024;
export function cleanGuestName(name: string) {
  return name.normalize('NFC').trim().replace(/\s+/g, ' ');
}
export function guestNameKey(name: string) {
  return cleanGuestName(name).toLocaleLowerCase('vi');
}
export function validGuestName(name: string) {
  return name.length > 0 && name.length <= 150 && !/[\u0000-\u001f\u007f]/.test(name);
}
export function classifyGuests(names: string[], existing: string[]) {
  const seen = new Set(existing.map(guestNameKey));
  return names.map(name => {
    const key = guestNameKey(name);
    const duplicate = seen.has(key);
    seen.add(key);
    return { name, duplicate, valid: validGuestName(name) };
  });
}
