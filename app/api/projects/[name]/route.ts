import { projectDetail, failure } from '@/features/github/server'
export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  try {
    return Response.json(await projectDetail((await params).name))
  } catch (error) {
    return failure(error)
  }
}
