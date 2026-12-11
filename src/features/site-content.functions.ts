import { createServerFn } from '@tanstack/react-start'
import { requireLanguage } from '#/features/routing'
import { projectForLanguage, type SiteContent } from '#/features/site-content'
import { runtimeDatabase } from '#/server/data/db'
import { publishedPosts } from '#/server/data/posts'
import { getSiteText, listProjects } from '#/server/data/site'
import siteContent from '#/server/data/site-content.json'

/**
 * Books and the homepage copy come from the content file; projects, axioms
 * and About are edited in the admin and read live (D-195).
 */
export const loadSiteContent = createServerFn({ method: 'GET' })
  .validator(requireLanguage)
  .handler(async ({ data }): Promise<SiteContent> => {
    const database = await runtimeDatabase()
    const [projects, text, posts] = await Promise.all([
      listProjects(database),
      getSiteText(database),
      publishedPosts(database),
    ])
    return {
      ...siteContent[data],
      projects: projects.map((project) =>
        projectForLanguage(project, data, posts),
      ),
      axioms: text.axioms[data],
      about: text.about[data],
    }
  })
