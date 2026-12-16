export const guestGroups = ['Bạn bè', 'Đồng nghiệp', 'Họ hàng', 'Hàng xóm', 'Khác'] as const;
export function validGuestDetails(group: string, note: string) {
  return (!group || guestGroups.some(g => g === group)) && note.length <= 500;
}
