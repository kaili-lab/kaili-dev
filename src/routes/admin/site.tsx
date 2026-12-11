import { createFileRoute } from '@tanstack/react-router'

import { loadAdminSiteText } from '#/features/admin-site.functions'
import { SiteTextPage } from '#/components/admin/site-pages'

// D-195: axioms and About, both languages, saved together and live.
export const Route = createFileRoute('/admin/site')({
  loader: () => loadAdminSiteText(),
  component: AdminSiteText,
})

function AdminSiteText() {
  return <SiteTextPage initial={Route.useLoaderData()} />
}
