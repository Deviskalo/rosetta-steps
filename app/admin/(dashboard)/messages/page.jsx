import MessagesSection from "../../../../components/admin/MessagesSection";
import "../../../../public/assets/css/admin-pages.css";

export const metadata = {
  title: "Messages | Rosetta Steps Admin",
  robots: { index: false, follow: false }
};

export default function Page() {
  return <MessagesSection />;
}
