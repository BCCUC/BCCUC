
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import teams from '../data/teams';
import './Teams.css';

function Teams() {
  return (
    <div className="teams-page">

      <Navbar />

      {/* HERO SECTION */}
      <section className="teams-hero">

        <div className="teams-hero-bg">

          {/* Background glows */}
          <div className="hero-glow hero-glow-left"></div>
          <div className="hero-glow hero-glow-right"></div>

          {/* Circular patterns */}
          <div className="hero-orbit hero-orbit-one"></div>
          <div className="hero-orbit hero-orbit-two"></div>
          <div className="hero-orbit hero-orbit-three"></div>

          {/* Abstract geometric shapes */}
          <div className="hero-shape hero-shape-one"></div>
          <div className="hero-shape hero-shape-two"></div>
          <div className="hero-shape hero-shape-three"></div>

          {/* Diagonal lines */}
          <div className="hero-line hero-line-left"></div>
          <div className="hero-line hero-line-right"></div>

        </div>

        {/* Hero Text */}
        <div className="teams-hero-content">
          <h1>TEAMS</h1>
          <p>Eight Teams. Eight Passions. One Unity.</p>
        </div>

      </section>

      {/* TEAMS SECTION */}
      <section className="teams-section">

        <div className="teams-section-heading">
          <div>
            <span className="teams-label">
              MEET THE COMPETITORS
            </span>

            <h2>Meet Our Teams</h2>
          </div>

          <span className="teams-count">
            08 TEAMS
          </span>
        </div>

        {/* TEAM CARDS */}
        <div className="teams-grid">

          {teams.map((team) => (

            <Link
              to={`/teams/${team.id}`}
              className="team-card"
              key={team.id}

              style={{
                '--team-primary': team.primary,
                '--team-banner': team.banner,
                '--team-accent': team.accent,
                '--team-text': team.text
              }}
            >

              {/* Card Banner */}
              <div className="team-card-banner">

                <div className="team-pattern team-pattern-left"></div>

                <div className="team-pattern team-pattern-right"></div>

                <div className="team-logo-wrap">

                  <img
                    src={team.logo}
                    alt={`${team.name} logo`}
                    className="team-logo"
                    loading="lazy"
                  />

                </div>

              </div>

              {/* Card Footer */}
              <div className="team-card-footer">

                <h3>{team.name}</h3>

              </div>

            </Link>

          ))}

        </div>

      </section>

      <Footer />

    </div>
  );
}

export default Teams;
