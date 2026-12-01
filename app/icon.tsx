import { ImageResponse } from 'next/og';

export const size = {
  width: 32,
  height: 32,
};
export const contentType = 'image/png';

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#191F28',
          borderRadius: '8px',
          color: '#34D399',
          fontSize: 16,
          fontWeight: 900,
          letterSpacing: '-0.05em',
        }}
      >
        HF
      </div>
    ),
    { ...size }
  );
}
