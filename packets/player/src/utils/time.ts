/**
 * Formats time in seconds to Video.js v10 format (H:MM:SS or M:SS)
 */
export function formatTime(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return '0:00';
  
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);

  const formattedS = s.toString().padStart(2, '0');

  if (h > 0) {
    const formattedM = m.toString().padStart(2, '0');
    return `${h}:${formattedM}:${formattedS}`;
  }

  return `${m}:${formattedS}`;
}
