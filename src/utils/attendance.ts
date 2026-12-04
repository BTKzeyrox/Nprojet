// Retard d'une session (utilisé par le calendrier et par les alertes). Pur, sans écran.
import type { AppSettings, PostSession } from '../types';
import { effShift } from './shiftMode';

export const toMin = (hhmm: string): number => {
  const [h, m] = (hhmm || '0:0').split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};

export type ShiftSettings = Pick<AppSettings, 'day_shift_start' | 'night_shift_start' | 'late_tolerance_min'> & { shift_mode?: AppSettings['shift_mode'] };
type AttendanceSession = Pick<PostSession, 'shift_type' | 'start_time' | 'status'> & Partial<Pick<PostSession, 'start_sent_at' | 'start_validated_at'>>;

/** Une mission ne vaut présence qu'après validation du début. Pour les anciennes missions sans horodatage, les statuts actifs/terminés restent compatibles. */
export function hasApprovedStart(s: AttendanceSession): boolean {
  if (s.status === 'pending_start' || s.status === 'force_released') return false;
  if (s.status === 'rejected') return !!s.start_validated_at;
  return s.status === 'active' || s.status === 'pending_end' || s.status === 'completed';
}

/** Heure réelle d'envoi posée par le serveur, convertie en heure de Madagascar (UTC+3). Les anciennes missions gardent leur heure enregistrée. */
export function attendanceStartTime(s: Pick<PostSession, 'start_time'> & Partial<Pick<PostSession, 'start_sent_at'>>): string {
  const stamp = s.start_sent_at;
  if (typeof stamp === 'string' && Number.isFinite(Date.parse(stamp))) {
    return new Date(Date.parse(stamp) + 3 * 3600 * 1000).toISOString().slice(11, 16);
  }
  return (s.start_time || '00:00').slice(0, 5);
}

const lateDiff = (s: AttendanceSession, cfg: ShiftSettings): number => {
  const start = attendanceStartTime(s);
  const base = effShift(s.shift_type, cfg.shift_mode) === 'night' ? cfg.night_shift_start : cfg.day_shift_start;
  let diff = toMin(start) - toMin(base);
  // Une vacation de nuit commencée après minuit appartient à la suite de la vacation du soir.
  if (effShift(s.shift_type, cfg.shift_mode) === 'night' && start < '12:00') diff += 1440;
  return diff;
};

/** Minutes écoulées depuis l'heure prévue du shift (0 si avant ou après une demi-journée). */
export function lateMinutes(s: AttendanceSession, cfg: ShiftSettings): number {
  const diff = lateDiff(s, cfg);
  return diff >= 0 && diff < 12 * 60 ? diff : 0;
}

/** Retard d'une JOURNÉE : on juge la première mission dont le début est approuvé ; les suivantes ne créent pas de retard. */
export function isLateDay(sessions: AttendanceSession[], cfg: ShiftSettings): boolean {
  const eligible = sessions.filter(hasApprovedStart);
  if (!eligible.length) return false;
  const key = (x: AttendanceSession) => {
    const start = attendanceStartTime(x);
    return toMin(start) + (effShift(x.shift_type, cfg.shift_mode) === 'night' && start < '12:00' ? 1440 : 0);
  };
  const first = eligible.reduce((a, b) => (key(b) < key(a) ? b : a));
  return isLate(first, cfg);
}

/** Une session est en retard si l'envoi du début (heure serveur) dépasse l'heure du shift + la tolérance. */
export function isLate(s: AttendanceSession, cfg: ShiftSettings): boolean {
  if (!hasApprovedStart(s)) return false;
  const diff = lateDiff(s, cfg);
  return diff > cfg.late_tolerance_min && diff < 12 * 60;
}
