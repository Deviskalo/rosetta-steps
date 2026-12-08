import DonationsSection from "../../../../components/admin/DonationsSection";
import "../../../../public/assets/css/admin-pages.css";

export const metadata = {
  title: "Donations | Rosetta Steps Admin",
  robots: { index: false, follow: false }
};

export default function Page() {
  return <DonationsSection />;
}
