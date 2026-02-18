
export enum TPLevel {
  TP1 = 'TP1',
  TP2 = 'TP2',
  TP3 = 'TP3',
  TP4 = 'TP4',
  TP5 = 'TP5',
  TP6 = 'TP6',
}

export enum SkillType {
  Writing = 'Writing',
  Reading = 'Reading',
  Speaking = 'Speaking',
  Listening = 'Listening',
}

export enum Timeline {
  Daily = 'Daily',
  Weekly = 'Weekly',
  Monthly = 'Monthly',
}

export interface DSKPTopic {
  standardKandungan: string;
  standardPembelajaran: string;
}

export interface TeacherProfile {
  id: string;
  fullName: string;
  email: string;
  schoolName: string;
  subjects: string[];
  photoUrl?: string;
}

export interface Assessment {
  id: string;
  studentId: string;
  subject: string;
  skill?: SkillType;
  timeline: Timeline;
  standardKandungan: string;
  standardPembelajaran: string;
  date: string;
  tpLevel: TPLevel;
  evidenceUrl?: string;
  evidenceType?: 'image' | 'video';
  note?: string;
}

export interface Student {
  id: string;
  classId: string;
  name: string;
  studentIdNumber?: string;
  photoUrl?: string;
  enrolledSubjects: string[];
}

export interface ClassRoom {
  id: string;
  name: string;
  academicYear: string;
  teacherId: string;
  collaborators?: string[]; // Emails of teachers sharing this class
}

export interface AppData {
  teacher: TeacherProfile | null;
  classes: ClassRoom[];
  students: Student[];
  assessments: Assessment[];
  dskpData: Record<string, DSKPTopic[]>; // key is subject name
}

/**
 * Robust ID generator with fallback for non-secure contexts (HTTP)
 * Moved here to prevent circular dependencies between App and Views.
 */
export const generateId = () => {
  try {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID();
    }
  } catch (e) {}
  return 'id-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
};
