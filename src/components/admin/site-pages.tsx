import { useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate, useRouter } from '@tanstack/react-router'

import {
  moveAdminProject,
  removeAdminProject,
  saveAdminProject,
  saveAdminSiteText,
  type listAdminProjects,
} from '#/features/admin-site.functions'
import type {
  ProjectKind,
  ProjectRecord,
  SiteText,
} from '#/features/site-content'
import { ConfirmDialog, useLeaveGuard } from '#/components/admin/dialogs'
import { ListLayout } from '#/components/admin/list-page'

// D-195 / design.md §10.8: projects and site text. Saving is live.

type Language = 'zh' | 'en'
type Message = { ok: boolean; text: string } | null

const languages: Language[] = ['zh', 'en']
const languageName = { zh: '中文', en: 'English' }
const kindName: Record<ProjectKind, string> = {
  software: '软件',
  hardware: '硬件',
}
const SAVED = '已保存，网站已更新'
const FAILED = '保存失败，请刷新后重试'

function Feedback({ message }: { message: Message }) {
  if (!message) return null
  return (
    <p
      role={message.ok ? 'status' : 'alert'}
      className={message.ok ? 'ad-feedback ad-ok' : 'ad-feedback ad-error'}
    >
      {message.text}
    </p>
  )
}

function FieldError({ text }: { text?: string }) {
  return text ? <small className="ad-field-error">{text}</small> : null
}

const host = (url: string) => {
  try {
    return new URL(url).host
  } catch {
    return url
  }
}

// ---- project list -----------------------------------------------------------

type ProjectRow = Awaited<ReturnType<typeof listAdminProjects>>[number]

