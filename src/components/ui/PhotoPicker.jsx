import { Camera, X } from 'lucide-react';

/**
 * Resizes an uploaded image client-side so it fits comfortably in localStorage
 * (and previews immediately before S3 upload in Cognito/API mode).
 */
function compressImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const max = 720;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function PhotoPicker({ label = 'Add photo (optional)', value, onChange }) {
  async function handleFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await compressImage(file);
      onChange(url);
    } catch {
      onChange('');
    }
  }

  return (
    <div>
      <span className="block text-sm font-medium text-ink">{label}</span>
      {value ? (
        <div className="relative mt-2 inline-block">
          <img src={value} alt="Preview" className="h-32 w-48 rounded-lg border border-line object-cover" />
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="Remove photo"
            className="absolute -right-2 -top-2 rounded-full bg-ink p-1 text-white shadow"
          >
            <X size={14} />
          </button>
        </div>
      ) : (
        <label className="mt-1 flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-line bg-paper/60 px-4 py-4 text-sm text-slate2 hover:border-teal2-500 hover:text-ink">
          <Camera size={16} />
          <span>Choose an image (JPG or PNG)</span>
          <input type="file" accept="image/*" className="sr-only" onChange={handleFile} />
        </label>
      )}
    </div>
  );
}
