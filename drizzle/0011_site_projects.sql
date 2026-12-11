-- D-195: projects and site text (axioms, About) move from the content file
-- into tables the admin edits; articles gain an owning project, which is
-- shared metadata and is snapshotted on publish like the category.
CREATE TABLE `site_projects` (
  `id` text PRIMARY KEY NOT NULL,
  `position` integer NOT NULL,
  `kind` text NOT NULL CHECK (`kind` IN ('software', 'hardware')),
  `url` text NOT NULL DEFAULT '',
  `repository` text NOT NULL DEFAULT '',
  `zh_json` text NOT NULL,
  `en_json` text NOT NULL,
  `updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `site_blocks` (
  `key` text PRIMARY KEY NOT NULL CHECK (`key` IN ('axioms', 'about')),
  `zh_json` text NOT NULL,
  `en_json` text NOT NULL,
  `updated_at` text NOT NULL
);
--> statement-breakpoint
ALTER TABLE `articles` ADD COLUMN `project_id` text REFERENCES `site_projects`(`id`);
--> statement-breakpoint
ALTER TABLE `article_languages` ADD COLUMN `published_project_id` text REFERENCES `site_projects`(`id`);
--> statement-breakpoint
INSERT INTO `site_projects` (`id`, `position`, `kind`, `url`, `repository`, `zh_json`, `en_json`, `updated_at`) VALUES
  ('local-agent', 1, 'software', '', '',
   '{"name":"本地代码审计 Agent","status":"进行中","why":"放在项目目录里的轻量工具，发布前自动扫描 AI 生成代码中的并发竞态、状态机缺口与 Webhook 幂等漏洞。","introduction":""}',
   '{"name":"Scoped Local Coding Agent","status":"Active","why":"Lightweight local tool auditing AI-generated codebases for race conditions, state gaps, and webhook idempotency pre-release.","introduction":""}', '2026-12-11T00:00:00.000Z'),
  ('say-right', 2, 'software', 'https://say-right.kaili.dev', 'https://github.com/kaili-lab/say-right',
   '{"name":"Say Right","status":"在维护","why":"我自己要练英语：从一句中文想法出发，练出地道的英文表达。","introduction":"先用中文写下想说的话，再自己试着用英文说，最后对照更自然的说法。错过的表达会按间隔重复排进复习，练的是自己真正想说的句子，而不是课本上的。"}',
   '{"name":"Say Right","status":"Maintained","why":"I needed to practise English: start from a thought in Chinese, end up with natural English.","introduction":"Write what you want to say in Chinese, try saying it in English yourself, then compare with a more natural version. The phrases you missed come back on a spaced-repetition schedule, so you practise sentences you actually want to say, not textbook ones."}', '2026-12-11T00:00:00.000Z'),
  ('home-task', 3, 'software', 'https://task.kaili.dev', 'https://github.com/kaili-lab/home-task',
   '{"name":"Home Task","status":"在维护","why":"家里人总忘事，说一句话就能建好带时间的任务。","introduction":"家里人不愿意填表单，所以入口只有一个输入框。一句「周六上午带猫打疫苗」会被拆成日期、时段和提醒；拆不准的交给模型，再让人确认一次。"}',
   '{"name":"Home Task","status":"Maintained","why":"My family kept forgetting things. Say one sentence, get a task with a time attached.","introduction":"My family won''t fill in forms, so there is only one input box. “Take the cat for her jab on Saturday morning” becomes a date, a time slot and a reminder; whatever the rules can''t parse goes to a model, and a person confirms it once."}', '2026-12-11T00:00:00.000Z'),
  ('gt1030-pc', 4, 'hardware', '', '',
   '{"name":"旧电脑低预算显卡升级","status":"折腾记录","why":"在电源与机箱受限的旧主机上加装 GT 1030 GDDR5，完整记录功耗、散热取舍与实际帧率表现。","introduction":""}',
   '{"name":"Old PC Low-Budget GPU Upgrade","status":"Build","why":"Dropping a GT 1030 GDDR5 into a power-constrained legacy rig with wattage and FPS measurements.","introduction":""}', '2026-12-11T00:00:00.000Z'),
  ('vocab-master', 5, 'software', 'https://vocab.kaili.dev', 'https://github.com/kaili-lab/vocab-master',
   '{"name":"Vocab Master","status":"已停更","why":"读英文时只学自己不认识的那几个词。","introduction":"贴进一段英文，标出自己不认识的词，只把这些词放进复习。核心的排程后来并进了 Say Right，这个项目就停在这里了。"}',
   '{"name":"Vocab Master","status":"Archived","why":"Read in English and learn only the words you don''t know yet.","introduction":"Paste in some English, mark the words you don''t know, and only those go into review. The scheduling core later moved into Say Right, so this one stops here."}', '2026-12-11T00:00:00.000Z'),
  ('kaili-v2', 6, 'software', '', '',
   '{"name":"个人站 v2 多主题引擎","status":"迭代中","why":"用同一套语义化骨架驱动抹茶陶土、瑞士包豪斯与复古像素 OS 三套完全不同的视觉语言。","introduction":""}',
   '{"name":"Multi-Theme Site Engine v2","status":"Iterating","why":"One semantic HTML skeleton powering Moss & Clay, Swiss Bauhaus, and Retro OS themes.","introduction":""}', '2026-12-11T00:00:00.000Z');
--> statement-breakpoint
INSERT INTO `site_blocks` (`key`, `zh_json`, `en_json`, `updated_at`) VALUES
  ('axioms',
   '[{"text":"AI 写代码越快，测试越应该锁死外部黑盒契约，而不是私有辅助函数。","note":"在真实 AI 加速的代码库里给脆弱测试瘦身时的切身体会。"},{"text":"永远不要只靠应用内存里的状态判断去保护资金；让存储层行锁和幂等键去拒绝重复请求。","note":"来自支付、预订与退款链路在高并发重试下的实战教训。"},{"text":"深模块胜过碎片化封装——用极简接口藏住真实复杂度的设计最耐时间考验。","note":"第二遍重读《A Philosophy of Software Design》时最有共鸣的一条。"},{"text":"小步、每一步都能跑通，是重构线上系统唯一可持续的方式。","note":"Martin Fowler《Refactoring》成了我搭建 AI 开发工作流的底子。"}]',
   '[{"text":"The faster AI writes code, the more tests should lock external black-box contracts instead of private helpers.","note":"Learned while slimming down brittle unit tests in a fast-moving AI codebase."},{"text":"Never rely solely on in-memory checks to guard money; let storage-level row locks and idempotency keys reject duplicates.","note":"Hard-won lesson across payment, booking, and refund retries."},{"text":"Deep modules beat fragmented wrappers—simple interfaces hiding real complexity age best.","note":"Top takeaway on my second pass of A Philosophy of Software Design."},{"text":"Small steps where every step stays green is the only sustainable way to refactor live systems.","note":"Martin Fowler’s Refactoring became the backbone of my AI coding workflow."}]', '2026-12-11T00:00:00.000Z'),
  ('about',
   '{"title":"关于我","lead":"我是 Kai Li，一名写了 7 年后端与全栈代码的软件工程师，目前以远程方式工作。这里是我安放工程笔记、小工具与读书记录的地方。","paragraphs":["过去几年我的主力工作围绕高可靠业务链路展开——预订、支付、退款与状态一致性。技术栈上从早年的 Java 一路用到如今的 Node.js / TypeScript、Python 与 React。我更在意系统在真实并发和失败重试下能不能守住底线，而不是追逐花哨框架。","这两年也在把 AI 编程工具深度揉进日常工作流里：用黑盒特征测试护航重构、给 AI 生成的代码加一层轻量本地审计，让团队跑得快的同时不留下难以维护的暗债。"],"cards":[{"label":"核心技术栈","value":"Java · Node.js / TypeScript · Python · React · PostgreSQL"},{"label":"工程偏好","value":"显式状态机、存储边界幂等约束、深模块与克制的 AI 工程化"},{"label":"远程协作","value":"习惯异步文档驱动，关注海外远程 Fintech / AI-native / DevTools / B2B SaaS 机会"}]}',
   '{"title":"About","lead":"I’m Kai Li, a software engineer with seven years of backend and full-stack work, currently working remotely. This is where I keep engineering notes, small tools, and reading records.","paragraphs":["Most of my recent work has been on high-reliability business flows—booking, payments, refunds, and state consistency. My stack has moved from Java to Node.js / TypeScript, Python, and React. I care more about whether a system holds its ground under real concurrency and retries than about chasing new frameworks.","Lately I’ve been folding AI coding tools deep into everyday work: black-box characterization tests to guard refactors, and a light local audit over AI-generated code, so a team can move fast without piling up hidden debt."],"cards":[{"label":"Core stack","value":"Java · Node.js / TypeScript · Python · React · PostgreSQL"},{"label":"Engineering taste","value":"Explicit state machines, idempotency at storage boundaries, deep modules, restrained AI engineering"},{"label":"Remote work","value":"Async and document-driven; interested in remote Fintech / AI-native / DevTools / B2B SaaS roles"}]}', '2026-12-11T00:00:00.000Z');
