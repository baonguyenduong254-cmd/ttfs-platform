# Luồng vận hành AI cho The Two Faces Sky (TTFS)

Áp dụng cho mọi bản cập nhật của `baonguyenduong254-cmd/ttfs-platform`. Chủ dự án đã cho phép tự chọn và sử dụng bộ skill phù hợp theo nhu cầu từng task mà không cần duyệt lại từng bộ. Quyền này không tự cấp quyền phát hành production, mua dịch vụ hay sửa dữ liệu live.

## Bắt đầu một update

1. Đọc `AGENTS.md`, `README.md`, `ops/status.json`, `ops/handoff.json`, `docs/ARCHITECTURE.md` và `docs/DESIGN-BRIEF-V0.1.md`.
2. Đối chiếu `main` và PR đang mở để tránh hai task cùng sửa một vùng file.
3. Ghi rõ phạm vi và tiêu chí nghiệm thu quan sát được vào Issue: scene/hành vi nào thay đổi, nội dung/asset nào cần, bước kiểm chứng.

## Chọn skill theo việc

| Nhu cầu | Skill chính | Cách áp dụng |
| --- | --- | --- |
| Thiết kế giao diện & token CRT | `ttfs-web-design` | Giữ bảng màu CRT Static Gray, typo `Chakra Petch` + `IBM Plex Sans`, 390px mobile discipline |
| Thiết kế frontend bổ sung | `design-taste-frontend` | Chỉ đọc reference; không trộn lẫn aesthetic trái brief |
| UX/UI, responsive, a11y, polish | `impeccable` | Chỉ đọc reference liên quan; không tự chạy launcher/hook |
| React & performance (V0.2+) | `vercel-react-best-practices` | Áp dụng khi nâng cấp lên Vinext/React 19 |
| Audit interface | `web-design-guidelines` | Kiểm tra contrast, focus-visible, touch target `>= 44px` |
| Testing hành vi & UI | `webapp-testing` | Ưu tiên `node --test site/tests/*.test.mjs` và kiểm tra browser `1280` + `390` |
| Tra cứu & kiểm tra web | `ttfs-web-research` | API/web trước, browser subagent cho UI động |
| Tạo hình, emblem, trailer 30s | `ttfs-media-production` | Kiểm tra ảnh thực tế không chữ/watermark trước khi đưa vào `site/assets/` |
| Điều phối đa máy & đa agent | `ttfs-3role-workflow` | Orchestrator (`baonguyenduong254`) ↔ Workers (`leonardoravennax` / `Zed Student`) ↔ Supervisor (`Codex Business`) |
| Quản lý nhánh & PR GitHub | `ttfs-github-management` | Nhánh `task/*`, không force-push `main`, cập nhật `ops/` |

## Thực hiện & kiểm chứng

- Chạy `node --test site/tests/*.test.mjs` sau mọi thay đổi dữ liệu/logic.
- Kiểm tra giao diện ở cả desktop (`1280×800`) và mobile (`390×844`): không tràn ngang, đủ độ tương phản `>= 4.5:1`, 0 lỗi console, 0 ảnh hỏng.
- Luôn cập nhật `ops/status.json` và `ops/handoff.json` khi kết thúc phiên làm việc.
