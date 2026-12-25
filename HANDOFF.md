# HANDOFF — YEP Racing (Axon Active)

File này để tiếp tục build game trên một máy khác (hoặc một phiên Claude Code mới).
Đọc file này trước, rồi đọc `README.md` (cách chạy, deploy, checklist ngày tiệc) và `docs/SPEC.md`.

- Repo: `https://github.com/sangtranaxonactive/Axon-Game`, nhánh `main`
- Bản hiện tại: **v22** (`VERSION` trong `server.js`)
- Bản sao lưu game HARD gốc: nhánh `backup/hard-v18`

---

## 1. Cài đặt trên máy mới

Cần Node.js 20 trở lên (đã chạy với 22) và git.

```bash
git clone https://github.com/sangtranaxonactive/Axon-Game.git
```

```bash
cd Axon-Game
```

```bash
npm install
```

```bash
npm start
```

Chờ dòng `YEP Racing: http://localhost:3000 ... build v22-...`, rồi mở `http://localhost:3000`.

- `npm start` tự đóng gói mã trình duyệt (`tools/build.js`, esbuild) rồi chạy `server.js`.
- `npm run dev` giống vậy nhưng bật `TEST_HOOKS=1` (cần cho các script test bằng trình duyệt; trên Windows `cmd` thì gõ `set TEST_HOOKS=1` rồi `npm start`).
- Mỗi lần khởi động, nếu `adminKey` / `hostCode` trong `config.json` còn là `change-me`, server sinh mã ngẫu nhiên và in ra cửa sổ lệnh.

Các trang:

| Địa chỉ | Dùng cho |
|---|---|
| `/` | Người chơi |
| `/live` | Viewer / bình luận viên (cần mã host) |
| `/screen` | Màn hình lớn: bảng xếp hạng + mã QR (`?url=<link công khai>`) |
| `/admin?key=<adminKey>` | Reset bảng xếp hạng, xuất CSV |
| `/editor?key=<adminKey>` | Vẽ đường đua, nạp bản scan GLB |

Đưa ra internet để thử (không ổn định, không dùng cho ngày tiệc):

```bash
cloudflared tunnel --url http://localhost:3000
```

Cho ngày tiệc: dùng máy chủ thật. `render.yaml` (Render → New → Blueprint) và `Dockerfile` đã có sẵn, **chưa chạy thử trên Render thật**. Chỉ chạy **một** instance (phòng đua nằm trong bộ nhớ). Vercel / Cloudflare Pages không chạy được vì game cần WebSocket sống liên tục.

---

## 2. Game là gì

Game đua kart 3D nhiều người chơi trên web cho Year End Party của Axon Active: 300–400 người mỗi chi nhánh, chơi trên điện thoại cầm ngang, phòng 8 xe, có đội, bảng xếp hạng, màn hình lớn, và trang riêng cho bình luận viên. Cảnh trong game là văn phòng Axon Active dựng lại bằng khối hình từ ảnh thật.

### Yêu cầu bắt buộc (đừng phá)

1. **Giao diện game bằng tiếng Anh.** Trao đổi với chủ dự án bằng tiếng Việt.
2. **Công bằng, chống hack** — người chơi toàn là developer:
   - Server là nguồn sự thật. Trình duyệt chỉ gửi nút bấm; server tự mô phỏng lại xe và tính thời gian.
   - Thư mục `src/` không bao giờ được phục vụ qua web; client chỉ nhận bản đã minify trong `public/dist/`.
   - Vật phẩm, hộp may mắn, hiệu ứng đều do server quyết định.
