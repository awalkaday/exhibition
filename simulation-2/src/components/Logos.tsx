// simulation-2/src/components/Logos.tsx
//
// Ours. Two logos and what joins them. awalkaday.art's is a person walking through a
// city. Hectolitre's, used with its agreement, is an open hexagon with the name in
// the opening: here it is also the street door. Between them a hyphen, which is what
// "trait d'union" means: it grows from the walker to the door, the door draws itself,
// and the room is behind it. The files are in ../assets/.

import walker from '../../../assets/awalkaday/logo-white.svg?inline'
import { AWALKADAY_URL, HECTOLITRE_URL } from '../lib/links'

function Hectolitre() {
  return (
    <svg className="logo" viewBox="0 0 1000 1046" role="img" aria-label="Hectolitre">
      <g fill="none" stroke="currentColor" strokeWidth="42.4" strokeLinejoin="round">
        <path pathLength="1" d="M132.1 415.2V247.7L380.9 18.4L867.9 192.0V415.2" />
        <path pathLength="1" d="M867.9 632.2V798.3L619.1 1027.6L132.1 854.0V632.2" />
      </g>
      <path fill="currentColor" d="M62.2 467H80.8Q81.6 467 82.1 467.6Q82.7 468.1 82.7 468.9V576.1Q82.7 576.9 82.1 577.4Q81.6 578 80.8 578H62.2Q61.4 578 60.8 577.4Q60.2 576.9 60.2 576.1V532.3Q60.2 531.5 59.5 531.5H24.3Q23.5 531.5 23.5 532.3V576.1Q23.5 576.9 22.9 577.4Q22.3 578 21.5 578H2.9Q2.1 578 1.6 577.4Q1 576.9 1 576.1V468.9Q1 468.1 1.6 467.6Q2.1 467 2.9 467H21.5Q22.3 467 22.9 467.6Q23.5 468.1 23.5 468.9V511.6Q23.5 512.4 24.3 512.4H59.5Q60.2 512.4 60.2 511.6V468.9Q60.2 468.1 60.8 467.6Q61.4 467 62.2 467ZM189.3 486.2H137Q136.2 486.2 136.2 487V511.6Q136.2 512.4 137 512.4H171.3Q172.1 512.4 172.6 512.9Q173.2 513.5 173.2 514.3V529.6Q173.2 530.4 172.6 531Q172.1 531.5 171.3 531.5H137Q136.2 531.5 136.2 532.3V558Q136.2 558.8 137 558.8H189.3Q190.1 558.8 190.6 559.4Q191.2 559.9 191.2 560.7V576.1Q191.2 576.9 190.6 577.4Q190.1 578 189.3 578H115.7Q114.9 578 114.3 577.4Q113.8 576.9 113.8 576.1V468.9Q113.8 468.1 114.3 467.6Q114.9 467 115.7 467H189.3Q190.1 467 190.6 467.6Q191.2 468.1 191.2 468.9V484.3Q191.2 485.1 190.6 485.6Q190.1 486.2 189.3 486.2ZM217.3 540.7V504.1Q217.3 492.7 222.4 484Q227.5 475.2 236.9 470.5Q246.3 465.7 258.7 465.7Q271 465.7 280.3 470.3Q289.6 474.8 294.8 483.1Q300 491.4 300 502.4Q300 503.8 298 504.1L279.4 505.2H279.1Q277.5 505.2 277.5 503.5Q277.5 495.1 272.3 490Q267.1 484.9 258.7 484.9Q250.1 484.9 244.9 490Q239.7 495.1 239.7 503.5V541.7Q239.7 549.9 244.9 555Q250.1 560.1 258.7 560.1Q267.1 560.1 272.3 555Q277.5 549.9 277.5 541.7Q277.5 539.9 279.4 539.9L298 540.7Q298.8 540.7 299.4 541.2Q300 541.7 300 542.3Q300 553.3 294.8 561.7Q289.6 570.1 280.3 574.7Q271 579.3 258.7 579.3Q246.3 579.3 236.9 574.4Q227.5 569.6 222.4 560.9Q217.3 552.2 217.3 540.7ZM407.9 468.9V484.4Q407.9 485.2 407.4 485.8Q406.8 486.3 406 486.3H377.5Q376.7 486.3 376.7 487.1V576.1Q376.7 576.9 376.2 577.4Q375.6 578 374.8 578H356.2Q355.4 578 354.8 577.4Q354.3 576.9 354.3 576.1V487.1Q354.3 486.3 353.5 486.3H325.8Q325 486.3 324.4 485.8Q323.8 485.2 323.8 484.4V468.9Q323.8 468.1 324.4 467.6Q325 467 325.8 467H406Q406.8 467 407.4 467.6Q407.9 468.1 407.9 468.9ZM432.8 539.5V505.5Q432.8 493.8 438 484.8Q443.3 475.7 452.8 470.7Q462.3 465.7 474.7 465.7Q487.3 465.7 496.7 470.7Q506.2 475.7 511.5 484.8Q516.7 493.8 516.7 505.5V539.5Q516.7 551.4 511.5 560.6Q506.2 569.8 496.7 574.7Q487.3 579.7 474.7 579.7Q462.3 579.7 452.8 574.7Q443.3 569.6 438 560.5Q432.8 551.4 432.8 539.5ZM494.3 540.3V505.4Q494.3 496.2 488.9 490.5Q483.6 484.9 474.7 484.9Q465.9 484.9 460.6 490.5Q455.2 496.2 455.2 505.4V540.3Q455.2 549.5 460.6 555Q465.9 560.6 474.7 560.6Q483.4 560.6 488.9 555Q494.3 549.5 494.3 540.3ZM546.7 576.1V468.9Q546.7 468.1 547.2 467.6Q547.8 467 548.6 467H567.2Q568 467 568.6 467.6Q569.1 468.1 569.1 468.9V558Q569.1 558.8 569.9 558.8H622Q622.8 558.8 623.4 559.4Q623.9 559.9 623.9 560.7V576.1Q623.9 576.9 623.4 577.4Q622.8 578 622 578H548.6Q547.8 578 547.2 577.4Q546.7 576.9 546.7 576.1ZM650.5 576.1V468.9Q650.5 468.1 651.1 467.6Q651.6 467 652.4 467H671.1Q671.9 467 672.4 467.6Q673 468.1 673 468.9V576.1Q673 576.9 672.4 577.4Q671.9 578 671.1 578H652.4Q651.6 578 651.1 577.4Q650.5 576.9 650.5 576.1ZM784 468.9V484.4Q784 485.2 783.4 485.8Q782.9 486.3 782.1 486.3H753.6Q752.8 486.3 752.8 487.1V576.1Q752.8 576.9 752.2 577.4Q751.7 578 750.9 578H732.2Q731.4 578 730.9 577.4Q730.3 576.9 730.3 576.1V487.1Q730.3 486.3 729.5 486.3H701.8Q701 486.3 700.4 485.8Q699.9 485.2 699.9 484.4V468.9Q699.9 468.1 700.4 467.6Q701 467 701.8 467H782.1Q782.9 467 783.4 467.6Q784 468.1 784 468.9ZM870 576.6 850.1 532.6Q849.8 532 849.1 532H834.3Q833.5 532 833.5 532.8V576.1Q833.5 576.9 833 577.4Q832.4 578 831.6 578H813Q812.2 578 811.6 577.4Q811.1 576.9 811.1 576.1V468.9Q811.1 468.1 811.6 467.6Q812.2 467 813 467H858.5Q868.7 467 876.4 471.1Q884.2 475.2 888.4 482.9Q892.6 490.5 892.6 500.5Q892.6 511.2 887.2 518.9Q881.8 526.6 872.1 529.8Q871.3 530.1 871.6 530.9L893.2 575.8Q893.6 576.4 893.6 576.7Q893.6 578 891.8 578H872.2Q870.6 578 870 576.6ZM833.5 487V514.1Q833.5 514.9 834.3 514.9H855.2Q861.9 514.9 866.1 510.9Q870.3 507 870.3 500.6Q870.3 494.3 866.1 490.2Q861.9 486.2 855.2 486.2H834.3Q833.5 486.2 833.5 487ZM997.1 486.2H944.8Q944.1 486.2 944.1 487V511.6Q944.1 512.4 944.8 512.4H979.1Q979.9 512.4 980.4 512.9Q981 513.5 981 514.3V529.6Q981 530.4 980.4 531Q979.9 531.5 979.1 531.5H944.8Q944.1 531.5 944.1 532.3V558Q944.1 558.8 944.8 558.8H997.1Q997.9 558.8 998.4 559.4Q999 559.9 999 560.7V576.1Q999 576.9 998.4 577.4Q997.9 578 997.1 578H923.5Q922.7 578 922.2 577.4Q921.6 576.9 921.6 576.1V468.9Q921.6 468.1 922.2 467.6Q922.7 467 923.5 467H997.1Q997.9 467 998.4 467.6Q999 468.1 999 468.9V484.3Q999 485.1 998.4 485.6Q997.9 486.2 997.1 486.2Z" />
    </svg>
  )
}

