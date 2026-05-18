import { Link } from 'react-router-dom';

function CourseCard({ course }) {
  return (
    <article className="course-card">
      <div className="course-card-content">
        <h3>{course.title}</h3>
        <p>{course.description}</p>
        <div className="course-meta">
          <span>{course.duration}</span>
          <span>{course.author}</span>
        </div>
      </div>
      <div className="course-card-footer">
        <div>
          <span className="role-badge">{course.rating.toFixed(1)} ★</span>
          <span className="text-muted">{course.students ?? 0} learners</span>
        </div>
        <Link className="btn btn-secondary" to={`/courses/${course.id}`}>
          View details
        </Link>
      </div>
    </article>
  );
}

export default CourseCard;