3. **Mobile first, cầm ngang**: nút to vừa ngón cái, giao diện không che đường, không có nút phanh.
4. **Màu nhấn là xanh nước biển.** Văn phòng chủ yếu màu xanh, có nét xéo và chữ Λ lớn, **không có tường xám**.
5. **Cảnh mọi map là văn phòng Axon Active** (theme `company`), chỉ khác đường chạy. Không làm cảnh khác.
6. **Không có mặt đường nhựa hay rào**: xe chạy trên sàn văn phòng, đường đua là hai vạch vàng.
7. **Lái trái/phải không bao giờ được đảo chiều**, camera đuổi theo **không nghiêng, không rung** trong cua.
8. Nhân vật và màu xe chỉ là ngoại hình, **không ảnh hưởng tốc độ**.
9. **Easy không được hút xe vào giữa đường** (xem mục 4).

---

## 3. Kiến trúc

Một tiến trình Node duy nhất.

| File | Vai trò |
|---|---|
| `server.js` | HTTP tĩnh + WebSocket (`ws`), phòng đua, mô phỏng lại xe, vật phẩm, bảng xếp hạng (`data/leaderboard.json`), kênh viewer, API admin |
| `config.json` | Tên sự kiện, đội, danh sách `maps`, `roomSize`, `adminKey`, `hostCode`, `boxRespawnMs`… |
| `src/physics.js` | **Vật lý tất định dùng chung** cho client (dự đoán) và server (phán quyết) |
| `src/track-core.js` | Dựng đường từ file map (spline, lối tắt, vạch chậm, vị trí hộp) |
| `src/netcar.js` | `Predictor`: dự đoán phía client, tua lại khi server gửi hiệu ứng |
| `src/main.js` | Client game (sảnh, HUD, đua, camera, âm thanh) |
| `src/live.js` | Trang viewer / bình luận viên |
| `src/screen.js` | Màn hình lớn |
| `src/company.js` | Dựng cảnh văn phòng Axon (màu lấy mẫu từ ảnh thật) |
| `src/world.js`, `src/stage.js` | Trời, ánh sáng, vạch, đổi map theo phòng |
| `src/car.js`, `src/looks.js`, `src/items-view.js`, `src/audio.js` | Xe + 8 nhân vật, bảng màu, hộp/chuối, âm thanh tổng hợp |
| `public/` | HTML, CSS (`public/css/game.css`), map (`public/maps/*.json`), bundle (`public/dist/`, tự sinh) |
| `tools/` | Build và các bài test (mục 6) |

### Quy tắc khi sửa `src/physics.js`

Client và server phải ra **cùng một kết quả đến từng bit**, nếu không thời gian sẽ lệch và người chơi bị báo desync.

- Chỉ dùng bước thời gian cố định 1/60 giây. Không `Date`, `performance`, `Math.random`.
- Không dùng `Math.sin/cos/atan2/exp/pow/hypot`; dùng `dsin`/`dcos` có sẵn và `+ - * / sqrt`.
- Mọi tham số theo map (ví dụ `assist`) phải đi qua `buildTrack()` trong `track-core.js` để hai phía cùng thấy.
- Sau khi sửa, **bắt buộc** chạy `tools/loadtest.js` và kiểm `timeMismatches=0`.

### Giao thức (rút gọn)

- Client → server: `hello`, `quick {level}`, `create {level}`, `join {code}`, `level {level}` (chủ phòng), `map` (chủ phòng, đổi map trong cấp độ), `go`, `leave`, `i {r, k, b[]}` (nút bấm theo tick), `use` (dùng vật phẩm), `net {low}`, `p` (đo trễ).
- Server → client: `welcome`, `room`, `start {laps, grid, race, boxes}`, `s` (vị trí xe khác, 12 Hz; 6 Hz cho mạng yếu), `ev {r, k, c}` (hiệu ứng áp vào tick `k`), `item`, `box`, `ban`, `fin`, `end`, `board`, `err`.
- Viewer: `watch {code}`, `rooms`, `spec {room}`; chỉ nhận, không gửi được lệnh lái.

---

## 4. Ba cấp độ

Cấp độ là thuộc tính của **file map** (`"level"`: `easy` | `medium` | mặc định `hard`), cùng với `"laps"` và `"assist"`.

