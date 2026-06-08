import { useEffect, useState } from 'react'
import { apiClient } from '../../../api/client'
import type { ApiAuthUser, ApiMedicalDocument } from '../../../types'
import { formatPersonName } from '../../../utils/view'
import { documentStatusOptions, formatDateTime, getMedicalDocumentStatusLabel } from './documentLabels'

type MedicalDocumentDetailsModalProps = {
  currentUser: ApiAuthUser | null
  document: ApiMedicalDocument
  submitting: boolean
  onClose: () => void
  onSubmittingChange: (value: boolean) => void
  onSaved: (message: string) => void
  onError: (message: string) => void
}

export function MedicalDocumentDetailsModal({
  currentUser,
  document,
  submitting,
  onClose,
  onSubmittingChange,
  onSaved,
  onError,
}: MedicalDocumentDetailsModalProps) {
  const [status, setStatus] = useState<ApiMedicalDocument['status']>(document.status)
  const [comment, setComment] = useState('')

  useEffect(() => {
    setStatus(document.status)
    setComment('')
  }, [document])

  async function saveReview() {
    if (!currentUser) {
      onError('Не получилось сохранить решение. Войдите в систему еще раз.')
      return
    }

    try {
      onSubmittingChange(true)
      await apiClient.reviewMedicalDocument(document.id, {
        reviewedBy: currentUser.id,
        status,
        comment: comment.trim() || undefined,
      })
      onSaved('Решение сохранено.')
    } catch {
      onError('Не получилось сохранить решение. Проверьте поля и повторите.')
    } finally {
      onSubmittingChange(false)
    }
  }

  async function downloadDocument() {
    try {
      onSubmittingChange(true)
      const blob = await apiClient.downloadMedicalDocument(document.id)
      const href = URL.createObjectURL(blob)
      const link = window.document.createElement('a')
      link.href = href
      link.download = document.fileName
      link.click()
      URL.revokeObjectURL(href)
    } catch {
      onError('Не получилось скачать файл. Попробуйте еще раз.')
    } finally {
      onSubmittingChange(false)
    }
  }

  return (
    <div className="admin-users-modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className="admin-users-panel admin-users-detail-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-medical-document-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="admin-users-detail-head">
          <div>
            <h4 id="admin-medical-document-title">Проверка справки</h4>
            <p>{`${document.fileName} · ${formatPersonName(document.student)}`}</p>
          </div>
          <button className="admin-users-modal-close" type="button" disabled={submitting} onClick={onClose}>
            Закрыть
          </button>
        </div>

        <div className="admin-users-form-section">
          <h5>Документ</h5>
          <div className="admin-students-summary admin-documents-summary">
            <div>
              <span>Студент</span>
              <strong>{formatPersonName(document.student)}</strong>
            </div>
            <div>
              <span>Файл</span>
              <strong>{document.fileName}</strong>
            </div>
            <div>
              <span>Загружено</span>
              <strong>{formatDateTime(document.createdAt)}</strong>
            </div>
          </div>
          <div className="admin-students-note">{document.studentComment || 'Комментарий не указан.'}</div>
          <button className="admin-users-secondary" type="button" disabled={submitting} onClick={() => void downloadDocument()}>
            Скачать файл
          </button>
        </div>

        <div className="admin-users-form-section">
          <h5>Решение</h5>
          <div className="admin-users-form-grid">
            <label className="admin-users-field">
              <span>Статус</span>
              <select value={status} onChange={(event) => setStatus(event.target.value as ApiMedicalDocument['status'])}>
                {documentStatusOptions
                  .filter((option) => option.value)
                  .map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.value === 'APPROVED' ? 'Принять' : option.value === 'REJECTED' ? 'Отклонить' : 'Вернуть на проверку'}
                    </option>
                  ))}
              </select>
            </label>
            <label className="admin-users-field admin-documents-comment">
              <span>Комментарий</span>
              <textarea value={comment} onChange={(event) => setComment(event.target.value)} />
            </label>
          </div>
        </div>

        <div className="admin-users-form-section">
          <h5>История проверок</h5>
          <div className="admin-documents-history">
            {document.reviews.length === 0 ? (
              <div className="admin-students-note">Проверок еще не было.</div>
            ) : (
              document.reviews.map((review) => (
                <article key={review.id} className="admin-documents-history-item">
                  <strong>{getMedicalDocumentStatusLabel(review.status)}</strong>
                  <span>{`${formatDateTime(review.createdAt)} · ${formatPersonName(review.reviewer)}`}</span>
                  <p>{review.comment || 'Комментарий не указан.'}</p>
                </article>
              ))
            )}
          </div>
        </div>

        <div className="admin-users-actions">
          <button className="admin-users-primary" disabled={submitting} onClick={() => void saveReview()}>
            {submitting ? 'Сохранение...' : 'Сохранить решение'}
          </button>
        </div>
      </section>
    </div>
  )
}
