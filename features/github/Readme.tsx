'use client'
import ReactMarkdown from 'react-markdown'
import rehypeRaw from 'rehype-raw'
import rehypeSanitize from 'rehype-sanitize'
import { type Detail, httpUrl } from './schemas'
import { owner } from './config'

export default function Readme({ detail, name }: { detail: Detail; name: string }) {
  const branch = detail.branch.split('/').map(encodeURIComponent).join('/')
  const folder = detail.path.split('/').slice(0, -1).map(encodeURIComponent).join('/')
  function resolve(value: string, image: boolean) {
    if (value.startsWith('#') && !image) return value
    const base = image
      ? 'https://raw.githubusercontent.com/' + owner + '/' + name + '/' + branch
      : 'https://github.com/' + owner + '/' + name + '/blob/' + branch
    try {
      return (
        httpUrl(
          new URL(value.replace(/^\/(?!\/)/, ''), base + '/' + (folder ? folder + '/' : '')).href,
        ) ?? ''
      )
    } catch {
      return ''
    }
  }
  return (
    <div className="readme">
      {detail.markdown ? (
        <ReactMarkdown
          rehypePlugins={[rehypeRaw, rehypeSanitize]}
          urlTransform={(value, key) => resolve(value, key === 'src')}
          components={{
            img: ({ src, alt }) =>
              typeof src === 'string' && src ? (
                <img src={src} alt={alt ?? ''} loading="lazy" referrerPolicy="no-referrer" />
              ) : null,
            a: ({ href, children }) => (
              <a href={href} target="_blank" rel="noopener noreferrer">
                {children}
              </a>
            ),
          }}
        >
          {detail.markdown}
        </ReactMarkdown>
      ) : (
        <p>This repository has no published README.</p>
      )}
    </div>
  )
}
