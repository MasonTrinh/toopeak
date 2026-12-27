---
name: toopeak-daily-quiz
description: Làm một bài Facebook TooPeak theo sự kiện, drama hoặc trend Việt Nam trong ngày, kèm tranh Gà, câu hỏi tiếng Anh tự soạn, caption và link phòng chơi thật. Dùng khi được yêu cầu làm quiz hôm nay, bắt trend cho Gà hoặc tạo phòng từ bài Facebook.
---

# Một ngày một câu

Chạy từ thư mục gốc dự án TooPeak. Đọc AGENTS.md, CLAUDE.md và hướng dẫn dự án. Gọi thư mục chứa SKILL.md là SKILL, thư mục đầu ra là OUT (TooPeak-YYYY-MM-DD). Nếu đã có room.json thì mở lại, kiểm tra và dùng lại phòng. Đừng ghi đè câu cũ khi đổi ý tưởng.

## Chọn chuyện cho đúng hôm

- Xác định giờ, thứ và ngày theo Asia/Ho_Chi_Minh. Chỉ làm một ngày. Tìm trên web ít nhất hai chuyện liên quan đến giới trẻ Việt Nam trong 24 giờ qua, cả lịch sự kiện hôm nay. Xem ngày diễn ra và giờ địa phương trong bài gốc. Lưu URL và mốc đã kiểm tra vào OUT/sources.txt.
- Ưu tiên chuyện người đọc nhận ra qua một hình, có chi tiết gây cười và cụm tiếng Anh dùng tự nhiên. Với drama, kiểm tra nguồn gốc và nguồn độc lập. Bỏ tin đồn, chuyện riêng tư, bi kịch, công kích cá nhân. Chưa đủ bằng chứng về độ hot thì gọi đúng là sự kiện. Thiếu tin đáng tin thì dùng một tình huống theo ngày và nói rõ lựa chọn.
- Đọc vài bài gần nhất để tránh lặp trò đùa và đáp án. Tạo một khoảnh khắc cụ thể cho Gà. Giọng tao/mày thân, tự trêu khi Gà lú. Bỏ câu kể tính cách, khẩu hiệu, tên kỳ thi và quảng cáo dài.

## Viết rồi vẽ

Tạo OUT/quiz.json UTF-8 theo cấu trúc này, thay toàn bộ dữ liệu cho ngày mới.

```json
{
  "date": "2026-12-26",
  "title": "Boxing Day",
  "headline": "Ủa, võ đài đâu?",
  "text": "The match kicks ___ at 10 p.m.",
  "options": {
    "A": "out",
    "B": "off",
    "C": "up",
    "D": "back"
  },
  "answer": "B",
  "explain": "“Kick off” là bắt đầu trận đấu. “The match kicks off at 10 p.m.” nghĩa là trận đấu bắt đầu lúc 10 giờ tối. Còn “kick out” là đuổi ra. Chưa đá mà đuổi ai vậy mày?"
}
```

Tự viết một câu điền từ ngắn, bốn lựa chọn khác nhau cùng kiểu, đúng một đáp án. Thử lần lượt cả bốn trong ngữ cảnh. Giải thích tiếng Việt sau khi chọn. Tách đáp án khỏi phần công khai. Dùng title ngắn và headline như lời Gà vừa thốt ra.

Xem assets/ga.webp. Dùng imagegen với ảnh này làm tham chiếu, vẽ mới minh họa dọc 2:3, Gà vàng bụng kem đội mũ tốt nghiệp tím tua vàng, nét nâu đậm. Thể hiện sự kiện bằng đạo cụ và phản ứng, giữ mặt và chi tiết chính trong khung. Không chữ, không logo bên thứ ba. Lưu OUT/art.png và prompt.txt.

Chạy Python có playwright và Chrome. Trên máy Orca có thể đặt PYTHONPATH tới thư mục toopeakclip trong TEMP nếu đã có playwright tại đó.

```
python SKILL/scripts/card.py OUT
node SKILL/scripts/room.mjs OUT
```

Xem preview.png, đối chiếu ngày, biểu cảm, dấu tiếng Việt, nét chữ, bốn đáp án. Nếu tràn, rút ngắn trước khi tạo phòng. Dùng post.png 1200×1200 cho bài.

## Phòng thật

Chỉ khi yêu cầu có tạo phòng thật hoặc chạy bài đầy đủ, dùng Node 22, dependencies dự án và GOOGLE_APPLICATION_CREDENTIALS trỏ tới tệp dịch vụ của dự án đã cấp quyền. Không in hoặc đóng gói khóa. Đọc docs/how-to/publishing.md. Giải độc lập rồi thay LETTER bằng chữ cái đã chọn.

```
node SKILL/scripts/room.mjs OUT --create LETTER
```

Script tạo thư viện và manifest riêng trong OUT/source, dùng bộ dựng của dự án, thêm ba tài liệu mới bằng batch create, không thêm vào days. API lưu chủ phòng khách có một lượt đúng. Dùng room.json cho những lần sau. Nếu mã đã tồn tại hoặc lệnh ngắt sau khi ghi, kiểm tra trạng thái và khôi phục link đã tạo trước khi làm tiếp. Không ghi đè, tạo phòng trùng hoặc dùng link trang chủ. Khi thiếu quyền, giao bản nháp và nêu rõ bước còn thiếu.

Mở link bằng Chrome khách ở 390×844, nhập tên, bấm Start, so câu và thứ tự A–D với ảnh. Dừng trước khi gửi đáp án. Nếu gặp lỗi CORS do bộ nhớ đệm, thử lại khi hết max-age. Nếu bị chặn, dùng trình duyệt Orca. Chỉ giao link chơi đã kiểm tra.

## Giao duyệt

Viết OUT/caption.txt gồm chuyện đang diễn ra, một câu đùa nối với ảnh và lời rủ vào phòng, link thật trên dòng riêng. Cho chủ page xem ảnh, caption, nguồn, link bấm được, đáp án và giải thích tách riêng. Không đăng Facebook, gửi cho người khác hoặc hẹn giờ khi chưa được duyệt cho bài này.
