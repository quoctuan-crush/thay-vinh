import type { Course, Enrollment } from '../../shared/contracts'
import type { DraftCourse } from './dataFiles'

export function restore({
  courses,
  enrollments,
}: {
  courses: Course[]
  enrollments: Enrollment[]
}): DraftCourse[] {
  const ids = new Map<string, string[]>()
  for (const { studentId, courseId } of enrollments) {
    if (!ids.has(courseId)) ids.set(courseId, [])
    ids.get(courseId)!.push(studentId)
  }
  return courses.map((c) => ({
    ...c,
    enrolled: c.enrolled ?? ids.get(c.courseId)?.length ?? 0,
    studentIds: ids.get(c.courseId) ?? [],
    lecturer: c.lecturer ?? '',
    requireLab: !!c.requireLab,
    conflictIds: c.conflictIds ?? [],
  }))
}

export function toCatalog(rows: DraftCourse[]) {
  return {
    courses: rows.map(({ studentIds, lecturer, ...c }) => ({ ...c, lecturer: lecturer || undefined })),
    enrollments: rows.flatMap((c) =>
      c.studentIds.map((studentId) => ({ studentId, courseId: c.courseId })),
    ),
  }
}
