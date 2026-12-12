# Nét Kanji

Website luyện viết kanji bằng HTML, CSS và JavaScript thuần; không cần cài thư viện hay bước build.

## Các tệp chính

- `index.html`: cấu trúc giao diện, nút và biểu mẫu.
- `style.css`: phông chữ, màu sắc (bốn giao diện: Xanh lá, Tím nhạt, Xanh dương, Hatsune Miku), bố cục và giao diện trên điện thoại.
- `app.js`: xử lý dữ liệu, luyện tập, thư viện, nhập/xuất và bảng tập viết. Các phần được đánh số bằng chú thích trong tệp.
- `kanshudo-data.js`: dữ liệu tham khảo N5 đến N1. Mỗi mục có dạng `[kanji, cấp JLPT, âm Hán Việt, nghĩa, cách đọc]`.

`index.html` chỉ nạp `app.js`. `app.js` tự tải `kanshudo-data.js` khi cần (trình duyệt mới hoặc còn bước cập nhật dữ liệu chưa chạy), nên người dùng quay lại không phải tải tệp này.

## Chạy trên máy

Mở terminal trong thư mục này và chạy:

```bash
python3 -m http.server 3000
```

Truy cập `http://localhost:3000`. Tải lại trang sau khi sửa tệp. Thứ tự nét KanjiVG và phông chữ trực tuyến cần kết nối internet. Trên màn hình rộng, dùng nút **Thu gọn thanh bên** ở cuối thanh bên để thu/mở sidebar; lựa chọn được ghi nhớ trên trình duyệt.

Trong thẻ luyện tập, **Đã viết được** chỉ hiện đáp án; chữ chỉ chuyển sang danh sách đã học khi bấm **Thêm vào danh sách đã học**. Nút **Chữ khác** nằm trong thẻ luyện tập (trên điện thoại là thanh nút phía dưới màn hình). Thứ tự nét hiện dưới bảng tập viết.

## Chỉnh sửa thường gặp

- **Chữ và nhãn trên giao diện:** tìm nội dung tương ứng trong `index.html`. Nội dung của thẻ luyện tập và từng dòng thư viện được tạo bằng JavaScript trong `renderPractice()` và `renderLibrary()` của `app.js`.
- **Màu và phông chữ:** chỉnh các biến ở đầu `style.css`; mỗi giao diện có một khối `:root[data-theme="..."]`. Muốn thêm giao diện, cần thêm khối màu, một nút `.swatch` trong `index.html` và tên giao diện trong `themes` của `app.js` (cùng danh sách trong đoạn mã ở đầu `index.html`).
- **Dữ liệu kanji có sẵn:** xem `kanshudo-data.js`. Với dữ liệu cá nhân, nên dùng chức năng sửa trực tiếp trên website.

**Lưu ý:** Danh sách và tiến độ được lưu trong `localStorage` của trình duyệt. Việc sửa tệp dữ liệu mặc định không tự ghi đè danh sách đã lưu. Các khối cập nhật dữ liệu trong `app.js` chỉ chạy một lần trên mỗi trình duyệt; tránh thay đổi khóa lưu trữ hay xóa dữ liệu trình duyệt nếu chưa sao lưu. Dùng chức năng **Xuất dữ liệu** trước khi thử thay đổi lớn.

## Nguồn dữ liệu

