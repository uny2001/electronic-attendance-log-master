import type { ApiMedicalDocument } from '../../../types'
import { formatPersonName } from '../../../utils/view'
import { formatDateTime, getMedicalDocumentStatusLabel } from './documentLabels'

type MedicalDocumentsTableProps = {
  documents: ApiMedicalDocument[]
  selectedDocumentId: string
  loading: boolean
  page: number
  totalPages: number
  pageRange: string
  onSelectDocument: (document: ApiMedicalDocument) => void
  onPageChange: (page: number) => void
}

function getLastReview(document: ApiMedicalDocument) {
  return [...document.reviews].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0]
}

export function MedicalDocumentsTable({
  documents,
  selectedDocumentId,
  loading,
  page,
  totalPages,
  pageRange,
  onSelectDocument,
  onPageChange,
}: MedicalDocumentsTableProps) {
  return (
    <section className="admin-users-panel admin-users-list-panel">
      <div className="admin-users-list-head">
        <div>
          <h4>Справки</h4>
          <p>{pageRange}</p>
        </div>
      </div>

      <div className="admin-users-table-wrap">
        <table className="admin-users-table admin-documents-table">
          <thead>
            <tr>
              <th>Студент</th>
              <th>Файл</th>
              <th>Комментарий</th>
              <th>Статус</th>
              <th>Загружено</th>
              <th>Проверка</th>
              <th>Действие</th>
            </tr>
          </thead>
          <tbody>
            {documents.map((document) => {
              const lastReview = getLastReview(document)

              return (
                <tr
                  key={document.id}
                  className={selectedDocumentId === document.id ? 'selected' : ''}
                  onClick={() => onSelectDocument(document)}
                >
                  <td>
                    <strong>{formatPersonName(document.student)}</strong>
                    <small>{document.student.email}</small>
                  </td>
                  <td>{document.fileName}</td>
                  <td>{document.studentComment || 'Без комментария'}</td>
                  <td>
                    <span className={`admin-users-status ${document.status}`}>
                      {getMedicalDocumentStatusLabel(document.status)}
                    </span>
                  </td>
                  <td>{formatDateTime(document.createdAt)}</td>
                  <td>{lastReview ? `${getMedicalDocumentStatusLabel(lastReview.status)} · ${formatDateTime(lastReview.createdAt)}` : 'Еще не проверялась'}</td>
                  <td>
                    <button
                      className="admin-users-row-action"
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation()
                        onSelectDocument(document)
                      }}
                    >
                      Открыть
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>

        {!loading && documents.length === 0 && (
          <div className="admin-users-empty">
            <h4>Справки не найдены</h4>
            <p>Измените фильтры или проверьте другой период.</p>
          </div>
        )}

        {loading && <div className="admin-users-loading">Загрузка справок...</div>}
      </div>

      <div className="admin-users-pagination">
        <button disabled={page <= 1 || loading} onClick={() => onPageChange(page - 1)}>
          Назад
        </button>
        <span>
          Страница {page} из {Math.max(totalPages, 1)}
        </span>
        <button disabled={page >= totalPages || loading} onClick={() => onPageChange(page + 1)}>
          Вперед
        </button>
      </div>
    </section>
  )
}
