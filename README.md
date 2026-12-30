# Mỹ Tho City

Game chạy xe máy góc nhìn isometric, phong cách pixel art, đặt trong thành phố Mỹ Tho, Tiền Giang. Bạn chọn nghề, chọn trang phục rồi chạy việc khắp phố.

![Trước Nhà thờ Chánh Tòa trên đường Hùng Vương](docs/anh-game.png)

![Màn hình đăng nhập với bến du thuyền phía sau](docs/dang-nhap.png)

## Chạy thử trên máy

Game không cần bước build. Mở một máy chủ tĩnh trong thư mục này rồi vào địa chỉ nó in ra:

```
npx serve .
```

Mở thẳng `index.html` bằng `file://` sẽ không chạy vì trình duyệt chặn ES module.

## Nghề và đơn hàng

Tài xế công nghệ, nhân viên y tế, giáo viên, bán trái cây, thợ điện nước, bưu tá, hướng dẫn viên, đầu bếp hủ tiếu. Mỗi nghề có trang phục, 6 màu, phụ kiện, thùng đồ sau xe và loại đơn riêng.

## Balo, nhân vật, cửa hàng

![Mặc thử áo trong tiệm](docs/cua-hang.png)

- **Balo** chứa 6 chỗ lúc đầu, mua balo to nhất được 36 chỗ. Khi lấy hàng, chỗ trống trong balo chở thêm tối đa 10 món, mỗi món thêm 2.000đ.
- **Nhân vật** có cấp, uy tín, phong cách, nghề nghiệp và án tích giao thông. Vi phạm bị trừ điểm bằng lái (12 điểm), 3 đơn liền chạy đúng luật được cộng lại 1 điểm. Phong cách và điểm bằng lái ảnh hưởng tiền boa.
- **17 tiệm** trong thành phố: quần áo, phụ kiện, làm đẹp. Mở bản đồ rồi bấm loại tiệm để được chỉ đường tới tiệm gần nhất.
- Mọi nhãn hàng, tiệm đều hư cấu. Hai nhãn thể thao là "Hai Sọc" và "Sóng".

## Nhiều người chơi

Khi mở trên claude.ai, mọi người đang xem trang game vào chung một phòng: thấy nhau trên phố và trên bản đồ, trò chuyện (phím Enter), bấm tên để được chỉ đường tới nhau, ẩn chat của từng người. Cả phòng dùng chung giờ trong game và nhịp đèn tín hiệu. Dòng xe và người đi bộ do máy từng người tự chạy nên không giống nhau, và hai người chơi không va vào nhau.

Người xem phải đăng nhập và được chủ trang chia sẻ. Chạy từ kho mã này thì không có phòng chung, game tự về chế độ một mình.

Đứng gần người chơi khác rồi bấm **Rủ** (phím T), hoặc bấm Rủ trong khung chat, để mời: chở đi, xin quá giang, nắm tay, ôm, hun má, đập tay, đấu võ, caro, tiến lên. Người kia đồng ý thì mới bắt đầu, từ chối hay dừng lúc nào cũng được. Ẩn chat ai thì cũng không nhận lời mời của người đó. Caro và tiến lên không cần đứng gần nhau.

`js/social.js` lo lời mời và các tương tác, `js/minigame.js` giữ luật caro và tiến lên. Hai máy cùng tính bài từ một mã chung, nên người biết sửa mã trang có thể xem bài đối thủ. Đừng dùng để ăn tiền.

`js/room.js` là phần nối kênh, `js/multi.js` đóng gói trạng thái và dựng người chơi khác, có lọc dữ liệu lạ. Muốn dùng máy chủ riêng thì chỉ cần thay `js/room.js`. `js/gear.js` giữ phép tính mua bán, án tích và không đụng tới màn hình nên máy chủ dùng lại được. Tiền và đồ hiện lưu trên máy từng người.

**Chở nhau trên xe:** chọn **Chở đi** hoặc **Xin quá giang** trong bảng Rủ. Người lái cầm tay lái, người ngồi sau đi theo và bấm F để xuống. Cứ 100 m chở bạn thì người lái được cộng kinh nghiệm.

## Tour du thuyền trên sông Tiền

![Tour sông Tiền](docs/tour-song-tien.png)

