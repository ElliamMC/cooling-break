import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import '@fontsource/barlow/latin-400.css';
import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow/latin-700.css';
import '@fontsource/big-shoulders-display/latin-700.css';
import '@fontsource/big-shoulders-display/latin-800.css';
import '@fontsource/big-shoulders-display/latin-900.css';
import './styles.css';
import { Home, CreateRoom } from './ui/Home';
import { Local } from './ui/Local';
import { OnlineRoom } from './ui/Online';
import { Brand } from './ui/Logo';
import { Room } from './net/room';
import { localChannel } from './net/localbus';
if (new URLSearchParams(location.search).get('bus') === 'local') Room.channelFactory = localChannel;

function parse() {
  const h = location.hash.replace(/^#/, '') || '/';
  const [path, q] = h.split('?');
  const params = new URLSearchParams(q || '');
  return { parts: path.split('/').filter(Boolean), params };
}

function Shell({ children, code }: { children: any; code?: string }) {
  return (
    <>
      <header class="top wrap"><Brand />{code && <span class="room-chip" aria-label="Código de la sala">{code}</span>}</header>
      {children}
    </>
  );
}

function App() {
  const [r, setR] = useState(parse());
  useEffect(() => {
    const on = () => { setR(parse()); window.scrollTo(0, 0); };
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  const [a, b] = r.parts;
  const juego = r.params.get('juego');
  if (a === 'local') return <Shell><Local initialGame={juego} /></Shell>;
  if (a === 'online') return <Shell><CreateRoom game={juego} /></Shell>;
  if (a === 'sala' && b) { const code = b.toUpperCase().slice(0, 4); return <Shell code={code}><OnlineRoom key={code} code={code} initialGame={juego} /></Shell>; }
  return <Home />;
}

render(<App />, document.getElementById('app')!);
