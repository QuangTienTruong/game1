// Mùa trong năm. Trang trí Tết tự hiện tới hết rằm tháng Giêng (20/02/2027) rồi tự gỡ; thêm ?tet=0 hoặc ?tet=1 vào địa chỉ để xem thử.
const thu = new URLSearchParams(location.search).get('tet');
export const TET = thu === '1' || thu !== '0' && Date.now() < Date.UTC(2027, 1, 20, 17);