Tới quầy vé cạnh bến du thuyền, bấm E để mua vé 60.000đ. Du thuyền trắng ba tầng chạy một vòng khoảng 3 phút dọc bờ kè, dưới cầu Rạch Miễu rồi về bến, tài công giới thiệu cảnh hai bên. Trên tàu đi lại, ngồi, nằm được. Bạn bè tới bến lúc tàu còn đợi thì lên chung một chuyến. Mã nằm ở `js/thuyen.js`.

## Câu cá

![Câu được Ông Năm Chèo](docs/cau-ca.png)

Mua cần và mồi ở **Tiệm câu Sông Tiền** (đường 30 Tháng 4, cạnh bến du thuyền), xuống xe đi bộ tới mé nước bất kỳ rồi bấm E. Phao chìm thì bấm E để giật, sau đó giữ E để kéo và thả ra khi dây quá căng. Mang cá tới **Vựa cá Cô Ba** cạnh chợ Mỹ Tho để bán.

- 20 loài cá theo danh sách của chủ dự án và 3 loài huyền thoại: cá heo nước ngọt, Ông Năm Chèo, thuồng luồng. Loài càng hiếm thì tỉ lệ càng thấp và giá trung bình mỗi con càng cao. Bảng `CA` trong `js/ca.js` giữ tỉ lệ, cân nặng, giá.
- Ba cần câu (tre, máy, pro) và ba loại mồi (trùn, thính, tép) đổi tốc độ kéo, sức chịu, chỗ chứa trong giỏ và cơ hội gặp cá hiếm.
- `js/cauca.js` là lượt câu, `js/bangca.js` là bảng mua bán và sổ cá, `js/quayca.js` là hai cửa hàng.

## Tết

![Linh vật Tết ở Quảng trường Trung tâm](docs/tet.png)

- Cổng chào, lồng đèn, mai, đào, quất trước nhà, chợ hoa xuân ven sông, linh vật dê, múa lân ban ngày tới 22 giờ và pháo hoa từ 19:30 đến 23:00 (`js/tet.js`).
- Trang trí tự gỡ sau ngày trong `js/mua.js` (20/02/2027). Thêm `?tet=1` hoặc `?tet=0` vào địa chỉ để xem trước hai trạng thái.
- Tiệm quần áo có mục **Đồ Tết** gồm 13 món, bán quanh năm.
- Người chơi mới có 10 triệu để mua sắm. Bản lưu cũ được cộng 10 triệu một lần.

## Giờ giấc và lượng xe

Đồng hồ góc trái chạy một ngày trong khoảng 16 phút thật. Lượng xe và người đi bộ đổi theo giờ, vạch bên cạnh đồng hồ cho biết đường đông hay vắng.

| Giờ trong game | Đường |
| --- | --- |
| 6:12 đến 8:12 | Cao điểm sáng, đông nhất |
| 10:54 đến 12:36 | Cao điểm trưa, đông vừa |
| 16:12 đến 18:42 | Cao điểm chiều, đông nhất |
| 21:30 đến 5:00 | Khuya vắng |
| Còn lại | Thưa xe |

Muốn chỉnh thì sửa bảng `FLOW` trong `js/traffic.js`.

## Điều khiển

| Phím | Tác dụng |
| --- | --- |
| E cạnh mé nước | Câu cá, giật cần, giữ để kéo; Esc cất cần |
| W A S D hoặc mũi tên | Ga, thắng, bẻ lái |
| Space | Thắng gấp |
| 1 đến 5 | Nhận đơn |
| B hoặc bấm bản đồ nhỏ | Mở bản đồ thành phố |
| Enter | Trò chuyện |
| Q | Mở, thu nhỏ khung nhiệm vụ |
| I | Balo |
| C | Nhân vật |
| E | Vào tiệm, đón xe buýt, lên du thuyền khi đứng gần |
| X | Bảng chọn điểm đến xe buýt |
| F | Xuống xe, lên xe |
| H | Bóp kèn |
| T | Rủ người chơi đứng gần |
| Z hoặc lăn chuột | Đổi góc nhìn: Toàn cảnh, Nhìn rộng, Nhìn vừa, Nhìn gần, Cận cảnh |
| M | Đổi mức tiếng: vừa, nhỏ, tắt |

Giữ chuột để chạy về phía con trỏ. Trên điện thoại có cần lái cảm ứng. Chơi được cả màn hình dọc và ngang; nút bốn góc mở toàn màn hình và xoay ngang trên máy cho phép. Đụng vật cản thì xe trượt men theo, kẹt góc thì tự quay đầu ra.

## Cài trên điện thoại và phát hành