| | EASY | MEDIUM | HARD |
|---|---|---|---|
| Map (`config.maps`) | `easy-tour` — HQ Easy | `medium-tour` — HQ Mixer | `company`, `company2`, `company3` |
| Vòng × độ dài | 1 × 1269 m | 2 × 1269 m | 2 × 1500–1850 m |
| Hỗ trợ ở vạch vàng | Có (`assist: 2.4`) | Không | Không |
| Hộp may mắn | Không | Vỏ chuối ×2, nam châm, nitro | Thêm bom (20%) |
| Vạch chậm, lối tắt | Không | Không | Có |
| Bot chạy mất | ~36 giây | ~74 giây | 90–110 giây |

- Sảnh có công tắc EASY | MEDIUM | HARD; "Race now" chỉ ghép người cùng cấp độ. Trong phòng riêng, chủ phòng chọn cấp độ ngay trong phòng chờ.
- Mỗi map có bảng xếp hạng riêng.
- **Easy = "edge guard", không phải lái tự động**: ở giữa đường xe đi đúng theo tay lái. Chỉ khi xe ra ngoài 55% nửa bề rộng và đang hướng ra ngoài mới được nắn song song với vạch; chạm vạch thì trượt dọc theo vạch gần như không mất tốc độ. Chủ dự án đã chê bản "hút vào giữa đường" là quá dễ — đừng làm lại kiểu đó.
- **Mốc bắt buộc của Easy**: người không biết lái vẫn về đích trong 1 phút. Kiểm bằng `node tools/slowdriver.mjs easy-tour` (hiện chậm nhất 46,3 giây).

### Luật chơi khác (đang có)

- Drift tích nitro (tối đa 2 bình); bấm NITRO đúng nhịp lúc GO hoặc ngay sau drift được cú phóng nhỏ ~15% (nút nháy báo).
- Lối tắt hẹp ở cua chữ U, lọt vào được phóng 15% (mỗi 8 giây một lần).
- Vạch chậm màu đỏ (giống ô tăng tốc, không có chữ): chậm 2 giây.
- Hộp may mắn màu cam: ai chạm trước được trước, 3 giây sau mọc lại; mỗi hàng ngẫu nhiên 1 hộp giữa hoặc 2 hộp hai bên, không bao giờ 3.
- Vỏ chuối: ai đạp trúng (kể cả người thả, sau 0,5 giây) xoay 2 giây. Bom: hất lên, lộn 2 vòng, ~2 giây. Nam châm: làm chậm xe phía trước ~3 giây.
- Màn hình đầu: chọn **PLAYER** hoặc **VIEWER · HOST** (viewer vào `/live`, cần mã host).

---

## 5. Thêm hoặc sửa map

File `public/maps/<id>.json`, rồi thêm `<id>` vào `"maps"` trong `config.json`.

```json
{
  "name": "HQ Something",
  "theme": "company",
  "level": "medium",
  "laps": 2,
  "width": 16,
  "points": [[x, z], ...],
  "boostPads": [0.05, 0.5],
  "shortcuts": [[from, to, width]],
  "slowZones": [[fraction, lateral]],
  "itemBoxes": [[fraction, lateral]],
  "road": { "visible": false },
  "barriers": false
}
```

- `points` là đường khép kín (Catmull-Rom); các vị trí khác tính bằng phần của vòng (0–1) và độ lệch ngang (m).
- Chép các khóa `sky`, `sun`, `ambient`, `road`, `barriers`, `model` từ `company.json` để giữ cảnh văn phòng.
- Sau khi sửa:

```bash
node tools/checkmap.mjs <id>
```

Phải báo bán kính cua nhỏ nhất `OK` và không có đoạn chồng nhau. `node tools/suggest-shortcuts.mjs <id>` gợi ý vị trí lối tắt.

- **Đổi độ dài một map đã có kỷ lục thì đổi luôn `id`** (kỷ lục cũ sẽ không ai phá được). Đây là lý do có `easy-tour` thay cho `easy`.

