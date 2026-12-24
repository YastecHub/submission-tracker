import { Link } from 'react-router-dom';
import { useStudentAuth } from '../context/StudentAuthContext';
import DashboardCgpaCard from '../features/gpa/components/DashboardCgpaCard';
import HomeElectionCard from '../features/elections/components/HomeElectionCard';
import BirthdayHomeCards from '../features/birthdays/components/BirthdayHomeCards';
import StudentPaymentsHomeCard from '../features/payments/components/StudentPaymentsHomeCard';
import HomeAwardsCard from '../features/awards/components/HomeAwardsCard';
import { GpaProvider } from '../features/gpa/hooks/GpaProvider';
import { studentFirstName } from '../utils/studentName';

export default function StudentHomePage() {
  const { student, token } = useStudentAuth();
  const firstName = studentFirstName(student?.fullName);

  return (
    <main className="max-w-5xl mx-auto px-4 py-8">
      <section className="mb-8">
        <p className="text-xs uppercase tracking-wider text-accent font-semibold">Student home</p>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight mt-1">Welcome, {firstName}</h1>
        <p className="text-sm text-muted mt-2">Your payments, GPA, elections and tickets in one place.</p>
      </section>

      {token && <HomeAwardsCard token={token} />}

      {token && <StudentPaymentsHomeCard token={token} />}

      {token && <BirthdayHomeCards token={token} />}

      {token && <HomeElectionCard token={token} />}

      {student && <GpaProvider><DashboardCgpaCard studentId={student.id} /></GpaProvider>}

      <section aria-labelledby="quick-actions-heading">
        <h2 id="quick-actions-heading" className="text-xl font-semibold tracking-tight mb-4">Quick actions</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <Link to="/student/awards" className="card-interactive p-4 sm:p-5 min-h-24 sm:min-h-28 flex flex-col justify-between">
            <span className="font-semibold">Class awards 🏆</span><span className="text-sm text-muted">Nominate, vote and see the winners →</span>
          </Link>
          <Link to="/student/gpa" className="card-interactive p-4 sm:p-5 min-h-24 sm:min-h-28 flex flex-col justify-between">
            <span className="font-semibold">GPA tracker</span><span className="text-sm text-muted">Your GPA and CGPA, private to you →</span>
          </Link>
          <Link to="/student/payments" className="card-interactive p-4 sm:p-5 min-h-24 sm:min-h-28 flex flex-col justify-between">
            <span className="font-semibold">Payments</span><span className="text-sm text-muted">Pay and upload receipts →</span>
          </Link>
          <Link to="/student/tickets" className="card-interactive p-4 sm:p-5 min-h-24 sm:min-h-28 flex flex-col justify-between">
            <span className="font-semibold">My tickets</span><span className="text-sm text-muted">View confirmed collection tickets →</span>
          </Link>
          <Link to="/transparency" className="card-interactive p-4 sm:p-5 min-h-24 sm:min-h-28 flex flex-col justify-between">
            <span className="font-semibold">Class transparency</span><span className="text-sm text-muted">Review the class ledger →</span>
          </Link>
          <Link to="/student/birthday" className="card-interactive p-4 sm:p-5 min-h-24 sm:min-h-28 flex flex-col justify-between">
            <span className="font-semibold">My birthday 🎂</span><span className="text-sm text-muted">Fill in or edit the birthday form →</span>
          </Link>
        </div>
      </section>
    </main>
  );
}
