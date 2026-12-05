export const owner = 'Bhargav-92'
export const excludedRepositories = ['portfolio', 'bhargav-92']
export function eligible(name: string, topics: string[]) {
  return (
    !excludedRepositories.includes(name.toLowerCase()) &&
    !/(^|[-_.])portfolio(s)?($|[-_.])/i.test(name) &&
    !topics.some((topic) =>
      ['personal-portfolio', 'developer-portfolio', 'portfolio-website'].includes(topic),
    )
  )
}