- Phân loại N5–N1 tham khảo: [Kanshudo](https://www.kanshudo.com/collections/jlpt_kanji); đây không phải danh sách JLPT chính thức.
- Âm Hán Việt và nghĩa bổ sung: [Kanjiba](https://github.com/thuandaohong/kanjikana), dựa trên KANJIDIC2; nghĩa tiếng Việt có hỗ trợ AI. Dữ liệu KANJIDIC2 theo CC BY-SA 4.0.
- Thứ tự nét: [KanjiVG](https://kanjivg.tagaini.net/).
- Hai chữ N1 叱 và 剥 được bổ sung theo [Kanji Jitenon](https://kanji.jitenon.jp/kanjie/2019), [Kanjipedia](https://www.kanjipedia.jp/kanji/0005630600/) và [bảng Hán Việt Cosmos](https://tailieucosmos.com/wp-content/uploads/2018/05/2136-kanji.pdf). Một số âm như 芸, 県, 条, 択 được đối chiếu với [danh sách kanji](https://st.quantrimang.com/photos/pdf/2019/02/14/2000-tu-kanji-thuong-dung.pdf).

## Luyện tập và an toàn dữ liệu

- Bấm nút nhỏ ở góc trên khung lời nhắn để sửa hoặc để trống cả hai dòng. Khi để trống, nút sửa vẫn hiển thị để có thể nhập lại. Thiết lập chỉ lưu ở trình duyệt, không có trong tệp xuất JSON; trên màn hình rộng cần mở thanh bên để thấy khung.

- Thư viện chia trang và tối ưu tìm kiếm không dấu; sau khi nhập, kết quả cập nhật sau một khoảng nghỉ ngắn. Hình nét viết đã tải thành công được lưu tạm trong phiên để xem lại nhanh hơn, tối đa 100 chữ.

- **Chế độ khó** mặc định tắt, ẩn N2–N1 khỏi luyện tập và các thống kê tổng quan; thư viện vẫn luôn hiển thị toàn bộ. Khi bật, hãy chọn N2 và/hoặc N1 trong bộ lọc cấp độ. Thiết lập được lưu trong trình duyệt; tắt chế độ khó sẽ bỏ chọn hai cấp này.
- **Hành trình ghi nhớ** đếm chữ đã thuộc trên tổng số chữ thuộc các cấp đang chọn, bất kể chế độ luyện. Chuyển chữ hoặc thêm vào danh sách đang học không làm thay đổi tiến độ; đánh dấu đã thuộc hoặc học lại sẽ cập nhật tiến độ.

- Sau khi xem đáp án, chọn **Thêm vào danh sách đang học** để lưu chữ vào một nhóm riêng. Chọn chế độ **Danh sách đang học** để luyện ngẫu nhiên nhóm đó; chế độ **Tất cả chữ chưa thuộc** vẫn gồm cả các chữ đã chọn. Có thể thêm, bỏ và lọc nhóm trong thư viện. Khi đánh dấu đã học, chữ tự rời nhóm. Nhóm được lưu trên trình duyệt và trong tệp xuất JSON; tệp cũ chưa có thông tin nhóm sẽ nhập với nhóm trống.
- Chọn **Ôn chữ đã học** để luyện ngẫu nhiên các chữ đã đánh dấu, không tự thay đổi tiến độ. Bộ lọc cấp độ vẫn áp dụng.
- Chữ đã xóa được giữ trong **Đã xóa gần đây** của trình duyệt đến khi khôi phục hoặc xóa vĩnh viễn. Xuất JSON hiện chỉ sao lưu danh sách đang có, không bao gồm các chữ trong mục đã xóa; hãy khôi phục chữ cần sao lưu trước khi xuất.
- Dữ liệu vẫn nằm trên một trình duyệt, không tự đồng bộ giữa thiết bị. Nên xuất JSON thường xuyên. Khi có nhiều tab cùng mở, ứng dụng sẽ cảnh báo thay đổi và ngăn lưu đè dữ liệu cũ.
- Nhập JSON: **Gộp** chỉ thêm các chữ chưa có; **Thay thế** dùng danh sách trong tệp. Tệp rỗng, trùng chữ hay mục không hợp lệ sẽ bị từ chối.
- Âm Hán Việt quá dài được rút gọn khi hiển thị; dữ liệu đầy đủ vẫn nằm trong mục **Sửa**. Nguồn dữ liệu có thể chứa biến âm ít gặp hoặc nghĩa chưa hoàn hảo, nên đối chiếu từ điển khi cần.
- Sau mỗi lần chỉnh sửa và triển khai, tăng số phiên bản `?v=...` trên đường dẫn CSS/JS trong `index.html` (và đường dẫn `kanshudo-data.js` trong `app.js`) để giảm việc dùng tệp cũ từ bộ nhớ đệm. Phiên bản hóa tệp không xóa dữ liệu người dùng.

Bộ dữ liệu được đối chiếu với danh sách Kanshudo; cách đọc Nhật mới được kiểm tra theo KANJIDIC2 (một số chữ có nhiều cách đọc, không nhất thiết được liệt kê đầy đủ). Nghĩa tiếng Việt được đối chiếu với nguồn Kanjiba, nhưng chưa được xác minh độc lập toàn bộ; âm Hán Việt và nghĩa có thể thay đổi theo ngữ cảnh. Một số âm đã được đối chiếu thêm với [Từ điển Hán Nôm](https://hvdic.thivien.net/), [Nhật ngữ](https://trungtamnhatngu.edu.vn/blog/chinh-phuc-ki-thi-jlpt-voi-danh-sach-kanji-n4-1242/) và [Cosmos](https://tailieucosmos.com/wp-content/uploads/2018/05/2136-kanji.pdf).

## Nhận diện chữ viết (thử nghiệm)

Khi bấm **Xem đáp án**, nếu đã viết chữ, ứng dụng dùng mô hình [DaKanji Single Character Recognition v2.0](https://github.com/dariyooo/DaKanji-Single-Kanji-Recognition/releases/tag/v2.0) (MIT; bản quyền và giấy phép trong `recognition/DAKANJI-LICENSE.txt`), chạy ONNX Runtime Web trong trình duyệt. Bảng chuyển xanh nhạt khi đáp án nằm trong ba dự đoán đầu và đạt điểm mô hình tối thiểu 0,10 và ít nhất 35% điểm của dự đoán đứng đầu; nếu không, bảng giữ màu cũ. Với chữ có từ 1 đến 3 nét theo KanjiVG, nếu số nét viết khác mẫu, ứng dụng sẽ báo chưa chắc chắn thay vì tô xanh. Nét tham khảo có thể khác thói quen viết; nếu không tải được mẫu, vẫn xét theo mô hình. Không kiểm tra thứ tự hay hướng nét. Ngưỡng là tham khảo, chưa được hiệu chỉnh trên dữ liệu chữ viết tay độc lập. Cần internet để tải runtime từ jsDelivr và tải mô hình từ website lần đầu. Hình người dùng viết được xử lý trên thiết bị, không được gửi đến dịch vụ nhận diện.

Nhận diện mang tính tham khảo, không đảm bảo đúng với mọi nét viết; không đánh giá thứ tự hay hướng nét và không tự đánh dấu đã học. Cần thử trên chữ viết thực tế của nhiều người trước khi kết luận về độ chính xác. Hai chữ mặc định 塡 và 頰 không nằm trong danh sách nhãn mô hình; ứng dụng thử đối chiếu tương ứng bằng dị thể 填 và 頬. Mô hình có thể không nhận ra hình thức chuẩn, đặc biệt là 塡; cần tự đối chiếu đáp án. Chạy qua HTTP/HTTPS (ví dụ GitHub Pages), không đảm bảo hoạt động khi mở tệp trực tiếp bằng `file://`. Giữ nguyên thư mục `recognition` khi triển khai.

Kiểm thử kỹ thuật: 400 mẫu chữ in tổng hợp (40 chữ mỗi cấp × 2 phông Noto), mô hình chọn đúng top-1 388/400; có 3 trường hợp dự đoán sai vẫn vượt ngưỡng đánh giá cũ. Đây không phải phép đo độ chính xác chữ viết tay và không bảo đảm kết quả trên thiết bị hoặc chữ viết thực tế. Ngưỡng này là quy tắc tạm, chưa được hiệu chỉnh trên tập chữ viết tay độc lập.

Đã thử kết hợp nhiều kích thước ảnh trên 400 mẫu chữ in: không tăng số mẫu đúng và làm tăng số dự đoán nhầm ở các chữ tương tự, nên không đưa phương pháp đó vào sử dụng. Cần có bộ chữ viết tay thực tế để đánh giá các thay đổi một cách đáng tin cậy.

Lựa chọn mô hình: giữ DaKanji thay vì LT8 vì DaKanji có nhãn trực tiếp cho 2.134/2.136 chữ, tệp khoảng 2,2 MB; LT8 khoảng 11 MB và có 2.104/2.136 nhãn. Trên 400 hình chữ in ở hai phông, DaKanji và LT8 có top-1 lần lượt 390/400 và 394/400, top-3 đều 399/400. Đây không phải kiểm thử chữ viết tay thực tế và chưa chứng minh LT8 tốt hơn đối với người dùng. LT8 cần kiểm tra quyền phân phối do điều kiện dữ liệu huấn luyện.

Trong thử nghiệm chữ in riêng trên DaKanji (400 hình), thêm điều kiện điểm tương đối 35% làm số lần mục tiêu đúng được chấp nhận giảm từ 398 xuống 395, đồng thời số nhãn khác lọt top 3 và được chấp nhận giảm từ 40 xuống 22. Các nhãn khác có thể gồm dị thể; các con số không đại diện cho tỷ lệ lỗi thực tế khi viết tay, và ngưỡng cần tiếp tục kiểm tra.

## Từ vựng minh họa

Sau khi xem đáp án, phần **Từ ngữ thường gặp** hiển thị ngay dưới ô kanji với tối đa ba ví dụ có chữ đó, kèm cách đọc và nghĩa ngắn. **Thứ tự nét** vẫn nằm riêng dưới bảng tập viết. `vocabulary.json` được tải khi cần, không ghi đè tiến độ hay chữ tự sửa; nếu chữ chưa có dữ liệu sẽ hiện thông báo. Tệp này cần được tải lên cùng dự án.

Dữ liệu trích chọn và rút gọn từ [Hantu](https://github.com/khangtran2403/hantu), sử dụng JMdict của EDRDG và từ điển [Nhật–Việt của Bunchaway](https://github.com/bunchaway/tu-dien-nhat-viet); dữ liệu dẫn xuất theo [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Hantu cho biết nghĩa tiếng Việt có mục dịch máy và sửa thủ công; nghĩa chỉ mang tính tham khảo, có thể chưa chính xác hoặc không phù hợp mọi ngữ cảnh. Một số mục (叱る, 剥がす, 岬, 芯, 畝, 虞) được bổ sung thủ công; chưa có ví dụ cho 阜, 朕, 弐.
