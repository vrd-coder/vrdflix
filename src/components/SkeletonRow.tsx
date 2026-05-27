export default function SkeletonRow() {
  return (
    <section style={{ padding: '0.5rem 0 1rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0 clamp(1rem, 4vw, 3rem)', marginBottom: '0.75rem' }}>
        <div className="shimmer" style={{ width: 160, height: 20, borderRadius: 6 }} />
      </div>
      <div style={{ display: 'flex', gap: '0.5rem', padding: '0.5rem clamp(1rem, 4vw, 3rem)', overflowX: 'hidden' }}>
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="shimmer" style={{
            flexShrink: 0,
            width: 'clamp(130px, 15vw, 185px)',
            aspectRatio: '2/3',
            borderRadius: 8,
            animationDelay: `${i * 0.06}s`,
          }} />
        ))}
      </div>
    </section>
  )
}
