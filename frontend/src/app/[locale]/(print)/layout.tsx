/** Pages made to be printed: no site header, footer or navigation. */
export default function PrintLayout({ children }: { children: React.ReactNode }) {
  return <main id="main" tabIndex={-1}>{children}</main>;
}
