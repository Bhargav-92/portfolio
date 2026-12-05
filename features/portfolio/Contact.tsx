'use client'
import { useState } from 'react'
import { Send } from 'lucide-react'
import profile from './profile.json'
export default function Contact() {
  const [draft, setDraft] = useState('')
  return (
    <>
      <p>
        {profile.availability} Write to <a href={'mailto:' + profile.email}>{profile.email}</a>.
      </p>
      <form
        className="letter"
        onSubmit={(e) => {
          e.preventDefault()
          const fields = new FormData(e.currentTarget)
          const uri =
            'mailto:' +
            profile.email +
            '?subject=' +
            encodeURIComponent('Portfolio enquiry from ' + fields.get('name')) +
            '&body=' +
            encodeURIComponent(
              String(fields.get('message')) +
                '\n\n' +
                fields.get('name') +
                '\n' +
                fields.get('email'),
            )
          setDraft(uri)
          window.location.href = uri
        }}
      >
        <label>
          Your name
          <input name="name" maxLength={100} required autoComplete="name" />
        </label>
        <label>
          Email address
          <input type="email" name="email" required autoComplete="email" />
        </label>
        <label>
          Message
          <textarea name="message" rows={4} maxLength={3000} required />
        </label>
        <button className="primary" type="submit">
          <Send size={16} /> Open email draft
        </button>
        <small>Review and send your message in your email app.</small>
        {draft && (
          <p role="status">
            Your draft is ready. <a href={draft}>Open it again</a> or use the email address above.
          </p>
        )}
      </form>
    </>
  )
}
