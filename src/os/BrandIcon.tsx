import { Link } from 'lucide-react';
import { BRANDS } from './brands';

const BrandIcon = ({ icon, size }: { icon: string; size: number }) =>
  BRANDS[icon] ? (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d={BRANDS[icon].path} />
    </svg>
  ) : (
    <Link size={size} aria-hidden="true" />
  );

export default BrandIcon;
