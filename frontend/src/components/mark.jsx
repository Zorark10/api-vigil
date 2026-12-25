export function Mark() {
  return <svg width="34" height="32" viewBox="0 0 34 32" fill="none" aria-hidden="true" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
    <path stroke="var(--accent)" d="M2 24 11 5l10 22L32 5"/>
    <path stroke="currentColor" d="M3 17h9l3 6 5-13 3 7h8"/>
  </svg>
}

export function Brand() {
  return <a className="wordmark" href="#/"><Mark /><span>Api<strong>Vigil</strong></span></a>
}

export function Icon({ name }) {
  const paths = {
    Monitors: 'M2 12h5l3-8 4 16 3-8h5',
    Incidents: 'M12 3 1.8 20h20.4L12 3Zm0 6v4m0 3v.3',
    Notifications: 'M5 10a7 7 0 0 1 14 0v4l2 3H3l2-3zM10 20q2 2 4 0',
    Refresh: 'M20 10a8 8 0 1 0-.6 6M20 4v6h-6',
    Add: 'M12 4v16M4 12h16',
    Arrow: 'M4 12h16m-6-6 6 6-6 6',
  }
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d={paths[name]} /></svg>
}

export function AccountLayout({ title, description, children }) {
  return (
    <main className="account">
      <div className="identity">
        <Brand />
        <svg className="trace" viewBox="0 0 600 350" fill="none" aria-hidden="true">
          {Array.from({ length: 35 }, (_, i) => (
            <path key={i} stroke="var(--accent)" opacity={0.24 + i / 50}
              transform={`translate(0 ${i * 4})`}
              d={`M0 108H80Q105 108 123 ${86+i}T170 108H194L${238+i} ${174-i}L${299+i} 6L${360+i} 202L422 ${64+i}L466 108H600`} />
          ))}
        </svg>
        <p>API monitoring & incident tracking</p>
      </div>
      <section className="account-body" aria-label={title}>
        <header><h1>{title}</h1><p>{description}</p></header>
        {children}
      </section>
    </main>
  )
}
