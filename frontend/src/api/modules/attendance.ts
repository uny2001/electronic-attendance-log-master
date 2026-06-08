import type {
  ApiAttendanceRecord,
  ApiAttendanceReport,
  ApiMedicalDocument,
  ApiPaginated,
  ApiSession,
  ApiSubjectFull,
  ApiTeacherComment,
  ApiTeachingAssignment,
} from '../../types'
import { ApiError, getApiUrl, getAuthToken, request, toQuery } from '../http'

export const attendanceApi = {
  listSessions() {
    return request<ApiSession[]>('/attendance/sessions')
  },
  searchSessions(filters: {
    page?: number
    pageSize?: number
    assignmentId?: string
    subjectId?: string
    groupId?: string
    teacherUserId?: string
    from?: string
    to?: string
    pairNumber?: number
  }) {
    return request<ApiPaginated<ApiSession>>(`/attendance/sessions/search${toQuery(filters)}`)
  },
  createSession(payload: {
    assignmentId?: string
    subjectId?: string
    groupId?: string
    sessionDate: string
    pairNumber: number
    topic?: string
    createdBy?: string
  }) {
    return request<ApiSession>('/attendance/sessions', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  listAttendanceRecords(classSessionId?: string) {
    const query = classSessionId ? `?classSessionId=${encodeURIComponent(classSessionId)}` : ''
    return request<ApiAttendanceRecord[]>(`/attendance/records${query}`)
  },
  searchAttendanceRecords(filters: {
    page?: number
    pageSize?: number
    classSessionId?: string
    studentUserId?: string
    groupId?: string
    subjectId?: string
    status?: ApiAttendanceRecord['status']
  }) {
    return request<ApiPaginated<ApiAttendanceRecord>>(`/attendance/records/search${toQuery(filters)}`)
  },
  createAttendanceRecord(payload: {
    classSessionId: string
    studentUserId: string
    status: ApiAttendanceRecord['status']
    note?: string
  }) {
    return request<ApiAttendanceRecord>('/attendance/records', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  updateAttendanceRecord(
    id: string,
    payload: {
      status: ApiAttendanceRecord['status']
      note?: string
      updatedBy?: string
    },
  ) {
    return request<ApiAttendanceRecord>(`/attendance/records/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  },
  bulkUpsertAttendanceRecords(payload: {
    records: Array<{
      classSessionId: string
      studentUserId: string
      status: ApiAttendanceRecord['status']
      note?: string
    }>
  }) {
    return request<{ count: number; records: ApiAttendanceRecord[] }>('/attendance/records/bulk', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  },
  listSubjects() {
    return request<ApiSubjectFull[]>('/attendance/subjects')
  },
  searchSubjects(filters: {
    page?: number
    pageSize?: number
    search?: string
    departmentId?: string
    groupId?: string
  }) {
    return request<ApiPaginated<ApiSubjectFull>>(`/attendance/subjects/search${toQuery(filters)}`)
  },
  createSubject(payload: {
    name: string
    departmentId?: string
  }) {
    return request<ApiSubjectFull>('/attendance/subjects', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  updateSubject(
    id: string,
    payload: {
      name?: string
      departmentId?: string
    },
  ) {
    return request<ApiSubjectFull>(`/attendance/subjects/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  },
  deleteSubject(id: string) {
    return request<ApiSubjectFull>(`/attendance/subjects/${id}`, {
      method: 'DELETE',
    })
  },
  linkSubjectGroup(payload: { subjectId: string; groupId: string }) {
    return request<{ id: string }>('/attendance/subjects/groups', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  listTeachingAssignments() {
    return request<ApiTeachingAssignment[]>('/attendance/assignments')
  },
  searchTeachingAssignments(filters: {
    page?: number
    pageSize?: number
    subjectId?: string
    groupId?: string
    teacherUserId?: string
    lessonType?: ApiTeachingAssignment['lessonType']
    isActive?: boolean
  }) {
    return request<ApiPaginated<ApiTeachingAssignment>>(`/attendance/assignments/search${toQuery(filters)}`)
  },
  createTeachingAssignment(payload: {
    subjectId: string
    groupId: string
    teacherUserId: string
    lessonType?: ApiTeachingAssignment['lessonType']
  }) {
    return request<ApiTeachingAssignment>('/attendance/assignments', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  updateTeachingAssignment(
    id: string,
    payload: {
      subjectId?: string
      groupId?: string
      teacherUserId?: string
      lessonType?: ApiTeachingAssignment['lessonType']
      isActive?: boolean
    },
  ) {
    return request<ApiTeachingAssignment>(`/attendance/assignments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  },
  deleteTeachingAssignment(id: string) {
    return request<ApiTeachingAssignment>(`/attendance/assignments/${id}`, {
      method: 'DELETE',
    })
  },
  getAttendanceReport(filters: {
    groupId?: string
    studentUserId?: string
    from?: string
    to?: string
  }) {
    return request<ApiAttendanceReport>(`/attendance/reports/summary${toQuery(filters)}`)
  },
  listMedicalDocuments(studentUserId?: string) {
    const query = studentUserId ? `?studentUserId=${encodeURIComponent(studentUserId)}` : ''
    return request<ApiMedicalDocument[]>(`/attendance/medical-documents${query}`)
  },
  searchMedicalDocuments(filters: {
    page?: number
    pageSize?: number
    studentUserId?: string
    status?: ApiMedicalDocument['status']
    from?: string
    to?: string
  }) {
    return request<ApiPaginated<ApiMedicalDocument>>(`/attendance/medical-documents/search${toQuery(filters)}`)
  },
  uploadMedicalDocumentFile(file: File) {
    const formData = new FormData()
    formData.set('file', file)
    return request<{ fileName: string; filePath: string; mimeType: string }>('/attendance/medical-documents/upload', {
      method: 'POST',
      body: formData,
    })
  },
  createMedicalDocument(payload: {
    studentUserId: string
    uploadedBy: string
    fileName: string
    filePath: string
    mimeType: string
    studentComment?: string
  }) {
    return request<ApiMedicalDocument>('/attendance/medical-documents', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  reviewMedicalDocument(
    id: string,
    payload: {
      reviewedBy: string
      status: 'PENDING' | 'APPROVED' | 'REJECTED'
      comment?: string
    },
  ) {
    return request<ApiMedicalDocument>(`/attendance/medical-documents/${id}/reviews`, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  async downloadMedicalDocument(id: string) {
    const response = await fetch(getApiUrl(`/attendance/medical-documents/${id}/download`), {
      headers: getAuthToken() ? { Authorization: `Bearer ${getAuthToken()}` } : {},
    })

    if (!response.ok) {
      throw new ApiError(response.status, 'Не получилось скачать файл.')
    }

    return response.blob()
  },
  listTeacherComments(studentUserId?: string) {
    const query = studentUserId ? `?studentUserId=${encodeURIComponent(studentUserId)}` : ''
    return request<ApiTeacherComment[]>(`/attendance/teacher-comments${query}`)
  },
  createTeacherComment(payload: {
    studentUserId: string
    createdBy: string
    type: 'BEHAVIOR' | 'ABSENCE' | 'LESSON_COMMENT' | 'INCIDENT'
    message: string
    reason?: string
    subjectId?: string
    classSessionId?: string
  }) {
    return request<ApiTeacherComment>('/attendance/teacher-comments', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  getAttendanceMeta() {
    return request<unknown>('/attendance/meta')
  },
}
