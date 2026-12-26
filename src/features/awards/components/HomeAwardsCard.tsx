import { Link } from 'react-router-dom';
import { useStudentAwards } from '../hooks/useStudentAwards';
import { formatWhen, progress } from '../model/awards';

/** On the student home page while the awards are running. */
export default function HomeAwardsCard({ token }: { token: string }) {
  const { data } = useStudentAwards(token);
  if (!data || data.stage === 'setup') return null;
  const { done, total } = progress(data);
  const revealed = data.categories.filter((category) => category.winners).length;
  const text = {
    nominations: { line: `Nominations close ${formatWhen(data.nominationsCloseAt)}. You have filled ${done} of ${total}.`, action: done ? 'Keep nominating' : 'Nominate someone' },
    shortlist: { line: `Nominations are closed. Voting opens ${formatWhen(data.votingOpensAt)}.`, action: 'Open awards' },
    voting: { line: `Voting closes ${formatWhen(data.votingClosesAt)}. You have voted in ${done} of ${total}.`, action: done === total ? 'See your votes' : 'Vote now' },
    results: { line: revealed ? `${revealed} ${revealed === 1 ? 'winner' : 'winners'} revealed so far.` : 'Voting is closed. Winners are coming on awards night.', action: 'See the winners' },
  }[data.stage];
  const active = data.stage === 'nominations' || data.stage === 'voting';
  return (
    <section className={`card-base p-5 sm:p-6 mb-8 ${active ? 'border-[color:var(--nx-accent)]' : ''}`} aria-labelledby="home-awards-heading">
      <h2 id="home-awards-heading" className="text-xl font-semibold"><span aria-hidden="true">🏆 </span>Class Nexium End of Year Award</h2>
      <p className="text-sm text-muted mt-1">{text.line}</p>
      <Link to="/student/awards" className={`${active && done < total ? 'btn-primary' : 'btn-secondary'} mt-4 w-full sm:w-auto justify-center !py-2.5`}>{text.action}</Link>
    </section>
  );
}