/** What a visitor sees while the room loads: somebody walking up to the door. */
export function Threshold() {
  // It may be put up again by the next part of the page: go on where it was.
  const since = { '--since': `${-Math.round(performance.now())}ms` } as React.CSSProperties
  return (
    <div className="gallery-loading threshold" role="status">
      <div className="threshold-logos" style={since}>
        <img className="logo" src={walker} alt="awalkaday.art" />
        <span className="threshold-hyphen" />
        <Hectolitre />
      </div>
      <p>Trait d’Union<br />The room is opening…</p>
    </div>
  )
}

/** Whose work this is, and whose house. */
export function Hosts() {
  return (
    <>
    <p className="venue">
      <a href={AWALKADAY_URL} target="_blank" rel="noreferrer noopener"><img className="logo" src={walker} alt="awalkaday.art" /></a>
      <span>An exhibition of <a href={AWALKADAY_URL} target="_blank" rel="noreferrer noopener">awalkaday.art</a>, the photographic work that Chris-Armel Iradukunda (daqhris) began by taking daily walks.</span>
    </p>
    <p className="venue">
      <a href={HECTOLITRE_URL} target="_blank" rel="noreferrer noopener"><Hectolitre /></a>
      <span>The real Trait d’Union is a former shop at <a href={HECTOLITRE_URL} target="_blank" rel="noreferrer noopener">Hectolitre</a>, an artist-run space in the Marolles, Brussels, where Chris-Armel Iradukunda is an artist in residence. Since 2019 it has been a meeting place between the artists and the neighbourhood.</span>
    </p>
    </>
  )
}
