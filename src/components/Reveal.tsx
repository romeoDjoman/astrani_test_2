import { ReactNode } from 'react';
import { useElementParallax, useInView } from '../hooks/useMotion';

export type RevealVariant =
  | 'fade-up'
  | 'fade-left'
  | 'fade-right'
  | 'curtain'
  | 'line'
  | 'fade';

const DELAY_CLASS_MAP: Record<number, string> = {
  0: 'reveal-delay-0',
  1: 'reveal-delay-1',
  2: 'reveal-delay-2',
  3: 'reveal-delay-3',
  4: 'reveal-delay-4',
  5: 'reveal-delay-5',
};

interface RevealProps {
  children?: ReactNode;
  variant?: RevealVariant;
  delay?: number;
  className?: string;
  threshold?: number;
}

export function Reveal({
  children,
  variant = 'fade-up',
  delay = 0,
  className = '',
  threshold = 0.12,
}: RevealProps) {
  const { ref, isVisible } = useInView<HTMLDivElement>({ threshold });
  const delayBucket = Math.min(5, Math.max(0, Math.round(delay)));
  const delayClass = DELAY_CLASS_MAP[delayBucket] || 'reveal-delay-0';

  return (
    <div
      ref={ref}
      className={`reveal-base reveal-${variant} ${delayClass} ${
        isVisible ? 'reveal-visible' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}

interface ParallaxFrameProps {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  intensity?: number;
}

export function ParallaxFrame({
  src,
  alt,
  className = '',
  imgClassName = '',
  intensity = 26,
}: ParallaxFrameProps) {
  const { ref, offsetY } = useElementParallax<HTMLDivElement>(intensity);

  return (
    <div ref={ref} className={`relative overflow-hidden ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        style={{
          transform: `translate3d(0, ${offsetY.toFixed(1)}px, 0) scale(1.12)`,
        }}
        className={`w-full h-full object-cover will-change-transform transition-[filter] duration-500 ${imgClassName}`}
      />
    </div>
  );
}
