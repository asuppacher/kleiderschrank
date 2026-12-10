import { memo } from 'react';
import { useThumbUrl } from '../../images/imageCache';

/** Preview picture (≈400 px) on the configured display background. */
export const Thumb = memo(function Thumb({ imageId, alt = '' }: { imageId: string; alt?: string }) {
  const url = useThumbUrl(imageId);
  return <div className="picture thumb">{url && <img src={url} alt={alt} decoding="async" draggable={false} />}</div>;
});