export function ProjectsPage({ rows }: { rows: ProjectRow[] }) {
  const router = useRouter()
  const [deleting, setDeleting] = useState<ProjectRow | null>(null)
  const [message, setMessage] = useState<Message>(null)

  async function move(row: ProjectRow, direction: 'up' | 'down') {
    try {
      await moveAdminProject({ data: { id: row.id, direction } })
      setMessage({ ok: true, text: SAVED })
    } catch {
      setMessage({ ok: false, text: FAILED })
    }
    await router.invalidate()
  }

  async function remove(row: ProjectRow) {
    setDeleting(null)
    try {
      const result = await removeAdminProject({ data: row.id })
      setMessage(
        result.ok
          ? { ok: true, text: '已删除，网站已更新' }
          : {
              ok: false,
              // Snapshots count too (D-195): clearing the editing value is
              // not enough until that language is published again.
              text: `有 ${result.references} 篇文章关联这个作品（含已发布、已撤下的版本），不能删除。先在文章里把所属作品改为「无」并重新发布对应语言；只剩已撤下版本的文章，需要重新发布或删除文章`,
            },
      )
    } catch {
      setMessage({ ok: false, text: '无法确认删除结果，请刷新查看当前状态' })
    }
    await router.invalidate()
  }

  return (
    <ListLayout
      head={
        <>
          <div className="ad-page-head">
            <h1>作品</h1>
            <span className="ad-count">{rows.length} 个</span>
            <span className="ad-toolbar-gap" />
            <Link to="/admin/projects/new" className="ui-button ad-primary">
              新建作品
            </Link>
          </div>
          <Feedback message={message} />
        </>
      }
      footer={null}
    >
      <table className="ad-table">
        <thead>
          <tr>
            <th scope="col">顺序</th>
            <th scope="col">名称</th>
            <th scope="col">类型</th>
            <th scope="col">状态</th>
            <th scope="col">网址</th>
            <th scope="col">关联文章</th>
            <th scope="col">操作</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={7} className="ad-table-empty">
                还没有作品。
              </td>
            </tr>
          ) : (
            rows.map((row, index) => (
              <tr key={row.id}>
                <td data-label="顺序">
                  <div className="ad-cell-actions">
                    {index > 0 ? (
                      <button
                        type="button"
                        className="ad-link-button"
                        aria-label={`上移「${row.zh.name}」`}
                        onClick={() => void move(row, 'up')}
                      >
                        上移
                      </button>
                    ) : null}
                    {index < rows.length - 1 ? (
                      <button
                        type="button"
                        className="ad-link-button"
                        aria-label={`下移「${row.zh.name}」`}
                        onClick={() => void move(row, 'down')}
                      >
                        下移
                      </button>
                    ) : null}
                  </div>
                </td>
                <td className="ad-cell-title" data-label="名称">
                  {row.zh.name}
                </td>
                <td data-label="类型">{kindName[row.kind]}</td>
                <td data-label="状态">{row.zh.status}</td>
                <td data-label="网址">
                  {row.url ? (
                    host(row.url)
                  ) : (
                    <span className="ad-muted">未填</span>
                  )}
                </td>
                <td data-label="关联文章">{row.references}</td>
                <td data-label="操作">
                  <div className="ad-cell-actions">
                    <Link
                      to="/admin/projects/$id"
                      params={{ id: row.id }}
                      className="ad-cell-link"
                      aria-label={`编辑「${row.zh.name}」`}
                    >
                      编辑
                    </Link>
                    <button
                      type="button"
                      className="ad-link-button ad-danger-text"
                      aria-label={`删除「${row.zh.name}」`}
                      onClick={() => setDeleting(row)}
                    >
                      删除
                    </button>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      <ConfirmDialog
        open={deleting !== null}
        title={`删除「${deleting?.zh.name ?? ''}」？`}
        description="删除后网站上不再显示这个作品，不能恢复。"
        confirm="删除"
        onConfirm={() => deleting && void remove(deleting)}
        onCancel={() => setDeleting(null)}
      />
    </ListLayout>
  )
}

// ---- project editor ---------------------------------------------------------

const emptyProject = (): ProjectRecord => ({
  id: '',
  kind: 'software',
  url: '',
  repository: '',
  zh: { name: '', status: '', why: '', introduction: '' },
  en: { name: '', status: '', why: '', introduction: '' },
})

const projectErrorText: Record<string, [field: string, text: string]> = {
  'id-format': [
    'id',
    '编号只能用小写字母、数字和连字符（1–80 个字符，不以连字符开头或结尾）',
  ],
  'id-taken': ['id', '已有同编号的作品'],
  url: ['url', '网址要以 https:// 开头，或者留空'],
  repository: ['repository', '源代码地址要以 https:// 开头，或者留空'],
  'zh.name': ['zh.name', '请填写中文名称'],
  'en.name': ['en.name', '请填写英文名称'],
  'zh.why': ['zh.why', '请填写中文一句话'],
  'en.why': ['en.why', '请填写英文一句话'],
  'not-found': ['form', '作品已被删除，请返回作品列表'],
}

export function ProjectEditor({ initial }: { initial: ProjectRecord | null }) {
  const navigate = useNavigate()
  const isNew = initial === null
  const [saved, setSaved] = useState(() => initial ?? emptyProject())
  const [project, setProject] = useState(saved)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [message, setMessage] = useState<Message>(null)
  const leaving = useRef(false)
  const dirty = JSON.stringify(project) !== JSON.stringify(saved)
  const leaveDialog = useLeaveGuard(dirty, { leaving })

  const setText = (
    language: Language,
    field: keyof ProjectRecord['zh'],
    value: string,
  ) =>
    setProject({
      ...project,
      [language]: { ...project[language], [field]: value },
    })

  async function save() {
    setMessage(null)
    try {
      const result = await saveAdminProject({ data: { isNew, project } })
      if (!result.ok) {
        const shown = result.errors.map(
          (error) => projectErrorText[error] ?? ['form', FAILED],
        )
        setErrors(Object.fromEntries(shown))
        setMessage({
          ok: false,
          text: shown.map(([, text]) => text).join('；'),
        })
        return
      }
      setErrors({})
      setSaved(result.project)
      setProject(result.project)
      setMessage({ ok: true, text: SAVED })
      if (isNew) {
        leaving.current = true
        await navigate({
          to: '/admin/projects/$id',
          params: { id: result.project.id },
        })
      }
    } catch {
      setMessage({ ok: false, text: FAILED })
    }
  }

  const textField = (
    language: Language,
    field: keyof ProjectRecord['zh'],
    label: string,
    multiline = false,
  ) => {
    const id = `field-${language}-${field}`
    const error = errors[`${language}.${field}`]
    return (
      <label className="ad-field">
        <span>{label}</span>
        {multiline ? (
          <textarea
            id={id}
            className="ui-input"
            rows={4}
            value={project[language][field]}
            onChange={(event) => setText(language, field, event.target.value)}
          />
        ) : (
          <input
            id={id}
            className="ui-input"
            value={project[language][field]}
            onChange={(event) => setText(language, field, event.target.value)}
            aria-invalid={Boolean(error)}
          />
        )}
        <FieldError text={error} />
      </label>
    )
  }

  return (
    <section className="ad-editor">
      <div className="ad-toolbar">
        <Link to="/admin/projects" className="ad-back">
          ← 作品
        </Link>
        <span className="ad-toolbar-title">
          {project.zh.name || (isNew ? '新建作品' : project.id)}
        </span>
        {dirty ? <span className="ad-dirty ad-muted">未保存</span> : null}
        <Feedback message={message} />
        <span className="ad-toolbar-gap" />
        <button
          type="button"
          className="ui-button ad-primary"
          onClick={() => void save()}
        >
          保存
        </button>
      </div>
      <div className="ad-page ad-site-form">
        <label className="ad-field">
          <span>编号（必填，建好后不能改）</span>
          <input
            id="field-id"
            className="ui-input"
            value={project.id}
            readOnly={!isNew}
            onChange={(event) =>
              setProject({ ...project, id: event.target.value })
            }
            aria-invalid={Boolean(errors.id)}
          />
          <small className="ad-muted">
            小写字母、数字和连字符；文章靠它关联作品
          </small>
          <FieldError text={errors.id} />
        </label>
        <label className="ad-field">
          <span>类型</span>
          <select
            className="ui-input"
            value={project.kind}
            onChange={(event) =>
              setProject({
                ...project,
                kind:
                  event.target.value === 'hardware' ? 'hardware' : 'software',
              })
            }
          >
            <option value="software">软件</option>
            <option value="hardware">硬件</option>
          </select>
        </label>
        <div className="ad-split">
          <label className="ad-field">
            <span>网址（可空）</span>
            <input
              id="field-url"
              className="ui-input"
              value={project.url}
              placeholder="https://"
              onChange={(event) =>
                setProject({ ...project, url: event.target.value })
              }
              aria-invalid={Boolean(errors.url)}
            />
            <FieldError text={errors.url} />
          </label>
          <label className="ad-field">
            <span>源代码地址（可空）</span>
            <input
              id="field-repository"
              className="ui-input"
              value={project.repository}
              placeholder="https://"
              onChange={(event) =>
                setProject({ ...project, repository: event.target.value })
              }
              aria-invalid={Boolean(errors.repository)}
            />
            <FieldError text={errors.repository} />
          </label>
        </div>
        <div className="ad-split">
          {languages.map((language) => (
            <fieldset key={language} className="ad-panel">
              <legend>{languageName[language]}</legend>
              {textField(language, 'name', '名称（必填）')}
              {textField(language, 'why', '一句话（必填）')}
              {textField(language, 'status', '状态（可空，如「在维护」）')}
              {textField(language, 'introduction', '介绍（可空）', true)}
            </fieldset>
          ))}
        </div>
      </div>
      {leaveDialog}
    </section>
  )
}

// ---- site text --------------------------------------------------------------

type Pair<T> = Record<Language, T>
type TextForm = {
  axioms: Array<Pair<{ text: string; note: string }>>
  about: Pair<{ title: string; lead: string; body: string }>
  cards: Array<Pair<{ label: string; value: string }>>
}

function toForm(value: SiteText): TextForm {
  const count = (left: unknown[], right: unknown[]) =>
    Array.from({ length: Math.max(left.length, right.length) })
  const axiom = (language: Language, index: number) =>
    value.axioms[language][index] ?? { text: '', note: '' }
  const card = (language: Language, index: number) =>
    value.about[language].cards[index] ?? { label: '', value: '' }
  const about = (language: Language) => ({
    title: value.about[language].title,
    lead: value.about[language].lead,
    body: value.about[language].paragraphs.join('\n\n'),
  })
  return {
    axioms: count(value.axioms.zh, value.axioms.en).map((_, index) => ({
      zh: axiom('zh', index),
      en: axiom('en', index),
    })),
    about: { zh: about('zh'), en: about('en') },
    cards: count(value.about.zh.cards, value.about.en.cards).map(
      (_, index) => ({ zh: card('zh', index), en: card('en', index) }),
    ),
  }
}

function fromForm(form: TextForm): SiteText {
  const about = (language: Language) => ({
    title: form.about[language].title,
    lead: form.about[language].lead,
    // A blank line starts a new paragraph.
    paragraphs: form.about[language].body.split(/\n\s*\n/),
    cards: form.cards.map((card) => card[language]),
  })
  return {
    axioms: {
      zh: form.axioms.map((axiom) => axiom.zh),
      en: form.axioms.map((axiom) => axiom.en),
    },
    about: { zh: about('zh'), en: about('en') },
  }
}

const siteErrorText = (key: string) => {
  if (key === 'axioms') return '至少保留一条信条'
  if (key === 'shape') return '中英文条数不一致，请刷新后重试'
  const language = key.endsWith('.zh') || key.includes('.zh.') ? '中文' : '英文'
  if (key.startsWith('axioms.')) return `请填写${language}信条`
  if (key.endsWith('.title')) return `请填写${language}标题`
  if (key.endsWith('.lead')) return `请填写${language}开头一段`
  return `请填写${language}标签和内容`
}

function move<T>(list: T[], index: number, offset: number) {
  const next = [...list]
  const [item] = next.splice(index, 1)
  next.splice(index + offset, 0, item!)
  return next
}

function ItemHead({
  title,
  index,
  total,
  minimum,
  onMove,
  onRemove,
}: {
  title: string
  index: number
  total: number
  minimum: number
  onMove: (offset: number) => void
  onRemove: () => void
}) {
  return (
    <div className="ad-site-item-head">
      <strong>{title}</strong>
      <span className="ad-toolbar-gap" />
      {index > 0 ? (
        <button
          type="button"
          className="ad-link-button"
          aria-label={`上移${title}`}
          onClick={() => onMove(-1)}
        >
          上移
        </button>
      ) : null}
      {index < total - 1 ? (
        <button
          type="button"
          className="ad-link-button"
          aria-label={`下移${title}`}
          onClick={() => onMove(1)}
        >
          下移
        </button>
      ) : null}
      <button
        type="button"
        className="ad-link-button ad-danger-text"
        aria-label={`删除${title}`}
        disabled={total <= minimum}
        onClick={onRemove}
      >
        删除
      </button>
    </div>
  )
}

export function SiteTextPage({ initial }: { initial: SiteText }) {
  const [saved, setSaved] = useState(() => toForm(initial))
  const [form, setForm] = useState(saved)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [message, setMessage] = useState<Message>(null)
  const dirty = JSON.stringify(form) !== JSON.stringify(saved)
  const leaveDialog = useLeaveGuard(dirty)

  async function save() {
    setMessage(null)
    try {
      const result = await saveAdminSiteText({ data: fromForm(form) })
      if (!result.ok) {
        setErrors(
          Object.fromEntries(
            result.errors.map((key) => [key, siteErrorText(key)]),
          ),
        )
        setMessage({ ok: false, text: '有必填项没填，见下方红字' })
        return
      }
      const next = toForm(result.text)
      setErrors({})
      setSaved(next)
      setForm(next)
      setMessage({ ok: true, text: SAVED })
    } catch {
      setMessage({ ok: false, text: FAILED })
    }
  }

  const input = (
    label: string,
    value: string,
    onChange: (value: string) => void,
    error?: string,
    rows?: number,
  ): ReactNode => (
    <label className="ad-field">
      <span>{label}</span>
      {rows ? (
        <textarea
          className="ui-input"
          rows={rows}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={Boolean(error)}
        />
      ) : (
        <input
          className="ui-input"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={Boolean(error)}
        />
      )}
      <FieldError text={error} />
    </label>
  )

  return (
    <section className="ad-page ad-site-form">
      <div className="ad-page-head">
        <h1>站点文字{dirty ? ' •' : ''}</h1>
        <Feedback message={message} />
        <span className="ad-toolbar-gap" />
        <button
          type="button"
          className="ui-button ad-primary"
          onClick={() => void save()}
        >
          保存
        </button>
      </div>

      <fieldset className="ad-panel">
        <legend>工程信条（首页按顺序轮换）</legend>
        <FieldError text={errors.axioms ?? errors.shape} />
        {form.axioms.map((axiom, index) => (
          <div key={index} className="ad-site-item">
            <ItemHead
              title={`第 ${index + 1} 条信条`}
              index={index}
              total={form.axioms.length}
              minimum={1}
              onMove={(offset) =>
                setForm({ ...form, axioms: move(form.axioms, index, offset) })
              }
              onRemove={() =>
                setForm({
                  ...form,
                  axioms: form.axioms.filter((_, item) => item !== index),
                })
              }
            />
            <div className="ad-split">
              {languages.map((language) => {
                const update = (patch: Partial<typeof axiom.zh>) =>
                  setForm({
                    ...form,
                    axioms: form.axioms.map((item, position) =>
                      position === index
                        ? {
                            ...item,
                            [language]: { ...item[language], ...patch },
                          }
                        : item,
                    ),
                  })
                return (
                  <div key={language} className="ad-site-column">
                    {input(
                      `${languageName[language]}信条（必填）`,
                      axiom[language].text,
                      (value) => update({ text: value }),
                      errors[`axioms.${index}.${language}`],
                      2,
                    )}
                    {input(
                      `${languageName[language]}出处说明（可空）`,
                      axiom[language].note,
                      (value) => update({ note: value }),
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        ))}
        <div className="ad-buttons">
          <button
            type="button"
            className="ui-button"
            onClick={() =>
              setForm({
                ...form,
                axioms: [
                  ...form.axioms,
                  { zh: { text: '', note: '' }, en: { text: '', note: '' } },
                ],
              })
            }
          >
            添加一条
          </button>
        </div>
      </fieldset>

      <fieldset className="ad-panel">
        <legend>About</legend>
        <div className="ad-split">
          {languages.map((language) => {
            const about = form.about[language]
            const update = (patch: Partial<typeof about>) =>
              setForm({
                ...form,
                about: { ...form.about, [language]: { ...about, ...patch } },
              })
            return (
              <div key={language} className="ad-site-column">
                {input(
                  `${languageName[language]}标题（必填）`,
                  about.title,
                  (value) => update({ title: value }),
                  errors[`about.${language}.title`],
                )}
                {input(
                  `${languageName[language]}开头一段（必填）`,
                  about.lead,
                  (value) => update({ lead: value }),
                  errors[`about.${language}.lead`],
                  3,
                )}
                {input(
                  `${languageName[language]}正文（空一行分段，可空）`,
                  about.body,
                  (value) => update({ body: value }),
                  undefined,
                  8,
                )}
              </div>
            )
          })}
        </div>
        {form.cards.map((card, index) => (
          <div key={index} className="ad-site-item">
            <ItemHead
              title={`第 ${index + 1} 张信息卡`}
              index={index}
              total={form.cards.length}
              minimum={0}
              onMove={(offset) =>
                setForm({ ...form, cards: move(form.cards, index, offset) })
              }
              onRemove={() =>
                setForm({
                  ...form,
                  cards: form.cards.filter((_, item) => item !== index),
                })
              }
            />
            <div className="ad-split">
              {languages.map((language) => {
                const update = (patch: Partial<typeof card.zh>) =>
                  setForm({
                    ...form,
                    cards: form.cards.map((item, position) =>
                      position === index
                        ? {
                            ...item,
                            [language]: { ...item[language], ...patch },
                          }
                        : item,
                    ),
                  })
                const error = errors[`about.cards.${index}.${language}`]
                return (
                  <div key={language} className="ad-site-column">
                    {input(
                      `${languageName[language]}标签（必填）`,
                      card[language].label,
                      (value) => update({ label: value }),
                    )}
                    {input(
                      `${languageName[language]}内容（必填）`,
                      card[language].value,
                      (value) => update({ value }),
                      error,
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        ))}
        <div className="ad-buttons">
          <button
            type="button"
            className="ui-button"
            onClick={() =>
              setForm({
                ...form,
                cards: [
                  ...form.cards,
                  {
                    zh: { label: '', value: '' },
                    en: { label: '', value: '' },
                  },
                ],
              })
            }
          >
            添加信息卡
          </button>
        </div>
      </fieldset>
      {leaveDialog}
    </section>
  )
}
