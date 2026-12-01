import { useEffect, useState } from 'react';
import Organizer from './Organizer.jsx';
import Result from './Result.jsx';
import { parseHash } from './link.js';

export default function App() {
  const [hash, setHash] = useState(window.location.hash);

  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  if (hash.startsWith('#/r/')) return <Result data={parseHash(hash)} />;
  return <Organizer />;
}
