import ControllerDots from "./ControllerDots";
import EditorialHeading from "./EditorialHeading";
import Breadcrumbs, { type BreadcrumbItem } from "./Breadcrumbs";
export default function PageIntro({ eyebrow, title, description, breadcrumbs }: { eyebrow: string; title: string; description: string; breadcrumbs: BreadcrumbItem[] }) {
  return <header className="page-intro"><Breadcrumbs items={breadcrumbs}/><div className="section-kicker"><span className="eyebrow">{eyebrow}</span><ControllerDots/></div><EditorialHeading as="h1">{title}</EditorialHeading><p>{description}</p></header>;
}
