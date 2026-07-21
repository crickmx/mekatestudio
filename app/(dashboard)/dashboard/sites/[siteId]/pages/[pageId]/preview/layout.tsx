/**
 * Override layout for the page preview route so it renders full-screen
 * without the dashboard sidebar or any admin chrome.
 */
export default function PreviewLayout({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 9999, background: '#fff', overflow: 'auto' }}>
      {children}
    </div>
  );
}
