export type Role = 'member' | 'admin';
export interface User { id: string; email: string; displayName: string; role: Role }
export interface AuthResult { accessToken: string; user: User }
export type MissionType = 'math' | 'qr' | 'squat' | 'pushup';
export interface Mission { id: string; type: MissionType; title: string; config: Record<string, unknown>; active: boolean }
export interface Alarm {
  id: string; alarmTime: string; weekdays: number[]; enabled: boolean;
  escalationMinutes: number; missionIds: string[]; createdAt: string; updatedAt: string;
}
export interface AlarmPage { items: Alarm[]; page: number; pageSize: number; total: number }
export interface AlarmInput { alarmTime: string; weekdays: number[]; missionIds: string[]; enabled: boolean; escalationMinutes: number }
export interface BuddyLink {
  id: string; status: 'pending' | 'accepted'; direction: 'outgoing' | 'incoming';
  person: { id: string; email: string; displayName: string }; createdAt: string;
}
