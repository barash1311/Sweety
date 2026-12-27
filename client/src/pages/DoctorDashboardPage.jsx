import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search, Stethoscope, Users } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';
import { useAssignedPatients } from '../hooks/useDoctor.js';
import { formatShortDate } from '../utils/dates.js';
import { Card } from '../components/common/Card.jsx';
import { Input } from '../components/common/Input.jsx';
import { Alert } from '../components/common/Alert.jsx';
import { Spinner } from '../components/common/Spinner.jsx';
import { EmptyState } from '../components/common/EmptyState.jsx';

export function DoctorDashboardPage() {
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const query = useAssignedPatients();

  const patients = useMemo(() => query.data || [], [query.data]);
  const filteredPatients = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return patients;
    return patients.filter(
      (p) => p.name.toLowerCase().includes(term) || p.email.toLowerCase().includes(term)
    );
  }, [patients, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-800 ring-1 ring-teal-200/70">
            <Stethoscope className="h-3.5 w-3.5" />
            Doctor · Read-only access
          </span>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
            Welcome, {user?.name || 'Doctor'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Review blood glucose summaries and monthly trends for your assigned patients.
          </p>
        </div>

        <Card className="inline-flex items-center gap-3 px-4 py-3">
          <div className="rounded-lg bg-teal-50 p-2 text-teal-700">
            <Users className="h-4 w-4" />
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Assigned patients
            </p>
            <p className="text-xl font-semibold text-slate-900">{patients.length}</p>
          </div>
        </Card>
      </div>

      {query.isError && (
        <Alert variant="error">
          {query.error?.message || 'Unable to load assigned patients.'}
        </Alert>
      )}

      {query.isLoading ? (
        <Spinner label="Loading assigned patients..." />
      ) : patients.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No patients assigned"
          description="You do not have any patients assigned to your account yet."
        />
      ) : (
        <Card className="p-5 sm:p-6">
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Assigned patients</h2>
              <p className="text-xs text-slate-500">
                Select a patient to view daily, month-to-date, and previous-month reports.
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Input
                id="patient-search"
                type="search"
                placeholder="Search by name or email..."
                aria-label="Search assigned patients"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                rightElement={<Search className="h-4 w-4 text-slate-400" />}
              />
            </div>
          </div>

          {filteredPatients.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No matching patients"
              description="Try a different name or email address."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredPatients.map((patient) => (
                <div
                  key={patient.id}
                  className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-100 text-sm font-semibold text-teal-800">
                      {patient.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {patient.name}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {patient.email} · Assigned {formatShortDate(patient.assignedAt.slice(0, 10))}
                      </p>
                    </div>
                  </div>

                  <Link
                    to={`/doctor/patients/${patient.id}`}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-teal-700 transition-colors hover:border-teal-200 hover:bg-teal-50"
                  >
                    <span>View reports</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
