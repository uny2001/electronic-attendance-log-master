export type View =
  | 'login'
  | 'journal'
  | 'student'
  | 'studentAttendance'
  | 'studentDocuments'
  | 'studentComments'
  | 'notifications'
  | 'admin'
  | 'reports'
  | 'profile'

export type AttendanceRow = {
  student: string
  status: string
  note: string
  changedBy: string
}

export type NotificationItem = {
  title: string
  text: string
  meta: string
}

export type HistoryItem = {
  step: string
  author: string
  time: string
}

export type ApiGroup = {
  id: string
  name: string
}

export type ApiSubject = {
  id: string
  name: string
}

export type ApiLessonType = 'LECTURE' | 'PRACTICE' | 'LAB' | 'SEMINAR' | 'OTHER'

export type ApiPaginated<T> = {
  items: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export type ApiTeachingAssignment = {
  id: string
  lessonType: ApiLessonType
  isActive: boolean
  subject: ApiSubject
  group: ApiGroup
  teacher: {
    id: string
    firstName: string
    lastName: string
    middleName: string | null
    email: string
  }
}

export type ApiSession = {
  id: string
  sessionDate: string
  pairNumber: number
  group: ApiGroup
  subject: ApiSubject
  teachingAssignment?: ApiTeachingAssignment | null
  creator: {
    id: string
    firstName: string
    lastName: string
    middleName: string | null
  } | null
}

export type ApiAttendanceRecord = {
  id: string
  status: 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED_PENDING' | 'EXCUSED_APPROVED' | 'EXCUSED_REJECTED'
  note: string | null
  student: {
    id: string
    firstName: string
    lastName: string
    middleName: string | null
  }
  marker: {
    id: string
    firstName: string
    lastName: string
    middleName: string | null
  } | null
  updater: {
    id: string
    firstName: string
    lastName: string
    middleName: string | null
  } | null
}

export type ApiUser = {
  id: string
  email: string
  phone: string | null
  firstName: string
  lastName: string
  middleName: string | null
  status?: 'ACTIVE' | 'INACTIVE' | 'BLOCKED'
  roles?: Array<{
    role: {
      id: string
      code: string
      name: string
    }
  }>
  studentProfile?: {
    id: string
    groupId?: string
    recordBookNumber?: string | null
    status?: 'ACTIVE' | 'ACADEMIC_LEAVE' | 'EXPELLED' | 'GRADUATED' | 'TRANSFERRED'
    graduatedAt?: string | null
    group: {
      id: string
      name: string
    }
  } | null
}

export type ApiParentLink = {
  id: string
  studentUserId: string
  parentUserId: string
  relationship: 'MOTHER' | 'FATHER' | 'GUARDIAN' | 'OTHER'
  createdAt: string
  student: ApiUser
  parent: ApiUser
}

export type ApiMedicalDocument = {
  id: string
  fileName: string
  filePath: string
  mimeType: string
  studentComment: string | null
  status: 'PENDING' | 'APPROVED' | 'REJECTED'
  student: {
    id: string
    firstName: string
    lastName: string
    middleName: string | null
    email: string
  }
  uploader: {
    id: string
    firstName: string
    lastName: string
    middleName: string | null
    email: string
  }
  reviews: Array<{
    id: string
    status: 'PENDING' | 'APPROVED' | 'REJECTED'
    comment: string | null
    createdAt: string
    reviewer: {
      id: string
      firstName: string
      lastName: string
      middleName: string | null
      email: string
    }
  }>
  createdAt: string
}

export type ApiNotification = {
  id: string
  type: string
  title: string
  message: string
  channelSystem: boolean
  channelEmail: boolean
  isRead: boolean
  createdAt: string
  recipient: {
    id: string
    firstName: string
    lastName: string
    middleName: string | null
    email: string
  }
}

export type ApiNotificationSetting = {
  id: string
  eventType: string
  systemEnabled: boolean
  emailEnabled: boolean
  user: {
    id: string
    firstName: string
    lastName: string
    middleName: string | null
    email: string
  }
}

export type ApiAuditLog = {
  id: string
  userId: string | null
  entityType: string
  entityId: string
  action: string
  oldValueJson: unknown
  newValueJson: unknown
  createdAt: string
  user?: {
    id: string
    firstName: string
    lastName: string
    middleName: string | null
    email: string
  } | null
}

export type ApiTeacherComment = {
  id: string
  type: 'BEHAVIOR' | 'ABSENCE' | 'LESSON_COMMENT' | 'INCIDENT'
  reason: string | null
  message: string
  createdAt: string
  student?: {
    id: string
    firstName: string
    lastName: string
    middleName: string | null
    email: string
  }
  author?: {
    id: string
    firstName: string
    lastName: string
    middleName: string | null
    email: string
  }
  subject?: ApiSubject | null
  classSession?: {
    id: string
    sessionDate: string
    pairNumber: number
    group: ApiGroup
    teachingAssignment?: ApiTeachingAssignment | null
  } | null
}

export type ApiAuthUser = {
  id: string
  email: string
  firstName: string
  lastName: string
  middleName: string | null
  roles: string[]
}

export type ApiLoginResponse = {
  accessToken: string
  user: ApiAuthUser
}

export type ApiCurrentUser = {
  id: string
  email: string
  phone: string | null
  firstName: string
  lastName: string
  middleName: string | null
  roles: Array<{
    role: {
      code: string
      name: string
    }
  }>
  studentProfile?: {
    id: string
    group: {
      id: string
      name: string
    }
  } | null
  parentLinks?: Array<{
    id: string
    student: {
      id: string
      email: string
      phone: string | null
      firstName: string
      lastName: string
      middleName: string | null
      studentProfile?: {
        id: string
        group: {
          id: string
          name: string
        }
      } | null
    }
  }>
}

export type ApiRole = {
  id: string
  code: string
  name: string
}

export type ApiDepartment = {
  id: string
  name: string
}

export type ApiGroupFull = {
  id: string
  name: string
  course: number | null
  status: 'ACTIVE' | 'GRADUATED' | 'ARCHIVED'
  graduatedAt: string | null
  archivedAt: string | null
  archiveRetainUntil: string | null
  department: ApiDepartment | null
  curator: {
    id: string
    firstName: string
    lastName: string
    middleName: string | null
    email: string
  } | null
  studentProfiles: Array<{ id: string }>
}

export type ApiSubjectFull = {
  id: string
  name: string
  teacher?: {
    id: string
    firstName: string
    lastName: string
    middleName: string | null
    email: string
  } | null
  department: ApiDepartment | null
  subjectGroups: Array<{
    id: string
    group: ApiGroup
  }>
  teachingAssignments: ApiTeachingAssignment[]
}

export type ApiAttendanceReport = {
  filters: {
    groupId?: string
    studentUserId?: string
    from?: string
    to?: string
  }
  totals: {
    total: number
    present: number
    absent: number
    late: number
    excusedPending: number
    excusedApproved: number
    excusedRejected: number
  }
  byStudent: Array<{
    studentId: string
    studentName: string
    groupName: string
    total: number
    present: number
    absent: number
    late: number
    excusedApproved: number
    attendanceRate: number
  }>
  rows: Array<{
    id: string
    sessionDate: string
    pairNumber: number
    subjectName: string
    groupName: string
    lessonType: ApiLessonType | null
    studentName: string
    status: string
    note: string | null
  }>
}
