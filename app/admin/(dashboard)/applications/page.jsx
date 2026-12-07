import ApplicationsSection from "../../../../components/admin/ApplicationsSection";
import "../../../../public/assets/css/admin-pages.css";

export const metadata = {
  title: "Applications | Rosetta Steps Admin",
  robots: { index: false, follow: false }
};

export default function Page() {
  return <ApplicationsSection />;
}
