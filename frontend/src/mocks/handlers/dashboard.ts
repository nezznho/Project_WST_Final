import { appointments, auditLogs, consultations, departments, documentOverdue, documents, feedback, labs, patients, services, staff, ymd } from '../data/db'
import { admin, ok } from './helpers'
import { presentAudit } from './system'

const today = () => ymd(new Date())
const monthStart = () => today().slice(0, 8) + '01'

export const dashboardHandlers = [
  admin('get', '/dashboard/summary', () => ok({
    registered_patients: patients.filter((p) => p.registration_status === 'verified').length,
    new_patients_this_month: patients.filter((p) => p.created_at.slice(0, 10) >= monthStart()).length,
    active_staff: staff.filter((s) => s.user_type === 'staff' && s.status === 'active').length,
    consultations_today: consultations.filter((c) => c.consultation_date.slice(0, 10) === today()).length,
    pending_document_applications: documents.filter((d) => ['pending', 'processing', 'for_approval'].includes(d.status)).length,
    completed_services_this_month: appointments.filter((a) => a.status === 'completed' && a.scheduled_date >= monthStart()).length
      + documents.filter((d) => d.released_at && d.released_at.slice(0, 10) >= monthStart()).length
      + labs.filter((l) => l.stamps[5] && l.stamps[5].slice(0, 10) >= monthStart()).length,
    appointments_today: appointments.filter((a) => a.scheduled_date === today() && a.status !== 'cancelled').length,
    attention: {
      pending_verifications: patients.filter((p) => p.registration_status === 'pending').length,
      overdue_document_applications: documents.filter(documentOverdue).length,
      unresolved_complaints: feedback.filter((f) => f.type === 'complaint' && ['new', 'in_review'].includes(f.status)).length,
      overdue_lab_requests: labs.filter((l) => l.status !== 'released' && Date.now() - new Date(l.stamps[0]!).getTime() > 72 * 3600_000).length,
    },
  })),

  admin('get', '/dashboard/charts', () => {
    const perDay = Array.from({ length: 30 }, (_, i) => {
      const d = new Date(); d.setDate(d.getDate() - 29 + i)
      const date = ymd(d)
      const items = appointments.filter((a) => a.scheduled_date === date)
      return { date, total: items.length, completed: items.filter((a) => a.status === 'completed').length, cancelled: items.filter((a) => ['cancelled', 'no_show'].includes(a.status)).length }
    })
    const since = ymd(new Date(Date.now() - 30 * 86400000))
    const byDept = departments.map((d) => ({
      department: d.name, code: d.code,
      total: appointments.filter((a) => a.scheduled_date >= since && a.status !== 'cancelled' && services.find((s) => s.id === a.service_id)?.department_id === d.id).length
        + consultations.filter((c) => !c.appointment_id && c.department_id === d.id && c.consultation_date.slice(0, 10) >= since).length,
    })).filter((r) => r.total > 0).sort((a, b) => b.total - a.total)
    const months = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 5 + i)
      const key = ymd(d).slice(0, 7)
      return { month: key, label: d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }), total: patients.filter((p) => p.created_at.slice(0, 7) === key).length }
    })
    const since90 = ymd(new Date(Date.now() - 90 * 86400000))
    const top = services.map((s) => ({ service: s.name, total: appointments.filter((a) => a.service_id === s.id && a.scheduled_date >= since90 && a.status !== 'cancelled').length }))
      .filter((r) => r.total).sort((a, b) => b.total - a.total).slice(0, 5)
    return ok({
      appointments_per_day: perDay,
      services_by_department: byDept,
      documents_by_status: ['pending', 'processing', 'for_approval', 'approved', 'rejected', 'released'].map((status) => ({ status, total: documents.filter((d) => d.status === status).length })),
      registrations_per_month: months,
      top_services: top,
    })
  }),

  admin('get', '/dashboard/recent-activity', () => ok([...auditLogs].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 10).map((l) => presentAudit(l, false)))),
]