- Game là web app cài được trên iPhone (Safari) và Android (Chrome), chơi một mình không cần mạng. Tệp liên quan: `manifest.webmanifest`, `js/app.js`, `sw.js`.
- **Đăng lần đầu:** vào Settings, Pages, chọn Source là GitHub Actions, rồi gộp mã vào nhánh `main`. Địa chỉ mặc định là `https://<tên tài khoản>.github.io/game1/`.
- **Ra bản mới:** gộp thay đổi vào `main`. `.github/workflows/dang-game.yml` tự đóng gói và đăng. Máy đã cài sẽ hiện nút "Cập nhật bản mới" ở lần mở sau.
- `sw.js` do `node tools/dong-goi.mjs` tạo từ `tools/sw-mau.js`, đừng sửa tay.
- **Chơi chung bằng mã phòng** (`js/party.js`): một máy mở phòng, tối đa 12 người. Các máy nối thẳng với nhau bằng WebRTC, máy chủ công cộng của [PeerJS](https://peerjs.com) giới thiệu lúc đầu. Chủ phòng tắt game thì phòng đóng.

## Hình ảnh

![Tường rào trường học trên đường Hùng Vương](docs/truong-hoc.png)

- Cảnh dựng bằng khối 3D, vẽ ở độ phân giải thấp rồi thêm viền tối và giảm bậc màu để ra pixel art góc nhìn isometric. Người và xe dựng bằng mảng phẳng, cạnh sắc.
- Đường, vỉa hè, cây cỏ dùng tông trầm. Xe, quần áo, bích họa, biển hiệu giữ màu đậm.
- Gạch đồng tâm, nhựa đường, vỏ cây, tường vôi là hoa văn pixel lặp lại, mặt đường và tường sạch, kính phản chiếu trời mây, tối thì sáng đèn từng ô.
- Nhà phố có sáu kiểu mặt tiền hiện đại, cao ốc, quán cà phê, trung tâm thương mại nằm ở `js/modern.js`. Gian hàng sau vách kính vẽ bằng canvas (`store`).
- Bóng đổ mềm bán trong suốt, cùng một hướng nắng, có thêm bóng mờ sát chân người và xe.

- **Nhân vật** (`js/nguoi.js`): mỗi dáng được chấm thành khung hình 64 ô, một ô bằng hai điểm của cảnh. Có tám hướng nhìn, ba bậc màu, viền đậm. Dáng đi và chạy theo bảng 8 khung `DI`, `CHAY` trong `js/actors.js`. Tóc, mặt, nón chấm riêng cho từng góc trong hàm `head`.
- **Du thuyền** (`js/tauve.js`): tàu trắng ba tầng và tàu gỗ dựng bằng khối theo mẫu hình của chủ dự án, vẽ thẳng ở độ phân giải của game nên xoay hướng nào cũng sắc nét.
- **Màn hình đăng nhập** (`js/bia.js`): chữ tựa vẽ từng điểm ảnh, sáu cảnh thành phố chạy phía sau (danh sách `CANH`), cánh mai rơi, màn che ô vuông khi chuyển cảnh. Không có tài khoản, tên và tiến trình lưu trên máy. Máy đặt giảm chuyển động thì cảnh đứng yên.
- **Góc nhìn** (`zooms`, `GOC` trong `js/game.js`): năm nấc luôn khác nhau ở mọi cỡ cửa sổ. Máy yếu thì vẽ thưa điểm hơn, khung nhìn giữ nguyên.
- **Trang trí Tết trước nhà** (`js/tet.js`: `truocNha`, `santhuong`, `trangTri`): lồng đèn, câu đối, dải hoa, dây cờ, đèn nháy. Hết mùa thì tự gỡ.

## Thành phố sống động

![Mưa rào trước Nhà thờ Chánh Tòa](docs/mua-rao.png)

- **Xe**: 7 mẫu xe máy và 2 mẫu xe hơi dựng từ hình gốc, thêm xe buýt, xe tải và các mẫu ô tô cũ. Xe nhún khi leo lề.
- **Gió** lay tán cây, tàu dừa, cỏ, cờ, đồ phơi. Bóng đổ lay theo, thỉnh thoảng có lá rơi.
- **Vũng nước** phản chiếu xe, người, cây. Xe chạy qua thì nước bắn.
- **Mưa rào** mỗi ngày hai cơn theo đồng hồ trong game: 13:36 đến 15:36 và 3:36 đến 5:00. Đường ướt, vũng nước lan rộng, thắng dài hơn, người đi xe mặc áo mưa. Sửa giờ mưa ở `rainOf` trong `js/game.js`.
- **Thú**: bồ câu ở công viên, quảng trường, chợ, nhà thờ, chùa bay lên khi xe tới gần hoặc nghe kèn. Chó, mèo dạo trên vỉa hè, xuống xe lại gần thì chó chạy tới mừng. Đàn cò bay ngang trời.
![Đường Nguyễn Trãi trước Nhà thờ Chánh Tòa](docs/duong-rong.png)

- **Bề rộng đường và vỉa hè**: `HALF` (nửa lòng đường theo cấp) và `VH` (vỉa hè, 7,2 m) trong `tools/dung_ban_do.py`. Sửa xong chạy lại tập lệnh này, mã trong game đọc cả hai số từ `js/mapdata.js`.
- **Bảng tên đường** (`street` trong `js/civic.js`): cột sơn đỏ trắng cao 3 m, bảng xanh viền trắng, tránh chỗ bị đèn giao thông che.
- **Lan can** (`addRail`, `quaRao` trong `js/net.js`): nối kín theo mép nước, người đi bộ, thú và người chơi không bước qua được.
- **Lối đi ven nước**: đường sát sông, hồ, Giếng Nước và hai bên cầu có hành lang đi bộ trên trụ, kèm lan can (lớp `deck` trong `js/mapdata.js`).

## Xe buýt và người trong phố

![Trạm xe buýt trước chợ Mỹ Tho](docs/xe-buyt.png)

- **Xe buýt** (`js/bus.js`): 25 trạm trước chợ, bệnh viện, trường học, công viên, bến xe, vòng xoay. Tới trạm, chọn nơi muốn đến, xe chạy đúng đường tới đó và chở luôn xe máy. Bấm "Tới nơi luôn" để bỏ qua chặng đường. Danh sách trạm là `TRAMS` trong `js/city.js`.
- **Người theo từng nơi** (`js/people.js`): học trò vào lớp, ra chơi, tập thể dục, tan trường theo giờ; bác sĩ, y tá, bệnh nhân; tiểu thương và người đi chợ; người tập dưỡng sinh, khách du lịch, nhà sư, người bán vé số. Mỗi nơi là một hàm trả về danh sách vai.

## Công trình dựng theo ngoài đời

![Tiền Giang Plaza](docs/plaza.png)

- **Tiền Giang Plaza, phố thương mại, siêu thị VUI!** (`js/modern.js`): vị trí và kiểu nhà theo các trung tâm mua sắm ở Mỹ Tho. Tên, tranh quảng cáo và biểu tượng đều tự đặt, tự vẽ.
- **Cầu Rạch Miễu** (`js/bridge.js`): nhịp 117 + 270 + 117 m, trụ chữ A cao 65,9 m trên mặt cầu, hai mặt phẳng dây cách nhau 9 m theo [hồ sơ của TEDI](https://tedi.vn/project/cau-rach-mieu-tien-giang/). Hướng và vị trí trụ theo bản đồ, nhịp và bề đứng thu còn 0,6. Chạy xe qua được, bên kia là cồn Thới Sơn.
- **Chữ THÀNH PHỐ MỸ THO** (`js/landmarks.js`): dựng theo ảnh chụp thật, chữ cam đục lỗ gắn đèn, thành bạc, bệ đá có ống đỏ và dải sóng cam, quay ra sông trên bờ kè đường Hoàng Sa. Đường này chạy liền từ trung tâm tới chân cầu Rạch Miễu đúng tuyến trên OpenStreetMap. Chỗ đặt chữ, cách cầu chừng 800 m, là ước theo góc nhìn hai tháp cầu trong ảnh. Ban đêm chữ sáng dần, chớp chậm rồi đổi màu, chu kỳ 16 giây (chất liệu `SIGN` trong `js/render.js`).
- **Cây ven đường**: cây me, hoa sữa, sao dầu, kèn hồng. Dừa chỉ mọc trong vườn xa đường và trên cồn (hàm `tree` trong `js/city.js`).
- Nhà thờ Chánh Tòa, chùa Vĩnh Tràng, cảng du thuyền và trường THPT Nguyễn Đình Chiểu dựng theo ảnh người chơi gửi. Tượng Di Lặc, khách sạn Mekong, biểu tượng vòng xoay và quảng trường dựng theo ảnh báo chí, chỉ dùng để tham khảo, không chép ảnh vào game.

## Âm thanh

`js/audio.js` tổng hợp mọi tiếng bằng Web Audio, không dùng tệp ghi âm. Hàm `scene` trộn tiếng nền theo nơi người chơi đứng: xe gần có tiếng máy riêng và lệch trái phải, đường đông thì ù hơn, có mưa, sấm xa, gió lá, chim ban ngày, dế ban đêm, ếch sau mưa, tiếng xì xào ở chợ, nước vỗ gần sông, chuông gần nhà thờ. Tiếng nền nhỏ lại khi mở bảng hay bản đồ.

## Bản đồ

Hình dạng và tên đường, vòng xoay, sông rạch và vị trí công trình lấy từ dữ liệu mở của **© OpenStreetMap contributors** (giấy phép ODbL) qua **Overture Maps Foundation**, bản 2026-12-16.0. Dòng ghi nguồn này phải được giữ trong game. Dữ liệu dẫn xuất `js/mapdata.js` cũng theo giấy phép ODbL.

Khoảng cách được thu nhỏ còn 0,36 lần. Tên đường theo dữ liệu nguồn. Một số công trình được dời tới lô đất trống gần nhất và thu nhỏ cho vừa ô phố. Hình dáng nhà cửa là cách điệu. Các địa điểm "Nhà cô Út", quán ăn, tiệm sửa chữa, bưu cục và các hãng xe là hư cấu hoặc đặt ước chừng.

Dựng lại dữ liệu (cần Python với `pyarrow`, `shapely`, `scikit-image`):

```
python tools/tai_overture.py transportation segment
python tools/dung_ban_do.py /tmp/ov js/mapdata.js
```

`tai_overture.py` cần chạy cho từng lớp: `segment`, `place`, `water`, `land_use`, `infrastructure`.

## Mã nguồn

| Tệp | Nội dung |
| --- | --- |
| `js/mapdata.js`, `js/net.js` | Dữ liệu bản đồ, mạng đường, đèn tín hiệu, tra cứu mặt đất, vật cản |
| `js/city.js` | Đặt nhà cửa và công trình, dựng hình theo từng ô quanh người chơi |
| `js/bridge.js`, `js/landmarks.js` | Cầu Rạch Miễu, cồn Thới Sơn; bờ kè, nhà thờ, chùa và các công trình riêng |
| `js/actors.js` | Nghề, trang phục, phụ kiện, mẫu xe, nhân vật |
| `js/anh.js`, `js/nguoi.js` | Dựng xe và người từ hình gốc trong `js/hinh` |
| `js/traffic.js` | Lượng xe theo giờ, dòng xe không theo làn, vòng xoay, CSGT, bãi xe, người đi bộ |
| `js/game.js` | Người chơi, đơn hàng, chỉ đường, luật phạt, giao diện |
| `js/render.js` | Vẽ độ phân giải thấp, viền, bóng đổ kiểu hoạt hình, hoa văn pixel, ngày đêm |
| `js/gear.js` | Danh mục đồ, giá, balo, chỉ số, án tích |
| `js/ui.js` | Bảng balo, nhân vật, cửa hàng, biểu tượng pixel |
| `js/multi.js`, `js/room.js` | Người chơi khác, phòng chung, trò chuyện |
| `js/life.js`, `js/fx.js` | Chim, chó, mèo; hạt nước, lá rơi, khói, hơi nước |
| `js/geo.js`, `js/audio.js` | Dựng khối, âm thanh tổng hợp |
| `vendor/` | three.js 0.180.0 (giấy phép MIT) |

## Hình người và xe

`js/hinh/xe.png` được cắt từ bộ hình của chủ dự án: bảy xe máy, hai xe hơi. Chữ và logo trên xe đã được xóa. `js/xe2d.js`, `js/nguoi2d.js` ghi vị trí từng món trong hình.

`js/anh.js` dựng hình xe thành khối nổi để xoay được mọi hướng, `js/nguoi.js` chấm nhân vật và trang phục thành khung hình pixel theo bộ xương. Độ trong suốt của điểm ảnh cho biết phần nào đổi màu được: sơn xe, da, tóc, vải chính, vải phụ. Muốn thêm món đồ mới thì thêm hình vào `nguoi.png`, khai vị trí trong `nguoi2d.js` và nối trong hàm `dress` của `js/nguoi.js`.
