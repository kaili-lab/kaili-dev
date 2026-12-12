DELETE FROM media_references;
DELETE FROM media_objects;
DELETE FROM article_ideas;
DELETE FROM article_languages;
DELETE FROM articles;
DELETE FROM site_projects;
DELETE FROM site_blocks;
DELETE FROM taxonomy_entries;
DELETE FROM ideas;

INSERT INTO taxonomy_entries (kind, slug, zh, en) VALUES
  ('categories', 'engineering', '工程', 'Engineering'),
  ('categories', 'ai', 'AI', 'AI'),
  ('tags', 'typescript', 'TypeScript', 'TypeScript'),
  ('tags', 'cloudflare', 'Cloudflare', 'Cloudflare');

-- D-195: projects and site text; the same rows as drizzle/0011 + 0012 and
-- src/server/data/site-seed.json (tests/site-seed.test.mjs).
INSERT INTO site_projects (id, position, kind, url, repository, zh_json, en_json, updated_at) VALUES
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

INSERT INTO site_blocks (key, zh_json, en_json, updated_at) VALUES
  ('axioms',
   '[{"text":"AI 写代码越快，测试越应该锁死外部黑盒契约，而不是私有辅助函数。","note":"在真实 AI 加速的代码库里给脆弱测试瘦身时的切身体会。"},{"text":"永远不要只靠应用内存里的状态判断去保护资金；让存储层行锁和幂等键去拒绝重复请求。","note":"来自支付、预订与退款链路在高并发重试下的实战教训。"},{"text":"深模块胜过碎片化封装——用极简接口藏住真实复杂度的设计最耐时间考验。","note":"第二遍重读《A Philosophy of Software Design》时最有共鸣的一条。"},{"text":"小步、每一步都能跑通，是重构线上系统唯一可持续的方式。","note":"Martin Fowler《Refactoring》成了我搭建 AI 开发工作流的底子。"}]',
   '[{"text":"The faster AI writes code, the more tests should lock external black-box contracts instead of private helpers.","note":"Learned while slimming down brittle unit tests in a fast-moving AI codebase."},{"text":"Never rely solely on in-memory checks to guard money; let storage-level row locks and idempotency keys reject duplicates.","note":"Hard-won lesson across payment, booking, and refund retries."},{"text":"Deep modules beat fragmented wrappers—simple interfaces hiding real complexity age best.","note":"Top takeaway on my second pass of A Philosophy of Software Design."},{"text":"Small steps where every step stays green is the only sustainable way to refactor live systems.","note":"Martin Fowler’s Refactoring became the backbone of my AI coding workflow."}]', '2026-12-11T00:00:00.000Z'),
  ('about',
   '{"title":"关于我","lead":"我是 Kai Li，一名写了 7 年后端与全栈代码的软件工程师，目前以远程方式工作。这里是我安放工程笔记、小工具与读书记录的地方。","paragraphs":["过去几年我的主力工作围绕高可靠业务链路展开——预订、支付、退款与状态一致性。技术栈上从早年的 Java 一路用到如今的 Node.js / TypeScript、Python 与 React。我更在意系统在真实并发和失败重试下能不能守住底线，而不是追逐花哨框架。","这两年也在把 AI 编程工具深度揉进日常工作流里：用黑盒特征测试护航重构、给 AI 生成的代码加一层轻量本地审计，让团队跑得快的同时不留下难以维护的暗债。"],"cards":[{"label":"核心技术栈","value":"Java · Node.js / TypeScript · Python · React · PostgreSQL"},{"label":"工程偏好","value":"显式状态机、存储边界幂等约束、深模块与克制的 AI 工程化"},{"label":"远程协作","value":"习惯异步文档驱动的远程协作，长期关注 Fintech、AI 工具链与 B2B SaaS 的工程实践"}]}',
   '{"title":"About","lead":"I’m Kai Li, a software engineer with seven years of backend and full-stack work, currently working remotely. This is where I keep engineering notes, small tools, and reading records.","paragraphs":["Most of my recent work has been on high-reliability business flows—booking, payments, refunds, and state consistency. My stack has moved from Java to Node.js / TypeScript, Python, and React. I care more about whether a system holds its ground under real concurrency and retries than about chasing new frameworks.","Lately I’ve been folding AI coding tools deep into everyday work: black-box characterization tests to guard refactors, and a light local audit over AI-generated code, so a team can move fast without piling up hidden debt."],"cards":[{"label":"Core stack","value":"Java · Node.js / TypeScript · Python · React · PostgreSQL"},{"label":"Engineering taste","value":"Explicit state machines, idempotency at storage boundaries, deep modules, restrained AI engineering"},{"label":"Remote work","value":"Async and document-driven; interested in engineering practices across Fintech, AI tooling, and B2B SaaS"}]}', '2026-12-11T00:00:00.000Z');


INSERT INTO articles (id, slug, category, tags_json, project_id, idea_ids_json, saved_at, last_language) VALUES
  ('boundary-example', 'boundary-example', 'engineering', '["typescript"]', 'kaili-v2', '[]', '2026-10-01T00:00:00.000Z', NULL),
  ('zh-only-example', 'zh-only-example', 'engineering', '["typescript"]', 'kaili-v2', '[]', '2026-10-01T00:00:00.000Z', NULL),
  ('en-only-example', 'en-only-example', 'engineering', '["typescript"]', NULL, '[]', '2026-10-01T00:00:00.000Z', NULL),
  ('private-example', 'private-example', 'engineering', '[]', NULL, '[]', '2026-10-01T00:00:00.000Z', NULL);

