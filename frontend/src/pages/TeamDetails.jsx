
import { Link, useParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import teams from '../data/teams';
import './TeamDetails.css';

function TeamDetails() {
  const { id } = useParams();
  const team = teams.find((item) => item.id === id);

  if (!team) {
    return (
      <>
        <Navbar />
        <div className="team-not-found">
          <h2>Team Not Found</h2>
          <Link to="/teams">Back to Teams</Link>
        </div>
        <Footer />
      </>
    );
  }

  return (
    <div className="team-details-page">
      <Navbar />

      <section
        className="team-details-hero"
        style={{ '--team-primary': team.primary, '--team-banner': team.banner }}
      >
        <Link to="/teams" className="team-back-link">
          ← Back to Teams
        </Link>

        <img src={team.logo} alt={team.name} />

        <h1>{team.name}</h1>
        <p>Unity Cricket League</p>
      </section>

      <section className="team-details-content">
        <div className="team-info-card">
          <span>TEAM PROFILE</span>
          <h2>{team.name}</h2>
          <p>
            Welcome to the official team profile of {team.name}.
          </p>
        </div>

        <div className="team-info-grid">
          <div className="team-info-card">
            <span>TEAM CAPTAIN</span>
            <h3>To be announced</h3>
          </div>

          <div className="team-info-card">
            <span>VICE CAPTAIN</span>
            <h3>To be announced</h3>
          </div>

          <div className="team-info-card">
            <span>PLAYING SQUAD</span>
            <h3>Player details coming soon</h3>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}

export default TeamDetails;
