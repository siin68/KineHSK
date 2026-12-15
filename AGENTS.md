<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->

## KineHSK

- Theo yêu cầu trực tiếp của chủ dự án, giữ thay đổi trong working tree. Không tự commit hoặc push.
- Đọc docs/PLAN.md, docs/TASKS.md, docs/ARCHITECTURE.md, docs/DATA_SOURCES.md và quyết định trong docs/adr trước khi sửa. Đặc tả 80 trang trong docs, ưu tiên yêu cầu trực tiếp của chủ dự án, tiếp đến kỹ thuật V3, nghiệp vụ V2 và phụ lục V1.
- Giao diện tiếng Việt, Quan thoại giản thể. Bắt đầu từ phát âm hoặc bỏ qua sau đánh giá. Tách chuẩn HSK, giao tiếp, văn phòng, nhà máy. Chỉ dạy ngôn ngữ. Không xây MES, không tự mua API, triển khai production hoặc xóa dữ liệu.
- Dùng pnpm theo packageManager, Node theo engines, App Router và TypeScript strict. Kiểm tra engines, peer, giấy phép trước khi thêm package, pin lockfile. Đọc hướng dẫn Next cài trong repo. Không để khóa, đáp án hoặc dữ liệu cá nhân trong cache chung hay client bundle.
- Server Component và API v1 gọi cùng service. Parse Zod, kiểm tra role, chủ sở hữu, phiên bản và requestId ở server. Dùng PostgreSQL, migration và seed lặp an toàn. Chỉ dùng DB riêng cho test.
- Mỗi đợt ghi bằng chứng lint, typecheck, unit, integration, E2E, build, ảnh và giới hạn vào docs. Không đánh dấu đạt nếu thiếu kiểm thử. Không tạo điểm, học liệu, nhãn duyệt hoặc số liệu giả. Báo nguồn, giấy phép, revision, người kiểm tra và độ phủ.
