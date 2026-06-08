import { authApi } from './modules/auth'
import { attendanceApi } from './modules/attendance'
import { groupsApi } from './modules/groups'
import { notificationsApi } from './modules/notifications'
import { usersApi } from './modules/users'

export { ApiError } from './http'
export { authApi } from './modules/auth'
export { attendanceApi } from './modules/attendance'
export { groupsApi } from './modules/groups'
export { notificationsApi } from './modules/notifications'
export { usersApi } from './modules/users'

export const apiClient = {
  ...authApi,
  ...usersApi,
  ...groupsApi,
  ...attendanceApi,
  ...notificationsApi,
}