INSERT INTO article_languages (
  article_id, language,
  draft_title, draft_summary, draft_body, draft_images_json,
  published_title, published_summary, published_body, published_images_json,
  published_at, published_updated_at, published_category, published_tags_json,
  published_project_id
) VALUES
  (
    'boundary-example', 'zh',
    '未发布中文标题不得出现', '未发布中文摘要不得出现', '未发布中文修改不得出现', '[]',
    '把边界写清楚', '所有权、边界和事务结束的位置，决定了服务是否容易理解。',
    '段落使用正文宋体。这里是一篇中文公开文章。\n\n## 让边界清楚\n\n边界不是额外的文档，而是让每次改变都有清晰归属的约定。\n\n### 从输入开始\n\n先确认输入由谁负责校验，再让内部逻辑只处理可信的数据。\n\n## 事务在哪里结束\n\n一次操作应该在一个可观察的结果处结束，避免把隐式工作留给调用方。\n\n### 用小例子验证\n\n| 层次 | 责任 |\n| --- | --- |\n| 输入 | 校验并归一化 |\n| 服务 | 执行并返回结果 |\n\n```typescript\nexport function finish(value: string): string {\n  return value.trim()\n}\n```\n\n![边界示意图](/images/say-right.png)', '[]',
    '2026-09-02T00:00:00.000Z', '2026-09-02T00:00:00.000Z', 'engineering', '["typescript"]', 'kaili-v2'
  ),
  (
    'boundary-example', 'en',
    'Unpublished English title must not appear', '未发布英文摘要不得出现', 'Unpublished English edit must not appear', '[]',
    'Make boundaries visible', 'Ownership, boundaries, and where the transaction ends make a service understandable.',
    'This is the published English article.\n\n## Make the boundary visible\n\nA boundary is a small agreement about ownership, not another document to maintain.\n\n### Start with the input\n\nValidate at the edge so the inner operation can work with trusted data.\n\n## Where the transaction ends\n\nAn operation should end at an observable result instead of leaving implicit work to its caller.\n\n### Verify with a small example\n\n| Layer | Responsibility |\n| --- | --- |\n| Input | Validate and normalize |\n| Service | Execute and return |\n\n```typescript\nexport function finish(value: string): string {\n  return value.trim()\n}\n```\n\n![Boundary diagram](/images/say-right.png)', '[]',
    '2026-09-02T00:00:00.000Z', '2026-09-02T00:00:00.000Z', 'engineering', '["typescript"]', 'kaili-v2'
  ),
  (
    'zh-only-example', 'zh',
    '只有中文的文章', '这篇文章还没有英文版本。',
    '这篇文章只有中文公开版本。\n\n## 只有中文\n\n语言版本彼此独立发布，读者只会看到当前语言真正可用的内容。\n\n### 保持版本隔离\n\n草稿和未发布版本不会进入公开页面。\n\n## 继续写下去\n\n稳定的结构比一次性写完更重要。\n\n### 每次只推进一步\n\n小步修改更容易回看，也更容易在发现边界时及时停下。', '[]',
    '只有中文的文章', '这篇文章还没有英文版本。',
    '这篇文章只有中文公开版本。\n\n## 只有中文\n\n语言版本彼此独立发布，读者只会看到当前语言真正可用的内容。\n\n### 保持版本隔离\n\n草稿和未发布版本不会进入公开页面。\n\n## 继续写下去\n\n稳定的结构比一次性写完更重要。\n\n### 每次只推进一步\n\n小步修改更容易回看，也更容易在发现边界时及时停下。', '[]',
    '2026-08-01T00:00:00.000Z', '2026-08-01T00:00:00.000Z', 'engineering', '["typescript"]', 'kaili-v2'
  ),
  (
    'en-only-example', 'en',
    'An English-only article', 'This article is currently available in English only.',
    'This article has only an English published version.\n\n## English only for now\n\nEach language is published independently so a reader sees only what is ready.\n\n### Keep versions isolated\n\nDraft text must never cross the public boundary.\n\n## Continue deliberately\n\nA stable structure matters more than finishing everything at once.\n\n### Move one step at a time\n\nSmall changes are easier to review and safer to reverse.', '[]',
    'An English-only article', 'This article is currently available in English only.',
    'This article has only an English published version.\n\n## English only for now\n\nEach language is published independently so a reader sees only what is ready.\n\n### Keep versions isolated\n\nDraft text must never cross the public boundary.\n\n## Continue deliberately\n\nA stable structure matters more than finishing everything at once.\n\n### Move one step at a time\n\nSmall changes are easier to review and safer to reverse.', '[]',
    '2026-07-01T00:00:00.000Z', '2026-07-01T00:00:00.000Z', 'engineering', '["typescript"]', NULL
  );

INSERT INTO ideas (id, text, created_at, updated_at) VALUES
  ('idea-boundaries', '边界的本质是归属：谁改、谁负责。也许可以写成一篇关于服务边界的文章。', '2026-09-01T08:00:00.000Z', '2026-09-01T08:00:00.000Z');
