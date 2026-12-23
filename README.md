# Moon Day

Web theo dõi ngày đèn đỏ và chu kỳ kinh nguyệt. Đăng nhập bằng Google, dữ liệu lưu trên Firestore, mỗi tài khoản chỉ thấy dữ liệu của mình.

## Kết nối Firebase

1. Vào [Firebase Console](https://console.firebase.google.com) và tạo dự án mới. Có thể tắt Google Analytics.
2. **Authentication** > Sign-in method: bật **Google**.
3. **Firestore Database**: tạo cơ sở dữ liệu ở chế độ **production**. Vùng `asia-southeast1` (Singapore) gần Việt Nam.
4. Firestore > **Rules**: thay toàn bộ nội dung bằng file `firestore.rules` rồi bấm Publish. Thiếu bước này web sẽ báo chưa tải được dữ liệu.
5. **Project settings** > Your apps: thêm một ứng dụng **Web** và xem đoạn `firebaseConfig`.
6. Sao chép `.env.example` thành `.env.local` rồi điền bốn giá trị tương ứng.
7. Chạy `npm run dev` và mở `http://localhost:5173`.

Các giá trị trong `firebaseConfig` nằm công khai trong mọi web dùng Firebase. Thứ bảo vệ dữ liệu là `firestore.rules`.

## Đưa lên mạng (Firebase Hosting)

```powershell
npx firebase login
npx firebase use --add
npm run build
npx firebase deploy --only hosting,firestore:rules
```

Nếu dùng nơi khác như Vercel, thêm bốn biến môi trường ở đó và thêm tên miền vào Authentication > Settings > **Authorized domains**.

## Chạy thử không cần Firebase thật

Cần Java 11 trở lên. Mở hai cửa sổ lệnh, chạy `npm run emulators` ở một bên và `npm run dev:emu` ở bên kia. Dữ liệu giả lập mất khi tắt.

Nếu báo cổng 8080 đang bận, có thể emulator lần trước chưa tắt hẳn: kết thúc tiến trình `java.exe` đang chạy `cloud-firestore-emulator`.

## Kiểm tra

- `npm test`: phần tính chu kỳ.
- `npm run test:rules`: quy tắc bảo mật Firestore (tắt `npm run emulators` trước).
- `npm run build`: kiểm tra kiểu và đóng gói vào `dist`.

## Cách tính

- Độ dài chu kỳ là trung bình tối đa 6 chu kỳ gần nhất; khoảng cách ngoài 15–60 ngày bị bỏ qua vì thường do quên ghi.
- Kỳ tới = ngày đầu kỳ gần nhất + độ dài chu kỳ. Rụng trứng = kỳ tới − 14 ngày. Dễ thụ thai: từ 5 ngày trước đến 1 ngày sau rụng trứng.
- Chỉ là ước tính, không dùng để tránh thai hay thay tư vấn y tế.

## Để bản sau

Ghi triệu chứng, tâm trạng và lượng kinh.
