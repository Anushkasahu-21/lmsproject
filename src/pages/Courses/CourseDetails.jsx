import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { fetchCourseById, enrollInCourse } from '../../services/api';

const paymentMethods = ['Visa', 'Mastercard', 'PayPal'];

function CourseDetails() {
  const { id } = useParams();
  const [course, setCourse] = useState(null);
  const [selectedMethod, setSelectedMethod] = useState(paymentMethods[0]);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);
  const [enrolled, setEnrolled] = useState(false);

  useEffect(() => {
    fetchCourseById(id).then(setCourse);
  }, [id]);

  const handleEnroll = async () => {
    if (!course) return;
    setLoading(true);
    const response = await enrollInCourse({ courseId: course.id, paymentMethod: selectedMethod });
    setLoading(false);
    if (response.success) {
      setEnrolled(true);
      setStatus(response.message);
    } else {
      setStatus('Unable to complete enrollment. Please try again.');
    }
  };

  if (!course) {
    return <div className="page-section"><p>Loading course information...</p></div>;
  }

  return (
    <section className="page-section course-details">
      <div className="course-hero">
        <div>
          <span className="eyebrow">Course Details</span>
          <h1>{course.title}</h1>
          <p>{course.description}</p>
          <div className="course-meta-block">
            <span>Instructor: {course.author}</span>
            <span>Duration: {course.duration}</span>
            <span>Rating: {course.rating}</span>
          </div>
        </div>
        <div>
          <div className="course-action-card">
            <p className="eyebrow">Enrollment</p>
            <h3>Secure checkout</h3>
            <p className="text-muted">Confirm your preferred payment method and enroll instantly.</p>
            <div className="course-plan-box">
              <span className="plan-label">Course price</span>
              <p className="plan-price">${course.price}</p>
            </div>
            <div className="payment-pill-row course-payment-row">
              {paymentMethods.map((method) => (
                <button
                  type="button"
                  key={method}
                  className={`payment-pill ${selectedMethod === method ? 'selected' : ''}`}
                  onClick={() => setSelectedMethod(method)}
                >
                  {method}
                </button>
              ))}
            </div>
            {status && <p className={`alert ${enrolled ? 'alert-success' : 'alert-error'}`}>{status}</p>}
            <button
              className="btn btn-primary btn-block"
              onClick={handleEnroll}
              disabled={loading || enrolled}
            >
              {enrolled ? 'Enrolled' : loading ? 'Processing...' : 'Enroll now'}
            </button>
          </div>
          <Link className="btn btn-outline btn-block" to="/">Back to courses</Link>
        </div>
      </div>
      <div className="course-overview">
        <h2>What you'll learn</h2>
        <ul>
          <li>Practical projects and real-world examples</li>
          <li>Responsive UI patterns for diverse devices</li>
          <li>Strong fundamentals for long-term success</li>
        </ul>
      </div>
    </section>
  );
}

export default CourseDetails;
