-- Reword the About remote-work card. Only the original sentences are replaced,
-- so any text already edited in the admin stays as it is.
UPDATE `site_blocks` SET
  `zh_json` = replace(`zh_json`, '习惯异步文档驱动，关注海外远程 Fintech / AI-native / DevTools / B2B SaaS 机会', '习惯异步文档驱动的远程协作，长期关注 Fintech、AI 工具链与 B2B SaaS 的工程实践'),
  `en_json` = replace(`en_json`, 'Async and document-driven; interested in remote Fintech / AI-native / DevTools / B2B SaaS roles', 'Async and document-driven; interested in engineering practices across Fintech, AI tooling, and B2B SaaS')
WHERE `key` = 'about';
