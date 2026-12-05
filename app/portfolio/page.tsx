import Link from 'next/link'
import { Suspense } from 'react'
import { ArrowLeft, MapPin } from 'lucide-react'
import type { Metadata } from 'next'
import { Content, ResumeLink, SocialLinks } from '@/features/portfolio/Content'
import profile from '@/features/portfolio/profile.json'
import { sections, buildings } from '@/features/portfolio/places'
import { catalogue } from '@/features/github/server'
import Gallery from '@/features/github/Gallery'
export const metadata: Metadata = {
  title: 'Bhargav Thakar | Quick Portfolio',
  alternates: { canonical: '/portfolio' },
}
export const revalidate = 3600
async function PublicProjects() {
  const initial = await catalogue().catch(() => undefined)
  return <Gallery initial={initial} />
}
export default function Portfolio() {
  return (
    <main className="portfolio">
      <a className="skip" href="#projects">
        Skip to projects
      </a>
      <header className="folio-bar">
        <Link className="wordmark" href="/">
          Pixel Mohalla
        </Link>
        <Link href="/">
          <ArrowLeft size={16} /> Return to village
        </Link>
      </header>
      <div className="folio-shell">
        <aside>
          <nav aria-label="Portfolio sections">
            {sections.map((id) => (
              <a key={id} href={'#' + id}>
                {buildings[id][1]}
              </a>
            ))}
          </nav>
          <ResumeLink />
        </aside>
        <div className="folio-content">
          <section id="home" className="folio-intro">
            <img src="/assets/bhargav.png" width="76" height="76" alt="Bhargav’s GitHub avatar" />
            <h1>{profile.name}</h1>
            <h2>{profile.role}</h2>
            <p className="lead">{profile.intro}</p>
            <p className="place">
              <MapPin size={16} />
              {profile.location}
            </p>
            <SocialLinks />
          </section>
          {sections
            .filter((id) => id !== 'home')
            .map((id) => (
              <section key={id} id={id} className="folio-section">
                <h2>{buildings[id][1]}</h2>
                {id === 'projects' ? (
                  <Suspense fallback={<p>Loading public projects…</p>}>
                    <PublicProjects />
                  </Suspense>
                ) : (
                  <Content section={id} />
                )}
              </section>
            ))}
        </div>
      </div>
    </main>
  )
}
