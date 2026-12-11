export type Language = 'zh' | 'en'

export type PublishedVersion = {
  title: string
  summary: string
  body: string
  publishedAt: string
  /** ISO time of the last publish of this language (sitemap lastmod). */
  updatedAt: string
  /** Category and tags as recorded when this language was published. */
  category: string
  tags: string[]
  /** D-195: owning project recorded at publish, if any. */
  project?: string
}

export type PublicPost = {
  slug: string
  zh?: PublishedVersion
  en?: PublishedVersion
}
