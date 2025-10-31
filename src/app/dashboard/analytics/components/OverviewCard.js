// src/app/analytics/components/OverviewCard.js
export default function OverviewCard({ title, value }) {
  return (
    <div className="overview-card">
      <h3>{title}</h3>
      <p>{value}</p>
    </div>
  );
}
