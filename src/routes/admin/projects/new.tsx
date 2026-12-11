import { createFileRoute } from '@tanstack/react-router'

import { ProjectEditor } from '#/components/admin/site-pages'

export const Route = createFileRoute('/admin/projects/new')({
  component: () => <ProjectEditor initial={null} />,
})
