// Atmospheric volumetric background for the onboarding screen.
// Multiple oversized blurred radial light sources on a deep black base.
export default function OnboardingBackground() {
  return (
    <div
      className="fixed inset-0 overflow-hidden pointer-events-none"
      style={{ background: '#0D0F14', zIndex: 0 }}
    >
      {/* Purple glow behind heading area */}
      <div
        className="absolute"
        style={{
          top: '12%',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '400px',
          height: '400px',
          background: 'radial-gradient(circle, rgba(130, 50, 200, 0.75) 0%, rgba(130, 50, 200, 0) 70%)',
          filter: 'blur(120px)',
        }}
      />

      {/* Large magenta glow centered slightly below screen center */}
      <div
        className="absolute"
        style={{
          top: '45%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: '550px',
          height: '550px',
          background: 'radial-gradient(circle, rgba(200, 30, 130, 0.65) 0%, rgba(200, 30, 130, 0) 65%)',
          filter: 'blur(150px)',
        }}
      />

      {/* Warm orange glow behind bottom CTA area */}
      <div
        className="absolute"
        style={{
          bottom: '8%',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '350px',
          height: '300px',
          background: 'radial-gradient(circle, rgba(255, 110, 0, 0.55) 0%, rgba(255, 110, 0, 0) 70%)',
          filter: 'blur(130px)',
        }}
      />

      {/* Secondary smaller purple hotspot for depth */}
      <div
        className="absolute"
        style={{
          top: '30%',
          left: '20%',
          width: '300px',
          height: '300px',
          background: 'radial-gradient(circle, rgba(110, 40, 180, 0.4) 0%, rgba(110, 40, 180, 0) 70%)',
          filter: 'blur(100px)',
        }}
      />

      {/* Vignette — fades edges to near pure black */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle 120% at 50% 40%, transparent 30%, rgba(0,0,0,0.4) 65%, rgba(0,0,0,0.85) 100%)',
        }}
      />
    </div>
  );
}