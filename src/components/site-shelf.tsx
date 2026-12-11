import { useState } from 'react'

import type { Language } from '#/features/routing'
import { shelfBooks, spineLook, type SiteBook } from '#/features/site-content'

const text = {
  zh: {
    hint: '点击任意书脊查看读后短评',
    reading: '案头在读',
    finished: '已读归档',
    next: '下一本 →',
    spines: '最近读的书',
  },
  en: {
    hint: 'Click any book spine to read notes',
    reading: 'Currently Reading',
    finished: 'Finished',
    next: 'Next book →',
    spines: 'Recent books',
  },
}

const pad = (value: number) => String(value).padStart(2, '0')

/** D-190 homepage shelf: up to eight spines and a reader for the chosen one. */
export function SiteShelf({
  books,
  language,
}: {
  books: SiteBook[]
  language: Language
}) {
  const t = text[language]
  const shelf = shelfBooks(books)
  const [selected, setSelected] = useState(0)
  const active = shelf[selected] ?? shelf[0]
  if (!active) return null
  return (
    <div className="site-shelf">
      <div className="site-spines-stage">
        <p className="site-shelf-hint">{t.hint}</p>
        <div className="site-spines-row" role="group" aria-label={t.spines}>
          {shelf.map((book, index) => {
            const look = spineLook(book.title, index)
            return (
              <button
                key={`${book.title}:${book.author}`}
                type="button"
                className="site-spine"
                aria-pressed={index === selected}
                title={book.title}
                style={{
                  height: look.height,
                  width: look.width,
                  background: `var(--spine-${look.color})`,
                  color: `var(--spine-${look.color}-t)`,
                }}
                onClick={() => setSelected(index)}
              >
                {book.reading ? <span className="site-spine-ribbon" /> : null}
                <span className="site-spine-title">{book.title}</span>
                <span className="site-spine-yr">
                  {book.reading ? 'NOW' : (book.finished?.slice(0, 4) ?? '')}
                </span>
              </button>
            )
          })}
        </div>
        <div className="site-shelf-plank" />
      </div>
      <div className="site-spine-reader" aria-live="polite">
        <div>
          <div className="site-reader-tag">
            {active.reading
              ? `${t.reading} · ${active.status}`
              : `${t.finished}${active.finished ? ` · ${active.finished.replace('-', '.')}` : ''}`}
          </div>
          <div className="site-reader-title">{active.title}</div>
          <div className="site-reader-author">{active.author}</div>
          {active.note ? (
            <p className="site-reader-note">{active.note}</p>
          ) : null}
        </div>
        <div className="site-reader-foot">
          <span>
            {pad(selected + 1)} / {pad(shelf.length)}
          </span>
          {shelf.length > 1 ? (
            <button
              type="button"
              className="site-link-btn"
              onClick={() => setSelected((selected + 1) % shelf.length)}
            >
              {t.next}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  )
}
