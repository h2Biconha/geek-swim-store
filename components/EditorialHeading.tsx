import ScrollReveal from "./ScrollReveal";

/** A short, single entrance; headings remain readable at every scroll position. */
export default function EditorialHeading({ children, as = "h2" }: {
  children: string;
  as?: "h1" | "h2" | "h3";
}) {
  return <ScrollReveal as={as} mode="enter" effect="fade" splitBy="words"
    baseOpacity={0.85} baseOffset={8} baseRotation={0} enableBlur={false}
    duration={0.36} stagger={0.018} containerClassName="gs-editorial-title">
    {children}
  </ScrollReveal>;
}
