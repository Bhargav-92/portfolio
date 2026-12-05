import { Download, MapPin, ArrowUpRight } from 'lucide-react'
import profile from './profile.json'
import type { Section } from './places'
import Contact from './Contact'
import Gallery from '../github/Gallery'
export function ResumeLink() {
  return (
    <a className="primary" href="/bhargav-thakar-resume.pdf" download>
      <Download size={16} /> Download résumé
    </a>
  )
}
export function SocialLinks() {
  return (
    <div className="socials">
      {Object.entries(profile.social).map(([key, url]) => (
        <a key={key} href={url}>
          {{ github: 'GitHub', linkedin: 'LinkedIn', twitter: 'X / Twitter' }[key]}{' '}
          <ArrowUpRight size={14} />
        </a>
      ))}
    </div>
  )
}
export function Content({ section }: { section: Section }) {
  switch (section) {
    case 'home':
      return (
        <>
          <div className="identity">
            <img width="72" height="72" src="/assets/bhargav.png" alt="Bhargav’s GitHub avatar" />
            <div>
              <h3>{profile.name}</h3>
              <p>{profile.role}</p>
            </div>
          </div>
          <p className="lead">{profile.intro}</p>
          <p className="place">
            <MapPin size={16} />
            {profile.location}
          </p>
          <p>{profile.availability}</p>
          <SocialLinks />
        </>
      )
    case 'about':
      return (
        <>
          <p className="lead">{profile.bio}</p>
          <h3>Education</h3>
          <ol className="timeline">
            {profile.education.map(([date, title, school]) => (
              <li key={date}>
                <small>{date}</small>
                <h4>{title}</h4>
                <p>{school}</p>
              </li>
            ))}
          </ol>
          <h3>Away from the keyboard</h3>
          <p>{profile.interests.join(' · ')}</p>
          <h3>Languages</h3>
          <p>{profile.languages.join(' · ')}</p>
          <blockquote>{profile.philosophy}</blockquote>
        </>
      )
    case 'skills':
      return (
        <div className="skill-groups">
          {Object.entries(profile.skills).map(([group, items]) => (
            <section key={group}>
              <h3>{group}</h3>
              <div className="tags">
                {items.map((s) => (
                  <span key={s}>{s}</span>
                ))}
              </div>
            </section>
          ))}
        </div>
      )
    case 'experience':
      return (
        <>
          <ol className="timeline">
            {profile.jobs.map((job) => (
              <li key={job.company}>
                <small>{job.period}</small>
                <h3>{job.role}</h3>
                <b>{job.company}</b>
                <ul>
                  {job.tasks.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
          <h3>Achievements</h3>
          <ul>
            {profile.achievements.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
          <ResumeLink />
        </>
      )
    case 'contact':
      return <Contact />
    case 'projects':
      return <Gallery />
  }
}
