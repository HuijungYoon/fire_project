import { ImageResponse } from 'next/og';

export const size = {
  width: 180,
  height: 180,
};
export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(145deg, #191F28 0%, #0F172A 100%)',
          borderRadius: '40px',
          color: '#FFFFFF',
        }}
      >
        <div
          style={{
            fontSize: 78,
            fontWeight: 900,
            color: '#34D399',
            letterSpacing: '-0.05em',
            lineHeight: 1,
          }}
        >
          HF
        </div>
      </div>
    ),
    { ...size }
  );
}
