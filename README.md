# webgl-shader

Shader WebGL và vật thể 3D chạy thích ứng theo cấu hình thiết bị.

## Stack

- TypeScript + VueJS
- ThreeJS
- WebAssembly
- GLSL ES 3.0
- Canvas
- WebGL 2.0, bản WebGL mới nhất được trình duyệt hỗ trợ rộng rãi

## Tương thích

- Ưu tiên WebGL 2.0; nếu thiết bị hoặc trình duyệt không có WebGL 2.0 thì tự chuyển sang Canvas 2D.
- Chất lượng tự động theo thời gian khung hình: máy yếu giảm độ phân giải nội bộ và số vòng shader, máy mạnh tăng dần.
- Giới hạn theo `MAX_VIEWPORT_DIMS`, `MAX_TEXTURE_SIZE`, tỉ lệ điểm ảnh màn hình và cấu hình máy.
- Tạm dừng khi tab bị ẩn và chạy chậm hơn khi hệ điều hành bật giảm chuyển động.

## Chạy local

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```
