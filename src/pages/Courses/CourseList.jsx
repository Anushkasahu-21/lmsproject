import { useEffect, useState } from 'react';
import CourseCard from '../../components/CourseCard';
import { fetchCourses } from '../../services/api';

function CourseList() {
  const [courses, setCourses] = useState([]);

  useEffect(() => {
    fetchCourses().then(setCourses);
  }, []);

  return (
    <section className="page-section">
      <div className="section-header">
        <div>
          <span className="eyebrow">Explore courses</span>
          <h1>Choose your next learning path</h1>
          <p>Browse curated programs for students, professionals, and admin workflows.</p>
        </div>
      </div>
      <div className="course-grid">
        {courses.map((course) => (
          <CourseCard key={course.id} course={course} />
        ))}
      </div>
    </section>
  );
}

export default CourseList;
