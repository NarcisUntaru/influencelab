import { useContext } from 'react';
import { HelpContext } from '../helpContext.js';

// Legatura catre alt subiect din ghid.
export default function TopicLink({ to, children }) {
  const open = useContext(HelpContext);
  return (
    <button type="button" className="link inline" onClick={() => open(to)}>
      {children}
    </button>
  );
}
