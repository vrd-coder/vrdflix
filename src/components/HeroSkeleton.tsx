export default function HeroSkeleton() {
  return (
    <div style={{ position: 'relative', height: '90vh', minHeight: 580, background: 'var(--bg2)', overflow: 'hidden' }}>
      <div className="shimmer" style={{ position: 'absolute', inset: 0 }} />
      <div style={{
        position: 'absolute', bottom: 0, left: 0,
        padding: 'clamp(1.5rem, 4vw, 4rem)',
        paddingBottom: 'clamp(4rem, 8vw, 8rem)',
      }}>
        <div className="shimmer" style={{ width: 80, height: 22, borderRadius: 4, marginBottom: '1rem' }} />
        <div className="shimmer" style={{ width: 'clamp(240px, 40vw, 520px)', height: 80, borderRadius: 8, marginBottom: '1rem' }} />
        <div className="shimmer" style={{ width: 200, height: 18, borderRadius: 4, marginBottom: '1.75rem' }} />
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <div className="shimmer" style={{ width: 110, height: 44, borderRadius: 8 }} />
          <div className="shimmer" style={{ width: 130, height: 44, borderRadius: 8 }} />
        </div>
      </div>
    </div>
  )
}
