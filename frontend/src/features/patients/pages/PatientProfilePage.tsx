import { ArrowLeft, Check, Eye, Lock, Pencil, X } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { RequirePermission } from '@/components/auth/RequirePermission'
import { EmptyState } from '@/components/common/EmptyState'
import { DetailItem } from '@/components/common/Field'
import { PageHeader } from '@/components/common/PageHeader'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select } from '@/components/ui/form-controls'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { formatDate, formatDateTime } from '@/lib/format'
import { getErrorMessage } from '@/lib/http'
import { humanize } from '@/lib/utils'
import { EditPatientSheet } from '../components/EditPatientSheet'
import { VerifyPatientDialog, type VerifyTarget } from '../components/VerifyPatientDialog'
import { usePatient, usePatientMutations } from '../hooks'

export function PatientProfilePage() {
  const id = Number(useParams().id)
  const patient = usePatient(id)
  const { setAccountStatus } = usePatientMutations()
  const [editOpen, setEditOpen] = useState(false)
  const [verifyTarget, setVerifyTarget] = useState<VerifyTarget | null>(null)
  const p = patient.data

  if (patient.isLoading) return <Skeleton className="h-[32rem]" />
  if (patient.isError || !p)
    return <Card><EmptyState title="Patient not found" description="The record may have been removed." action={<Button asChild variant="outline"><Link to="/patients">Back to patients</Link></Button>} /></Card>

  const s = p.service_summary

  return (
    <>
      <PageHeader
        title={p.full_name}
        description={`${p.patient_code} · registered ${formatDate(p.registered_at)}`}
        actions={
          <>
            <Button asChild variant="outline"><Link to="/patients"><ArrowLeft /> Patients</Link></Button>
            {p.registration_status === 'pending' && (
              <RequirePermission permission="patients.verify">
                <Button variant="outline" onClick={() => setVerifyTarget({ id: p.id, patient_code: p.patient_code, decision: 'rejected' })}><X /> Reject</Button>
                <Button onClick={() => setVerifyTarget({ id: p.id, patient_code: p.patient_code, decision: 'verified' })}><Check /> Verify</Button>
              </RequirePermission>
            )}
            <RequirePermission permission="patients.update">
              <Button variant={p.registration_status === 'pending' ? 'outline' : 'default'} onClick={() => setEditOpen(true)}><Pencil /> Edit</Button>
            </RequirePermission>
          </>
        }
      />

      <Alert variant="warning" className="mb-4">
        <Eye />
        <AlertDescription>This full profile view was recorded in the audit trail. {s.confidential_note}</AlertDescription>
      </Alert>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="appointments">Appointments ({s.appointments.total})</TabsTrigger>
          <TabsTrigger value="consultations">Consultations ({s.consultations.total})</TabsTrigger>
          <TabsTrigger value="laboratory">Laboratory ({s.laboratory_requests.total})</TabsTrigger>
          <TabsTrigger value="programs">Programs ({s.program_enrollments.total})</TabsTrigger>
          <TabsTrigger value="documents">Documents ({s.document_applications.total})</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader><CardTitle>Demographics</CardTitle></CardHeader>
            <CardContent>
              <dl className="grid gap-4 sm:grid-cols-3">
                <DetailItem label="Patient ID"><span className="font-mono">{p.patient_code}</span></DetailItem>
                <DetailItem label="Registration"><StatusBadge status={p.registration_status} /></DetailItem>
                <DetailItem label="Verified">{formatDateTime(p.verified_at)}</DetailItem>
                <DetailItem label="Sex">{humanize(p.sex)}</DetailItem>
                <DetailItem label="Birthdate">{formatDate(p.birthdate)} ({p.age} yrs)</DetailItem>
                <DetailItem label="Civil status">{p.civil_status ? humanize(p.civil_status) : '—'}</DetailItem>
                <DetailItem label="Mobile">{p.contact_number}</DetailItem>
                <DetailItem label="Email">{p.email}</DetailItem>
                <DetailItem label="PhilHealth no.">{p.philhealth_no}</DetailItem>
                <DetailItem label="Address" className="sm:col-span-2">{[p.purok_street, p.barangay, 'Bongabong, Oriental Mindoro'].filter(Boolean).join(', ')}</DetailItem>
                <DetailItem label="Registered by">{p.registered_by ?? 'Online self-registration'}</DetailItem>
                {p.verification_remarks && <DetailItem label="Verification remarks" className="sm:col-span-3">{p.verification_remarks}</DetailItem>}
              </dl>
            </CardContent>
          </Card>

          <div className="space-y-4">
            <Card>
              <CardHeader><CardTitle>Citizen portal account</CardTitle></CardHeader>
              <CardContent>
                {p.account ? (
                  <dl className="space-y-3">
                    <DetailItem label="Username">{p.account.username}</DetailItem>
                    <DetailItem label="Last sign-in">{formatDateTime(p.account.last_login_at)}</DetailItem>
                    <DetailItem label="Status">
                      <RequirePermission permission="patients.update" fallback={<StatusBadge status={p.account.status} />}>
                        <Select
                          value={p.account.status}
                          className="mt-1 w-40"
                          disabled={setAccountStatus.isPending}
                          aria-label="Account status"
                          onChange={(e) => setAccountStatus.mutate({ id: p.id, status: e.target.value }, {
                            onSuccess: () => toast.success('Account status updated.'),
                            onError: (err) => toast.error(getErrorMessage(err)),
                          })}
                        >
                          <option value="active">Active</option>
                          <option value="inactive">Inactive</option>
                          <option value="suspended">Suspended</option>
                        </Select>
                      </RequirePermission>
                    </DetailItem>
                  </dl>
                ) : (
                  <p className="text-sm text-muted-foreground">No linked account. The patient was registered at the MHO.</p>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Service summary</CardTitle></CardHeader>
              <CardContent>
                <dl className="grid grid-cols-2 gap-3">
                  <DetailItem label="Appointments">{s.appointments.total} ({s.appointments.upcoming} upcoming)</DetailItem>
                  <DetailItem label="Consultations">{s.consultations.total}</DetailItem>
                  <DetailItem label="Lab requests">{s.laboratory_requests.total} ({s.laboratory_requests.pending} pending)</DetailItem>
                  <DetailItem label="Active programs">{s.program_enrollments.active}</DetailItem>
                  <DetailItem label="Documents">{s.document_applications.total}</DetailItem>
                  <DetailItem label="Last visit">{formatDate(s.consultations.last_date)}</DetailItem>
                </dl>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="appointments">
          <SimpleTable empty="No appointments" headers={['Reference', 'Service', 'Date', 'Status']}
            rows={s.appointments.recent.map((a) => [a.reference_no, a.service ?? '—', formatDate(a.date), <StatusBadge key="s" status={a.status} />])} />
        </TabsContent>
        <TabsContent value="consultations">
          <ClinicalNote />
          <SimpleTable empty="No consultations" headers={['Date', 'Department', 'Status']}
            rows={s.consultations.recent.map((c) => [formatDateTime(c.date), c.department ?? '—', <StatusBadge key="s" status={c.status} />])} />
        </TabsContent>
        <TabsContent value="laboratory">
          <ClinicalNote />
          <SimpleTable empty="No laboratory requests" headers={['Reference', 'Test', 'Requested', 'Released', 'Status']}
            rows={s.laboratory_requests.recent.map((l) => [l.reference_no, l.test_type, formatDateTime(l.requested_at), formatDateTime(l.released_at), <StatusBadge key="s" status={l.status} />])} />
        </TabsContent>
        <TabsContent value="programs">
          <SimpleTable empty="No program enrollments" headers={['Program', 'Enrolled', 'Next follow-up', 'Status']}
            rows={s.program_enrollments.items.map((r) => [r.label, formatDate(r.enrolled_at), formatDate(r.next_follow_up), <StatusBadge key="s" status={r.status} />])} />
        </TabsContent>
        <TabsContent value="documents">
          <SimpleTable empty="No document applications" headers={['Reference', 'Document', 'Submitted', 'Status']}
            rows={s.document_applications.recent.map((d) => [d.reference_no, d.label, formatDate(d.submitted_at), <StatusBadge key="s" status={d.status} />])} />
        </TabsContent>
      </Tabs>

      <EditPatientSheet patient={p} open={editOpen} onOpenChange={setEditOpen} />
      <VerifyPatientDialog target={verifyTarget} onClose={() => { setVerifyTarget(null); patient.refetch() }} />
    </>
  )
}

function ClinicalNote() {
  return (
    <p className="mb-3 flex items-center gap-2 text-sm text-muted-foreground">
      <Lock className="size-4" /> Clinical details (diagnoses, notes, result values) are not available in the admin portal.
    </p>
  )
}

function SimpleTable({ headers, rows, empty }: { headers: string[]; rows: React.ReactNode[][]; empty: string }) {
  return (
    <Card className="overflow-hidden">
      {rows.length === 0 ? (
        <EmptyState title={empty} />
      ) : (
        <Table>
          <TableHeader><TableRow>{headers.map((h) => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader>
          <TableBody>
            {rows.map((cells, i) => (
              <TableRow key={i}>{cells.map((c, j) => <TableCell key={j}>{c}</TableCell>)}</TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Card>
  )
}
