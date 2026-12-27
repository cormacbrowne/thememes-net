import MemeOverlay from './MemeOverlay';
import { buildCaptionOverlay } from '../utils/dailyCaptionBattle';
import './CaptionedImage.css';

/** Battle image with its caption drawn live on top, using the meme maker's own overlay renderer. */
export default function CaptionedImage({ src, top = '', bottom = '', alt, priority = false }) {
  const hasText = Boolean(top || bottom);
  return (
    <div className="tm-captioned-image">
      <img
        src={src}
        alt={alt}
        width="540"
        height="480"
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : undefined}
        decoding="async"
        draggable={false}
      />
      {/* Remount when text first appears so the overlay measures its box. */}
      <MemeOverlay key={hasText ? 'on' : 'off'} overlay={buildCaptionOverlay(top, bottom)} />
    </div>
  );
}
