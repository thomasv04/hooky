import { useState } from 'react';
import { MascotView, type Clip } from '../three/Stage';

const CLIPS: Clip[] = ['Idle', 'Wave', 'Joy', 'Wink', 'Think', 'Surprise', 'Sad', 'Talk', 'Present', 'Celebrate', 'Sleep'];

/** Page de dev : joue chaque clip du kit, à 220 px (bureau) et 130 px (mobile). */
export default function MascotLab() {
  const [clip, setClip] = useState<Clip>('Idle');
  const [replay, setReplay] = useState(0);
  return (
    <div style={{ padding: 24, display: 'grid', gap: 16, justifyItems: 'start' }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {CLIPS.map((c) => (
          <button key={c} className={`chip ${c === clip ? 'on' : ''}`} onClick={() => (setClip(c), setReplay((r) => r + 1))}>
            {c}
          </button>
        ))}
      </div>
      <div style={{ display: 'flex', alignItems: 'end', gap: 24 }}>
        <MascotView style={{ width: 220, height: 220 }} clip={clip} replay={replay} label="Hooky" />
        <MascotView style={{ width: 130, height: 130 }} clip={clip} replay={replay} />
        {(['orange', 'violet', 'pink'] as const).map((c) => (
          <MascotView key={c} style={{ width: 90, height: 90 }} color={c} clip={clip} replay={replay} />
        ))}
      </div>
    </div>
  );
}