---

## 6. Kiểm thử — chạy sau mỗi thay đổi

Mở server ở một cửa sổ (`npm run dev`), chạy test ở cửa sổ khác.

| Lệnh | Kết quả phải đạt |
|---|---|
| `node tools/cheattest.js` | `ALL PASS` |
| `node tools/loadtest.js 90 ws://localhost:3000 200` | `dropped=0`, `timeMismatches=0`, `tooLateToRewind=0` |
| `node tools/slowdriver.mjs easy-tour` | `OK: everyone home within a minute`; dòng `lane` gần 5.0 m |
| `node tools/uiaudit.js` | `ALL SCREENS OK` (cần `TEST_HOOKS=1`, Playwright + Chromium) |
| `node tools/roomtest.js` | PASS (phòng riêng, hai ván liên tiếp) |
| `node tools/checkmap.mjs <id>` | Sau khi sửa map |

Kết quả gần nhất (v22): chống gian lận qua hết; 90 bot trên ba cấp độ không rớt, thời gian khớp server ở mọi ván; giao diện qua trên 3 cỡ điện thoại giả lập. Bài tải lớn nhất từng chạy: 450 người, CPU server ~10% một nhân.

Khi sửa xong:

1. Tăng `VERSION` trong `server.js` (số bản hiện ở góc dưới trái màn hình, để biết điện thoại đang chạy bản nào).
2. Chạy lại các bài test trên.
3. Commit và push lên `main`.

---

## 7. Chưa kiểm chứng / rủi ro đã biết

- **Chưa thử trên iPhone / Safari thật**: toàn màn hình (iPhone phải "Add to Home Screen", Safari không cho nút toàn màn hình), bố cục HUD, độ mượt.
- **Âm thanh và nhạc chưa ai nghe kiểm** trong lúc phát triển (nhạc trap tổng hợp bằng WebAudio). Có thể thay bằng file: chép vào `public/music/` và đặt `"music": "/music/ten-file.mp3"` trong `config.json` (đường này chưa thử với file thật).
- **Chưa deploy lên máy chủ thật**; `render.yaml` chưa chạy thử. Đường hầm Cloudflare miễn phí đã hỏng hai lần.
- **Repo đang Public** — nên chuyển sang Private vì người chơi là developer.
- Không có đăng nhập: một người có thể chơi dưới nhiều tên; bot lái bằng input hợp lệ không chặn được. Khuyến nghị trao giải bằng vòng chung kết trực tiếp.
- Rớt mạng giữa ván thì mất ván đó (chưa có nối lại ván đang đua).
- Đồ vật văn phòng được rải tự động quanh đường, không đúng vị trí thật. Muốn giống thật cần bản scan LiDAR (Scaniverse/Polycam → GLB → `/editor`); đường ống này mới thử với phòng mẫu tự tạo.
- Chưa chạy thử với npm 12.

## 8. Việc còn mở (chờ chủ dự án quyết)

- Giải top 1 tính trên map / cấp độ nào (hiện có 5 bảng xếp hạng).
- Có giữ mã host cho trang Viewer hay mở cho mọi người.
- Chọn nơi host cho ngày tiệc (Render hay hạ tầng nội bộ).
- Tùy chọn chưa làm: nút "Low graphics", nối lại ván sau khi rớt mạng, vạch vàng thẳng/vuông góc như văn phòng thật, beat nhạc thu sẵn.

---

## 9. Gợi ý câu mở đầu cho phiên Claude Code mới

> Đọc `HANDOFF.md`, `README.md` và `docs/SPEC.md` trong repo này. Đây là game đua xe cho YEP của Axon Active, đang ở bản v22. Chạy `npm install`, `npm run dev`, rồi chạy các bài test ở mục 6 của HANDOFF để xác nhận mọi thứ còn xanh trước khi sửa. Sau đó làm việc sau: …
