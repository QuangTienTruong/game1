# Mỹ Tho City

Game chạy xe công nghệ góc nhìn isometric, phong cách pixel art, bối cảnh thành phố Mỹ Tho, Tiền Giang.

## Chạy thử trên máy

Game không cần bước build. Mở một máy chủ tĩnh trong thư mục này rồi vào địa chỉ nó in ra:

```
npx serve .
```

Mở thẳng `index.html` bằng `file://` sẽ không chạy vì trình duyệt chặn ES module.

## Điều khiển

| Phím | Tác dụng |
| --- | --- |
| W A S D hoặc mũi tên | Ga, thắng, bẻ lái |
| Space | Thắng gấp |
| 1 2 3 | Nhận đơn |
| F | Xuống xe, lên xe |
| H | Bóp kèn |
| Z hoặc lăn chuột | Phóng to, thu nhỏ |
| M | Tắt, mở tiếng |

Giữ chuột để chạy về phía con trỏ. Trên điện thoại có cần lái cảm ứng.

## Mã nguồn

| Tệp | Nội dung |
| --- | --- |
| `js/city.js` | Mạng đường, nhà cửa, địa danh, điểm giao nhận |
| `js/actors.js` | Mẫu xe, màu sơn, hãng xe hư cấu, nhân vật |
| `js/traffic.js` | Dòng xe không theo làn, leo lề, CSGT, bãi xe, người đi bộ |
| `js/game.js` | Người chơi, đơn hàng, luật phạt, giao diện |
| `js/render.js` | Vẽ độ phân giải thấp, viền, hoa văn pixel, ngày đêm |
| `js/geo.js`, `js/audio.js` | Dựng khối, âm thanh tổng hợp |
| `vendor/` | three.js 0.180.0 (giấy phép MIT) |

Bản đồ được cách điệu, không theo đúng tỉ lệ thật. Các hãng xe trong game đều là hư cấu.
