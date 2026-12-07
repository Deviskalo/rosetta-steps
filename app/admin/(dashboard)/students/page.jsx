import StudentsSection from "../../../../components/admin/StudentsSection";
import "../../../../public/assets/css/admin-pages.css";

export const metadata = {
  title: "Students | Rosetta Steps Admin",
  robots: { index: false, follow: false }
};

export default function Page() {
  return <StudentsSection />;
}
