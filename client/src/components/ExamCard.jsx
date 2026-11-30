import { useNavigate } from 'react-router-dom'

export default function ExamCard({ exam, canStart = true }) {
  const navigate = useNavigate()
  return (
    <article className="exam-card">
      <div className={`exam-accent ${exam.color}`} />
      <div className="exam-head">
        <span className={`subject-pill ${exam.color}`}>{exam.subject}</span>
        <span className={`status ${exam.status}`}>{exam.status === 'active' ? 'ĐANG MỞ' : 'ĐÃ KẾT THÚC'}</span>
      </div>
      <h3>{exam.title}</h3>
      <p className="exam-code">Mã đề: <b>{exam.code}</b></p>
      <div className="exam-meta">
        <span>◷ {exam.duration} phút</span><span>▦ {exam.questions} câu</span><span>↻ {exam.attempts} lượt</span>
      </div>
      <div className="exam-footer">
        <div><small>BẮT ĐẦU</small><strong>{exam.date} • {exam.time}</strong></div>
        <button className="primary small" disabled={exam.status !== 'active' || !canStart} onClick={() => navigate(`/student/exam/${exam.id}`)}>Vào thi <b>→</b></button>
      </div>
    </article>
  )
}
