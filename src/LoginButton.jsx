import { useCallback, useState } from 'react';
import LoginModal from './LoginModal.jsx';

// "Log in" that opens our pixel login window over the page. Used where a
// guest tries an action; the account page shows the window inline instead.
export default function LoginButton({ children = 'Log in', className = 'join' }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  return (
    <>
      <button className={className} type="button" onClick={() => setOpen(true)}>
        {children}
      </button>
      {open ? <LoginModal onClose={close} /> : null}
    </>
  );
}
