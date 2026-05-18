function StatsCard({ title, value, description }) {
  return (
    <div className="stats-card">
      <div>
        <p className="stats-value">{value}</p>
        <p className="stats-title">{title}</p>
      </div>
      <p className="stats-description">{description}</p>
    </div>
  );
}

export default StatsCard;
