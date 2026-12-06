import { BuiltInSoundId, CustomSoundMeta } from '../types/workout';

const DB_NAME = 'noxform-audio-db';
const DB_VERSION = 1;
const STORE_NAME = 'customSounds';

export interface BuiltInSoundOption {
  id: BuiltInSoundId;
  name: string;
  description: string;
}

export const BUILT_IN_SOUNDS: BuiltInSoundOption[] = [
  {
    id: 'horizon',
    name: 'One UI Horizon',
    description: 'Crystalline rising harmonic chime',
  },
  {
    id: 'obsidian',
    name: 'Obsidian Pulse',
    description: 'Deep rhythmic synth pulse with shimmer',
  },
  {
    id: 'crisp',
    name: 'Crisp Bell',
    description: 'Clean athletic interval double-bell',
  },
  {
    id: 'ascent',
    name: 'Cobalt Ascent',
    description: 'Energetic four-note wake arpeggio',
  },
];

function openAudioDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open audio database'));
  });
}

async function measureAudioDuration(blob: Blob): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const audio = new Audio();
    const done = (sec: number) => {
      URL.revokeObjectURL(url);
      resolve(Number.isFinite(sec) && sec > 0 ? Math.round(sec) : 0);
    };
    audio.onloadedmetadata = () => done(audio.duration);
    audio.onerror = () => done(0);
    audio.src = url;
  });
}

export async function saveCustomSoundFile(file: File): Promise<CustomSoundMeta> {
  const id = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const durationSec = await measureAudioDuration(file);
  const db = await openAudioDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put({
      id,
      blob: file,
      name: file.name,
      mimeType: file.type || 'audio/mpeg',
    });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Could not save sound file'));
  });
  db.close();

  return {
    id,
    name: file.name.replace(/\.[^/.]+$/, ''),
    mimeType: file.type || 'audio/mpeg',
    sizeBytes: file.size,
    durationSec,
    addedAt: new Date().toISOString(),
  };
}

export async function getCustomSoundBlob(id: string): Promise<Blob | null> {
  try {
    const db = await openAudioDB();
    const record = await new Promise<{ blob?: Blob } | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve(req.result as { blob?: Blob } | undefined);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return record?.blob ?? null;
  } catch {
    return null;
  }
}

export async function deleteCustomSoundBlob(id: string): Promise<void> {
  try {
    const db = await openAudioDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Non-fatal
  }
}

// --- Web Audio Built-In Alarm Chimes + Custom Blob Player ---
class AlarmSoundEngine {
  private ctx: AudioContext | null = null;
  private loopTimer: number | null = null;
  private activeAudioEl: HTMLAudioElement | null = null;
  private activeObjectUrl: string | null = null;

  private ensureContext(): AudioContext {
    if (!this.ctx || this.ctx.state === 'closed') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playToneSequence(soundId: BuiltInSoundId) {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;

    const patterns: Record<
      BuiltInSoundId,
      Array<{ freq: number; start: number; dur: number; type: OscillatorType; gain: number }>
    > = {
      horizon: [
        { freq: 523.25, start: 0, dur: 0.42, type: 'sine', gain: 0.22 },
        { freq: 659.25, start: 0.16, dur: 0.48, type: 'sine', gain: 0.2 },
        { freq: 783.99, start: 0.34, dur: 0.56, type: 'triangle', gain: 0.18 },
        { freq: 1046.5, start: 0.54, dur: 0.7, type: 'sine', gain: 0.16 },
      ],
      obsidian: [
        { freq: 220, start: 0, dur: 0.3, type: 'triangle', gain: 0.25 },
        { freq: 329.63, start: 0.18, dur: 0.32, type: 'sine', gain: 0.22 },
        { freq: 220, start: 0.45, dur: 0.3, type: 'triangle', gain: 0.25 },
        { freq: 440, start: 0.65, dur: 0.5, type: 'sine', gain: 0.2 },
      ],
      crisp: [
        { freq: 880, start: 0, dur: 0.26, type: 'sine', gain: 0.22 },
        { freq: 1318.5, start: 0.01, dur: 0.24, type: 'sine', gain: 0.1 },
        { freq: 880, start: 0.32, dur: 0.36, type: 'sine', gain: 0.24 },
        { freq: 1318.5, start: 0.33, dur: 0.34, type: 'sine', gain: 0.12 },
      ],
      ascent: [
        { freq: 440, start: 0, dur: 0.2, type: 'sine', gain: 0.2 },
        { freq: 554.37, start: 0.15, dur: 0.2, type: 'sine', gain: 0.2 },
        { freq: 659.25, start: 0.3, dur: 0.22, type: 'sine', gain: 0.22 },
        { freq: 880, start: 0.46, dur: 0.55, type: 'triangle', gain: 0.22 },
      ],
    };

    const notes = patterns[soundId] ?? patterns.horizon;
    for (const n of notes) {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      osc.type = n.type;
      osc.frequency.setValueAtTime(n.freq, now + n.start);

      gainNode.gain.setValueAtTime(0.0001, now + n.start);
      gainNode.gain.exponentialRampToValueAtTime(n.gain, now + n.start + 0.03);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + n.start + n.dur);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.start(now + n.start);
      osc.stop(now + n.start + n.dur + 0.04);
    }
  }

  public stop() {
    if (this.loopTimer !== null) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
    if (this.activeAudioEl) {
      this.activeAudioEl.pause();
      this.activeAudioEl.currentTime = 0;
      this.activeAudioEl = null;
    }
    if (this.activeObjectUrl) {
      URL.revokeObjectURL(this.activeObjectUrl);
      this.activeObjectUrl = null;
    }
  }

  public async play(soundId: string, loop: boolean): Promise<boolean> {
    this.stop();

    const isBuiltIn = BUILT_IN_SOUNDS.some((s) => s.id === soundId);
    if (!isBuiltIn) {
      const blob = await getCustomSoundBlob(soundId);
      if (blob) {
        const url = URL.createObjectURL(blob);
        this.activeObjectUrl = url;
        const audio = new Audio(url);
        audio.loop = loop;
        this.activeAudioEl = audio;
        try {
          await audio.play();
          if (!loop) {
            audio.onended = () => this.stop();
          }
          return true;
        } catch {
          // Fall back to synthesized chime if autoplay blocked
          this.stop();
        }
      }
    }

    const builtInId: BuiltInSoundId = isBuiltIn ? (soundId as BuiltInSoundId) : 'horizon';
    this.playToneSequence(builtInId);
    if (loop) {
      this.loopTimer = window.setInterval(() => {
        this.playToneSequence(builtInId);
      }, 1750);
    }
    return true;
  }
}

export const alarmSoundEngine = new AlarmSoundEngine();
