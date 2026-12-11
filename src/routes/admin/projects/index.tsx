import { createFileRoute } from '@tanstack/react-router'

import { listAdminProjects } from '#/features/admin-site.functions'
import { ProjectsPage } from '#/components/admin/site-pages'

// D-195: the order here is the order on the public site.
export const Route = createFileRoute('/admin/projects/')({
  loader: () => listAdminProjects(),
  component: AdminProjects,
})

function AdminProjects() {
  return <ProjectsPage rows={Route.useLoaderData()} />
}
