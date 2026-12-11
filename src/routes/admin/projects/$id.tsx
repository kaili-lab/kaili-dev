import { createFileRoute, notFound } from '@tanstack/react-router'

import { loadAdminProject } from '#/features/admin-site.functions'
import { ProjectEditor } from '#/components/admin/site-pages'

export const Route = createFileRoute('/admin/projects/$id')({
  loader: async ({ params }) => {
    const project = await loadAdminProject({ data: params.id })
    if (!project) throw notFound()
    return project
  },
  component: AdminProject,
})

function AdminProject() {
  const project = Route.useLoaderData()
  return <ProjectEditor key={project.id} initial={project} />
}
