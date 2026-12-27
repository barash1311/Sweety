import { Droplet } from 'lucide-react';

export function BrandLogo({ size = 'md' }) {
  const iconBox = size === 'lg' ? 'h-10 w-10 rounded-xl' : 'h-8 w-8 rounded-lg';
  const iconSize = size === 'lg' ? 'h-5 w-5' : 'h-4 w-4';
  const textSize = size === 'lg' ? 'text-xl' : 'text-lg';

  return (
    <div className="inline-flex items-center gap-2.5">
      <div
        className={`flex items-center justify-center bg-teal-700 text-white shadow-xs ${iconBox}`}
      >
        <Droplet className={iconSize} />
      </div>
      <div className="leading-tight">
        <span className={`font-semibold tracking-tight text-slate-900 ${textSize}`}>Sweety</span>
        {size === 'lg' && (
          <p className="text-xs font-normal text-slate-500">Blood Glucose Tracker</p>
        )}
      </div>
    </div>
  );
}
