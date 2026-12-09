import { redirect } from "next/navigation";
import { getUser, getProfile } from "@/lib/queries";
import Navbar from "@/components/layout/Navbar";
import ProductTour from "@/components/tour/ProductTour";
import Heartbeat from "@/components/Heartbeat";
import { TOUR_VERSION } from "@/lib/tour";
import { Profile } from "@/lib/types";
import { timer } from "@/lib/timing";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const tm = timer("(layout)");
  const user = await tm.t("user", getUser());
  if (!user) redirect("/login");
  const profile = await tm.t("profile", getProfile());
  tm.done();
  if (!profile) redirect("/login");
  return (
    <div className="flex min-h-screen bg-cream">
      <Navbar profile={profile as Profile} />
      {/* min-w-0 міндетті: flex элементі әдепкіде өз мазмұнының ең кіші
          енінен кішірейе алмайды. Ішінде бөлінбейтін ұзын нәрсе болса,
          main экраннан кеңейіп кетеді де, iOS бүкіл бетті сол ендікке
          есептеп, үлкейтілген күйде көрсетеді. */}
      <main className="min-w-0 flex-1 lg:ml-56">
        <div className="pt-14 pb-28 lg:pt-0 lg:pb-0">{children}</div>
      </main>
      <Heartbeat />
      {/* tour_version бағаны әлі қосылмаса, мән undefined болады. Ондай
          жағдайда турды мүлдем қоспаймыз: аяқтағанын жазатын жер жоқ
          болғандықтан, ол әр кірген сайын қайта-қайта шығып, жабылмас
          еді. Баған пайда болған сәтте тур өзінен-өзі іске қосылады. */}
      <ProductTour
        active={
          typeof profile.tour_version === "number" &&
          profile.tour_version < TOUR_VERSION
        }
      />
    </div>
  );
}
