/** Makes an SVG group behave like a button for mouse and keyboard. */
export function buttonProps(label, selected, onSelect) {
  return {
    role: 'button',
    tabIndex: 0,
    'aria-label': label,
    'aria-pressed': selected,
    onClick: onSelect,
    onKeyDown: (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      // Space would otherwise scroll the page.
      event.preventDefault();
      onSelect();
    },
  };
}
