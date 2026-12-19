export type CourseRow = {
  courseId: string;
  name: string;
  enrolled: string;
  lecturer: string;
  durationMinutes: string;
  requireLab: boolean;
  allowedSlotIds: string;
  conflictIds: string;
  studentIds: string;
};
export type SlotRow = {
  slotId: string;
  date: string;
  time: string;
  invigilators: string;
  maxRooms: string;
};
export type RoomRow = {
  roomId: string;
  building: string;
  capacity: string;
  lab: boolean;
  availableSlotIds: string;
};
export interface Draft {
  courses: CourseRow[];
  slots: SlotRow[];
  rooms: RoomRow[];
  invigilatorsPerRoom: number;
}

export interface Course {
  courseId: string;
  name: string;
  lecturer?: string | null;
  enrolled: number;
  durationMinutes?: number | null;
  requireLab: boolean;
  allowedSlotIds: string[];
  conflictIds: string[];
}
export interface Slot {
  slotId: string;
  date: string;
  time: string;
  invigilators: number;
  maxRooms: number;
}
export interface Room {
  roomId: string;
  building: string;
  capacity: number;
  lab: boolean;
  availableSlotIds: string[];
}
export interface Catalog {
  invigilatorsPerRoom: number;
  courses: Course[];
  rooms: Room[];
  slots: Slot[];
  enrollments: { studentId: string; courseId: string }[];
}
export interface Intake {
  rows: (Course & { studentIds: string[] })[];
  slots?: Slot[];
  rooms?: Room[];
}
