import Header from '../../components/Header';
import RiscoPanel from '../../components/RiscoPanel';

import './style.scss';

function Risco() {
  return (
    <>
      <Header />

      <section className="risco-painel">
        <div className="risco-wrap">
          <RiscoPanel />
        </div>
      </section>
    </>
  );
}

export default Risco;
