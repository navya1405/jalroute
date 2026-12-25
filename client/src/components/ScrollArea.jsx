import { useEffect, useRef, useState } from 'react';

/** A sideways-scrolling box that says so, but only when something is out of view. */
export function ScrollArea({ hint, children, ...props }) {
  const box = useRef(null);
  const [overflows, setOverflows] = useState(false);

  // Checked after every render, because the content can change size.
  useEffect(() => {
    const element = box.current;
    const check = () => setOverflows(element.scrollWidth > element.clientWidth);
    check();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(check);
    observer.observe(element);
    return () => observer.disconnect();
  });

  return (
    <>
      {overflows && <p className="hint">{hint}</p>}
      <div ref={box} {...props}>
        {children}
      </div>
    </>
  );
}
