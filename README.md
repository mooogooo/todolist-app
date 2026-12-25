# SkillTree

个人技能看板。将收件箱中的技能拖入八个分类，支持编辑、删除、主题切换和多端同步。使用 React、Vite、Tailwind CSS 和 Supabase。

## 本地运行

使用 Node.js 22.12+ 或 24。首次运行执行 `npm ci`。已有 .env 时保留它，否则复制 .env.example 为 .env，填写项目 URL 和前端匿名密钥。不要填写 service_role 或数据库密码。

先按下面说明配置数据库，再运行 `npm run dev`。用已确认的 Supabase Auth 邮箱和密码登录。浏览器首次启动时会清除旧版 skilltree_user 缓存。

- `npm run lint` 检查代码
- `npm run build` 生成 dist 网站
- `npm run preview` 预览构建结果

## 数据库

只选择与项目匹配的一条路径。脚本需在 Supabase SQL Editor 中作为完整事务执行。不要把真实账号映射写进仓库。

- 空项目使用 supabase/schema.sql，然后在 Authentication 中添加并验证邮箱账号。
- 旧项目的 supabase/migrate.sql 是一次性迁移模板，仅适用于已核对的三条旧策略、fk_user 外键和一个旧账号的 41 条记录。请在控制台临时副本中替换 OLD_USERNAME 与 VERIFIED_EMAIL，先把最后的 commit 改为 rollback 做演练。已迁移的库不要重复执行。

脚本在同库受限的 skilltree_backup 中保留 todos 原始记录、策略、授权快照，逐行检查除归属之外的字段。这些快照不能代替异地灾备。迁移后旧版不能读写 todos。回退需要先保存新增改动，再还原归属、外键及经过审核的权限。不要直接恢复旧版公开策略。

共享的 public.users 保持原样，历史明文凭据和过宽的旧访问策略需在排查其他应用依赖后单独处理。新版使用 Supabase Auth，不读取旧密码。

## 找回密码

在 Supabase 的 Authentication → URL Configuration → Redirect URLs 中加入 `https://todolist.chch.games/`。本地测试时按需加入实际开发地址（如 `http://localhost:5173/`）。共享项目请保留原有 Site URL 和其他应用的地址。邮件模板应使用 Supabase 的 `{{ .ConfirmationURL }}` 链接。

在登录页选择「忘记密码？」，填写登录邮箱后打开最新邮件中的链接。设置至少 8 位的新密码并确认。重置会话只在当前页面内存中保留，刷新或关闭后需要重新申请。密码属于共享的 Supabase Auth 账号，使用同一账号的其他应用也需要用新密码登录。不要把完整重置链接发送给他人。
