import Media from './Media';
import Reveal from './Reveal';
import Heading from './Heading';
import Scramble from './Scramble';
import { TOOLS, OFFLINE, FACTS, HEADING_MEDIA } from '../content';

export default function About() {
  return (
    <section id="about" className="about">
      <div className="wrap">
        <Heading text="About" className="big-head--inline">
          <Media item={HEADING_MEDIA.about} className="media--pill media--portrait" />
        </Heading>

        <dl className="facts">
          {FACTS.map(([value, label], i) => (
            <Reveal key={label} delay={i * 0.1}>
              <Scramble as="dd" text={value} duration={800 + i * 150} />
              <dt className="mono">{label}</dt>
            </Reveal>
          ))}
        </dl>

        <div className="about__grid">
          <div className="about__text">
            <Reveal as="p" className="about__big">
              I started out taking things apart to see how they worked. Now I mostly build
              software, and some of it ends up attached to wires and sensors.
            </Reveal>
            <Reveal as="p" delay={0.15}>
              I learn whatever a project needs: Kotlin for Synthese, C++ for the Arduino
              work, C# for games, React for this site. I'm looking for internships and
              people to build things with.
            </Reveal>
          </div>

          <Reveal className="about__cols" delay={0.2}>
            <div>
              <h3 className="label">
                <span className="tag tag--line">Tools</span>
              </h3>
              <dl className="tools">
                {TOOLS.map(([area, list]) => (
                  <div key={area}>
                    <dt>{area}</dt>
                    <dd>{list}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div>
              <h3 className="label">
                <span className="tag tag--line">Away from the desk</span>
              </h3>
              <ul className="offline">
                {OFFLINE.map((o, i) => (
                  <li key={o} style={{ '--tilt': `${[-3, 2, -1.5, 3][i % 4]}deg` }}>
                    {o}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
