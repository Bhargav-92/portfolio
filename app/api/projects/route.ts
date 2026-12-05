import { catalogue, failure } from '@/features/github/server'
export async function GET() {
  try {
    return Response.json(await catalogue())
  } catch (error) {
    return failure(error)
  }
}
